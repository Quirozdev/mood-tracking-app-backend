import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoodEntry } from '@/mood/entities/mood-entry.entity';
import { Repository } from 'typeorm';
import { LogMoodDto } from '@/mood/dtos/log-mood.dto';
import {
  moodToValue,
  sleepHoursToValue,
  valueToMood,
  valueToSleepHours,
} from './consts/mood.const';

@Injectable()
export class MoodService {
  constructor(
    @InjectRepository(MoodEntry)
    private readonly moodEntryRepository: Repository<MoodEntry>,
  ) {}

  async findMoodEntryByDayAndUser(userId: string, day: string) {
    return await this.moodEntryRepository.findOne({
      where: {
        user: {
          id: userId,
        },
        day: day,
      },
    });
  }

  async getMoodEntries(userId: string, from?: string, to?: string) {
    const queryBuilder = this.moodEntryRepository.createQueryBuilder('moods');

    queryBuilder.select([
      'moods.id',
      'moods.day',
      'moods.mood',
      'moods.sleepHours',
      'moods.journalEntry',
      'moods.feelings',
    ]);

    queryBuilder.orderBy('moods.day', 'ASC');

    queryBuilder.where('moods.userId = :id', { id: userId });

    if (from) {
      queryBuilder.andWhere('moods.day >= :from', { from });
    }

    if (to) {
      queryBuilder.andWhere('moods.day <= :to', { to });
    }

    return queryBuilder.getMany();
  }

  async logMoodEntry(userId: string, day: string, logMoodDto: LogMoodDto) {
    await this.moodEntryRepository.upsert(
      {
        ...logMoodDto,
        day,
        user: { id: userId },
      },
      {
        conflictPaths: ['day', 'user'],
      },
    );
    return this.findMoodEntryByDayAndUser(userId, day);
  }

  async getAveragesFromPreviousCheckins(userId: string, lastCheckIns: number) {
    const entries = await this.moodEntryRepository.find({
      select: {
        id: true,
        day: true,
        mood: true,
        sleepHours: true,
      },
      where: {
        user: { id: userId },
      },
      order: {
        day: 'DESC',
      },
      // compare last n days with their previous n days
      take: lastCheckIns * 2,
    });

    const lastEntries = entries.slice(0, lastCheckIns);
    const previousEntries = entries.slice(lastCheckIns);

    return {
      mood: {
        last: this.calculateMoodAverage(lastEntries),
        previous: this.calculateMoodAverage(previousEntries),
      },
      sleepHours: {
        last: this.calculateSleepHoursAverage(lastEntries),
        previous: this.calculateSleepHoursAverage(previousEntries),
      },
    };
  }

  private calculateMoodAverage(entries: MoodEntry[]) {
    if (entries.length == 0) {
      return {
        value: null,
        average: null,
        days: 0,
      };
    }

    const total = entries.reduce((sum, entry) => {
      return sum + moodToValue[entry.mood];
    }, 0);

    const average = Math.round(total / entries.length);

    return {
      value: valueToMood[average],
      average,
      days: entries.length,
    };
  }

  private calculateSleepHoursAverage(entries: MoodEntry[]) {
    if (entries.length == 0) {
      return {
        value: null,
        average: null,
        days: 0,
      };
    }

    const total = entries.reduce((sum, entry) => {
      return sum + sleepHoursToValue[entry.sleepHours];
    }, 0);

    const average = Math.round(total / entries.length);

    return {
      value: valueToSleepHours[average],
      average,
      days: entries.length,
    };
  }
}
