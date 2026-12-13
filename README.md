# Mood Tracking App - Backend

A REST API for the [Mood Tracking App](https://www.frontendmentor.io/challenges/mood-tracking-app-E2XeKhDF0B), built with NestJS, TypeScript and PostgreSQL. The API provides user authentication and profile management, daily mood tracking, historical records, mood and sleep insights, and avatar uploads through S3-compatible object storage.

**[Source Code](https://github.com/Quirozdev/mood-tracking-app-backend)** · **[Frontend Application](https://github.com/Quirozdev/mood-tracking-app-frontend)**

## Table of Contents

- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Variables](#environment-variables)
  - [Start Infrastructure](#start-infrastructure)
  - [Database Setup](#database-setup)
  - [Run the API](#run-the-api)
- [Overview](#overview)
  - [Features](#features)
  - [API](#api)
- [Architecture](#architecture)
- [Built With](#built-with)
- [Testing](#testing)
- [Deployment](#deployment)
- [Author](#author)

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 24 or later.
- npm.
- [Docker](https://www.docker.com/) with the Docker Compose plugin.
- [AWS CLI](https://aws.amazon.com/cli/) (optional, for creating the local S3 bucket from the command line).

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/Quirozdev/mood-tracking-app-backend.git
cd mood-tracking-app-backend
```

**2. Install dependencies**

```bash
npm ci
```

**3. Configure environment variables**

Create a local environment file from the example:

```bash
cp .env.example .env
```

Update the values for your local environment. In particular, configure the database connection, frontend origin, JWT secrets and S3-compatible storage settings.

### Environment Variables

The application validates its environment variables during startup. The `.env.example` file documents the variables required by the application. The main settings include:

| Variable                                     | Description                                                                              |
| -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `NODE_ENV`                                   | Application environment.                                                                 |
| `PORT`                                       | Port used by the NestJS HTTP server.                                                     |
| `BASE_URL`                                   | API base URL, including the `/api/v1` prefix.                                            |
| `FRONTEND_BASE_URL`                          | Frontend origin allowed by CORS.                                                         |
| `JWT_ACCESS_TOKEN_SECRET`                    | Secret used to sign access tokens.                                                       |
| `JWT_ACCESS_TOKEN_EXPIRES_IN`                | Access-token lifetime, such as `30m`.                                                    |
| `JWT_REFRESH_TOKEN_SECRET`                   | Secret used to sign refresh tokens. Use a different secret from the access-token secret. |
| `JWT_REFRESH_TOKEN_EXPIRES_IN`               | Refresh-token lifetime, such as `30d`.                                                   |
| `DB_HOST`, `DB_PORT`                         | PostgreSQL hostname and port.                                                            |
| `DB_USER`, `DB_PASSWORD`, `DB_NAME`          | PostgreSQL credentials and database name.                                                |
| `DB_SSL`                                     | Whether SSL is enabled for the database connection.                                      |
| `AWS_REGION`                                 | AWS region configured for the S3 client.                                                 |
| `AWS_ENDPOINT_URL`                           | S3 endpoint. Use the local Floci endpoint during development.                            |
| `AWS_S3_BUCKET`                              | Bucket used to store avatar objects.                                                     |
| `AWS_S3_FORCE_PATH_STYLE`                    | Enables path-style addressing for S3-compatible storage.                                 |
| `AWS_S3_PRESIGNED_URL_EXPIRES_IN`            | Presigned URL lifetime in seconds.                                                       |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Credentials used by the S3 client. Use disposable local values with Floci.               |

Variables used to configure Floci, such as `FLOCI_HOST_PORT`, `FLOCI_BASE_URL` and `FLOCI_STORAGE_MODE`, are also documented in the example environment file and used by Docker Compose.

### Start Infrastructure

The root `docker-compose.yml` starts PostgreSQL and Floci. Start the services and wait for them to become healthy:

```bash
docker compose up -d --wait
```

Check their status:

```bash
docker compose ps
```

The S3 bucket configured by `AWS_S3_BUCKET` must exist in Floci before avatar uploads can succeed. If it has not already been created, you can create it with the AWS CLI:

```bash
AWS_ACCESS_KEY_ID=test \
AWS_SECRET_ACCESS_KEY=test \
AWS_DEFAULT_REGION=us-east-1 \
aws --endpoint-url "$AWS_ENDPOINT_URL" s3 mb "s3://$AWS_S3_BUCKET"
```

The command uses the endpoint and bucket configured in your environment. Adjust the temporary credentials if your local Floci configuration uses different values.

### Database Setup

Apply the pending TypeORM migrations before starting the API:

```bash
npm run migration:run
```

To generate a migration after changing an entity or the database model:

```bash
npm run migration:generate -- src/infrastructure/database/migrations/DescribeYourChange
```

To revert the most recently applied migration:

```bash
npm run migration:revert
```

### Run the API

Start the application in watch mode:

```bash
npm run start:dev
```

With the default local configuration, the API is available at `http://localhost:3000/api/v1` and the interactive Swagger documentation is available at `http://localhost:3000/api/v1/docs`.

## Overview

The backend supports the Mood Tracking App frontend through a versioned REST API. It uses PostgreSQL to persist users and mood entries, JWTs for authentication, and S3-compatible object storage for profile avatars.

### Features

- User registration and profile management.
- Authentication with signed access and refresh tokens.
- Refresh-token delivery through an HTTP-only cookie.
- Password hashing and verification with bcrypt.
- Daily mood entries containing mood, feelings, journal reflections and sleep duration.
- One mood entry per user per day, with updates to an existing entry for the same date.
- Historical mood entries with optional date-range filtering.
- Mood and sleep averages comparing the latest check-ins with the preceding check-ins.
- Avatar uploads through S3-compatible object storage.
- Liveness and database-readiness health checks.
- Request validation and generated OpenAPI documentation.

### API

All application routes use the `/api/v1` prefix. The table below provides a high-level overview; request schemas, response models and interactive endpoint details are available in Swagger UI at `/api/v1/docs` when the API is running.

| Resource       | Endpoints                                                                            | Description                                                           |
| -------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| Users          | `POST /users`, `PATCH /users/me`, `PUT /users/me/avatar`                             | Registration, profile updates and avatar uploads.                     |
| Authentication | `POST /auth/login`, `GET /auth/me`, `POST /auth/refresh-tokens`, `POST /auth/logout` | Login, current-user profile, token refresh and logout.                |
| Mood entries   | `PUT /moods/:day`, `GET /moods/:day`, `GET /moods/entries`                           | Create or update a daily entry, retrieve an entry, and query history. |
| Mood insights  | `GET /moods/averages`                                                                | Compare mood and sleep averages across check-ins.                     |
| Health         | `GET /health/live`, `GET /health/ready`                                              | Check application liveness and database readiness.                    |

Most user and mood endpoints require an access token. The refresh endpoint uses the HTTP-only refresh-token cookie. The liveness and readiness endpoints are public.

The averages endpoint accepts `lastCheckIns` from 1 to 30. It compares the latest N recorded check-ins with the preceding N recorded check-ins; these periods are based on entries, not consecutive calendar days.

## Architecture

The application follows a feature-oriented NestJS structure. Each feature owns its controllers, services, DTOs and related domain code, while cross-cutting configuration and external integrations are kept in dedicated areas.

- **Auth** - login, logout, refresh-token handling, JWT strategy and authentication guards.
- **Users** - registration, profile updates and avatar management.
- **Mood** - mood-entry creation, retrieval, date filtering and averages.
- **Health** - liveness and readiness checks.
- **Password** - password hashing and comparison.
- **Configuration** - environment loading, configuration factories and validation.
- **Bootstrap** - shared HTTP application setup, including CORS, middleware, global pipes and the API prefix.
- **Infrastructure** - database access, TypeORM migrations and S3-compatible storage integration.

**Development Practices**

- Feature-based NestJS module organization.
- DTO-based request validation and response serialization.
- Environment-specific configuration with validation.
- Database schema changes managed through TypeORM migrations.
- Separate unit and E2E test suites.
- Real PostgreSQL and Floci services for E2E integration tests.
- Automated linting and formatting with ESLint and Prettier.

## Testing

The project uses Vitest for unit tests and Jest with Supertest for E2E tests.

### Unit Tests

Run the unit tests once:

```bash
npm test
```

Run them in watch mode:

```bash
npm run test:watch
```

### End-to-End Tests

E2E tests exercise the NestJS application through HTTP and use a dedicated PostgreSQL and Floci environment. Create the local test environment file from the committed example:

```bash
cp .env.test.example .env.test
```

Run the E2E suite:

```bash
npm run test:e2e
```

The E2E script starts the test infrastructure, applies the test database migrations, runs Jest, and stops the containers and removes their volumes when the script exits.

### Code Quality

```bash
npm run lint
npm run format:check
npm run build
```

## Author

- GitHub - [@Quirozdev](https://github.com/Quirozdev)
