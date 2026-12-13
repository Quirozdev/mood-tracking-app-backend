import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { validMoodEntry } from './fixtures/mood.fixture';
import { API_ROUTES } from './utils/api-routes.const';
import { cleanDatabase } from './utils/clean-database';
import { createAuthenticatedUser } from './utils/create-authenticated-user';
import { initializeTestingApp } from './utils/initialize-testing-app';

const day = '2026-01-15';

describe('Moods (e2e)', () => {
  let app: INestApplication<Server>;
  let dataSource: DataSource;
  let accessToken: string;

  beforeAll(async () => {
    app = await initializeTestingApp();
    dataSource = app.get<DataSource>(DataSource);
  });

  beforeEach(async () => {
    await cleanDatabase(dataSource);

    const authenticatedUser = await createAuthenticatedUser(app);
    accessToken = authenticatedUser.accessToken;
  });

  async function logMoodEntry(
    entryDay: string,
    payload: Partial<typeof validMoodEntry> = {},
    token = accessToken,
  ): Promise<void> {
    await request(app.getHttpServer())
      .put(`${API_ROUTES.moods}/${entryDay}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        ...validMoodEntry,
        ...payload,
      })
      .expect(200);
  }

  describe(`PUT ${API_ROUTES.moods}/:day`, () => {
    it('should create a mood entry', async () => {
      const response = await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(validMoodEntry)
        .expect(200);

      const body: unknown = response.body;

      expect(body).toEqual(
        expect.objectContaining({
          id: expect.any(String) as unknown,
          day,
          ...validMoodEntry,
        }),
      );
    });

    it('should update an existing mood entry for the same day', async () => {
      await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(validMoodEntry)
        .expect(200);

      const updatedMoodEntry = {
        mood: 'sad',
        feelings: ['down'],
        journalEntry: 'Had a difficult day.',
        sleepHours: '5-6_hours',
      };

      await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(updatedMoodEntry)
        .expect(200);

      const response = await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/entries`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const entries: unknown = response.body;

      expect(entries).toEqual([
        expect.objectContaining({
          day,
          ...updatedMoodEntry,
        }),
      ]);
    });

    it('should allow different users to log an entry for the same day', async () => {
      const secondUser = await createAuthenticatedUser(app, {
        email: 'another@email.com',
        password: 'Password1234.',
      });

      const secondUserMood = {
        ...validMoodEntry,
        mood: 'sad',
        feelings: ['down'],
      };

      await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(validMoodEntry)
        .expect(200);

      await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${secondUser.accessToken}`)
        .send(secondUserMood)
        .expect(200);

      const firstUserResponse = await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const firstUserEntry: unknown = firstUserResponse.body;

      expect(firstUserEntry).toEqual(
        expect.objectContaining({
          day,
          mood: validMoodEntry.mood,
        }),
      );

      const secondUserResponse = await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${secondUser.accessToken}`)
        .expect(200);

      const secondUserEntry: unknown = secondUserResponse.body;

      expect(secondUserEntry).toEqual(
        expect.objectContaining({
          day,
          mood: secondUserMood.mood,
        }),
      );
    });

    it('should reject unauthenticated requests', async () => {
      await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/${day}`)
        .send(validMoodEntry)
        .expect(401);
    });

    it('should reject invalid dates', async () => {
      await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/invalid-date`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(validMoodEntry)
        .expect(400);
    });

    it('should reject invalid moods', async () => {
      await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          ...validMoodEntry,
          mood: 'ecstatic',
        })
        .expect(400);
    });

    it('should reject empty feelings arrays', async () => {
      await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          ...validMoodEntry,
          feelings: [],
        })
        .expect(400);
    });

    it('should reject more than three feelings', async () => {
      await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          ...validMoodEntry,
          feelings: ['calm', 'joyful', 'hopeful', 'anxious'],
        })
        .expect(400);
    });

    it('should reject duplicate feelings', async () => {
      await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          ...validMoodEntry,
          feelings: ['calm', 'calm'],
        })
        .expect(400);
    });

    it('should reject invalid feelings', async () => {
      await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          ...validMoodEntry,
          feelings: ['calm', 'invalid'],
        })
        .expect(400);
    });

    it('should reject empty journal entries', async () => {
      await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          ...validMoodEntry,
          journalEntry: '',
        })
        .expect(400);
    });

    it('should reject journal entries longer than 150 characters', async () => {
      await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          ...validMoodEntry,
          journalEntry: 'a'.repeat(151),
        })
        .expect(400);
    });

    it('should reject invalid sleep hours', async () => {
      await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          ...validMoodEntry,
          sleepHours: '10-12_hours',
        })
        .expect(400);
    });
  });

  describe(`GET ${API_ROUTES.moods}/:day`, () => {
    it('should return the mood entry for the requested date', async () => {
      await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(validMoodEntry)
        .expect(200);

      const response = await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const body: unknown = response.body;

      expect(body).toEqual(
        expect.objectContaining({
          day,
          ...validMoodEntry,
        }),
      );
    });

    it('should return 404 when the mood entry does not exist', async () => {
      await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });

    it('should not return another user mood entry', async () => {
      await request(app.getHttpServer())
        .put(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(validMoodEntry)
        .expect(200);

      const secondUser = await createAuthenticatedUser(app, {
        email: 'another@email.com',
        password: 'Password1234.',
      });

      await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/${day}`)
        .set('Authorization', `Bearer ${secondUser.accessToken}`)
        .expect(404);
    });

    it('should reject unauthenticated requests', async () => {
      await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/${day}`)
        .expect(401);
    });

    it('should reject invalid dates', async () => {
      await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/invalid-date`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });
  });

  describe(`GET ${API_ROUTES.moods}/entries`, () => {
    it('should return all mood entries ordered chronologically', async () => {
      await logMoodEntry('2026-01-12');
      await logMoodEntry('2026-01-10');
      await logMoodEntry('2026-01-11');

      const response = await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/entries`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const body: unknown = response.body;

      expect(body).toEqual([
        expect.objectContaining({ day: '2026-01-10' }),
        expect.objectContaining({ day: '2026-01-11' }),
        expect.objectContaining({ day: '2026-01-12' }),
      ]);
    });

    it('should filter entries from the specified date', async () => {
      await logMoodEntry('2026-01-10');
      await logMoodEntry('2026-01-11');
      await logMoodEntry('2026-01-12');

      const response = await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/entries`)
        .query({ from: '2026-01-11' })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const body: unknown = response.body;

      expect(body).toEqual([
        expect.objectContaining({ day: '2026-01-11' }),
        expect.objectContaining({ day: '2026-01-12' }),
      ]);
    });

    it('should filter entries until the specified date', async () => {
      await logMoodEntry('2026-01-10');
      await logMoodEntry('2026-01-11');
      await logMoodEntry('2026-01-12');

      const response = await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/entries`)
        .query({ to: '2026-01-11' })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const body: unknown = response.body;

      expect(body).toEqual([
        expect.objectContaining({ day: '2026-01-10' }),
        expect.objectContaining({ day: '2026-01-11' }),
      ]);
    });

    it('should filter entries within the specified date range', async () => {
      await logMoodEntry('2026-01-09');
      await logMoodEntry('2026-01-10');
      await logMoodEntry('2026-01-11');
      await logMoodEntry('2026-01-12');
      await logMoodEntry('2026-01-13');

      const response = await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/entries`)
        .query({
          from: '2026-01-10',
          to: '2026-01-12',
        })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const body: unknown = response.body;

      expect(body).toEqual([
        expect.objectContaining({ day: '2026-01-10' }),
        expect.objectContaining({ day: '2026-01-11' }),
        expect.objectContaining({ day: '2026-01-12' }),
      ]);
    });

    it('should return only entries belonging to the authenticated user', async () => {
      await logMoodEntry('2026-01-10');

      const secondUser = await createAuthenticatedUser(app, {
        email: 'another@email.com',
        password: 'Password1234.',
      });

      const response = await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/entries`)
        .set('Authorization', `Bearer ${secondUser.accessToken}`)
        .expect(200);

      const body: unknown = response.body;

      expect(body).toEqual([]);
    });

    it('should return an empty array when the user has no entries', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/entries`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toEqual([]);
    });

    it('should reject unauthenticated requests', async () => {
      await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/entries`)
        .expect(401);
    });

    it('should reject invalid from dates', async () => {
      await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/entries`)
        .query({ from: 'invalid-date' })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });

    it('should reject invalid to dates', async () => {
      await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/entries`)
        .query({ to: 'invalid-date' })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });

    it('should reject a from date later than the to date', async () => {
      await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/entries`)
        .query({
          from: '2026-01-12',
          to: '2026-01-10',
        })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });
  });

  describe(`GET ${API_ROUTES.moods}/averages`, () => {
    it('should calculate averages for the latest and previous check-ins', async () => {
      // Previous check-ins
      await logMoodEntry('2026-01-02', {
        mood: 'very_sad',
        sleepHours: '0-2_hours',
      });

      await logMoodEntry('2026-01-16', {
        mood: 'neutral',
        sleepHours: '5-6_hours',
      });

      // Latest check-ins
      await logMoodEntry('2026-02-04', {
        mood: 'happy',
        sleepHours: '7-8_hours',
      });

      await logMoodEntry('2026-03-20', {
        mood: 'very_happy',
        sleepHours: '9+',
      });

      const response = await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/averages`)
        .query({ lastCheckIns: 2 })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toEqual({
        mood: {
          last: {
            average: 2,
            value: 'very_happy',
            days: 2,
          },
          previous: {
            average: -1,
            value: 'sad',
            days: 2,
          },
        },
        sleepHours: {
          last: {
            average: 4,
            value: '9+',
            days: 2,
          },
          previous: {
            average: 1,
            value: '3-4_hours',
            days: 2,
          },
        },
      });
    });

    it('should calculate averages when fewer previous check-ins are available', async () => {
      await logMoodEntry('2026-01-05', {
        mood: 'sad',
        sleepHours: '3-4_hours',
      });

      await logMoodEntry('2026-02-10', {
        mood: 'neutral',
        sleepHours: '5-6_hours',
      });

      await logMoodEntry('2026-03-15', {
        mood: 'happy',
        sleepHours: '7-8_hours',
      });

      const response = await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/averages`)
        .query({ lastCheckIns: 2 })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toEqual({
        mood: {
          last: {
            average: 1,
            value: 'happy',
            days: 2,
          },
          previous: {
            average: -1,
            value: 'sad',
            days: 1,
          },
        },
        sleepHours: {
          last: {
            average: 3,
            value: '7-8_hours',
            days: 2,
          },
          previous: {
            average: 1,
            value: '3-4_hours',
            days: 1,
          },
        },
      });
    });

    it('should return empty averages when no entries exist', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/averages`)
        .query({ lastCheckIns: 5 })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toEqual({
        mood: {
          last: {
            average: null,
            value: null,
            days: 0,
          },
          previous: {
            average: null,
            value: null,
            days: 0,
          },
        },
        sleepHours: {
          last: {
            average: null,
            value: null,
            days: 0,
          },
          previous: {
            average: null,
            value: null,
            days: 0,
          },
        },
      });
    });

    it('should return averages only for the authenticated user', async () => {
      await logMoodEntry('2026-01-10', {
        mood: 'very_happy',
        sleepHours: '9+',
      });

      const secondUser = await createAuthenticatedUser(app, {
        email: 'another@email.com',
        password: 'Password1234.',
      });

      const response = await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/averages`)
        .query({ lastCheckIns: 1 })
        .set('Authorization', `Bearer ${secondUser.accessToken}`)
        .expect(200);

      expect(response.body).toEqual({
        mood: {
          last: { average: null, value: null, days: 0 },
          previous: { average: null, value: null, days: 0 },
        },
        sleepHours: {
          last: { average: null, value: null, days: 0 },
          previous: { average: null, value: null, days: 0 },
        },
      });
    });

    it('should reject unauthenticated requests', async () => {
      await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/averages`)
        .query({ lastCheckIns: 5 })
        .expect(401);
    });

    it('should reject lastCheckIns values lower than 1', async () => {
      await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/averages`)
        .query({ lastCheckIns: 0 })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });

    it('should reject lastCheckIns values greater than 30', async () => {
      await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/averages`)
        .query({ lastCheckIns: 31 })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });

    it('should reject non-integer lastCheckIns values', async () => {
      await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/averages`)
        .query({ lastCheckIns: 1.5 })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });

    it('should reject requests without lastCheckIns', async () => {
      await request(app.getHttpServer())
        .get(`${API_ROUTES.moods}/averages`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });
  });

  afterAll(async () => {
    await app.close();
  });
});
