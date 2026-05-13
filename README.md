# Operations MVP

Small React + TypeScript and Express + PostgreSQL monorepo for the operations MVP.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` in the repo root (same folder as `docker-compose.yml`). The default `DATABASE_URL` matches the Docker setup below.

3. Start PostgreSQL. **Easiest option — Docker** (install [Docker Desktop](https://www.docker.com/products/docker-desktop/) for Windows first):

   ```bash
   npm run db:up
   ```

   Wait a few seconds until the container is healthy. If you use your own Postgres instead, create a database named `ops_mvp` and point `DATABASE_URL` at it.

4. Apply schema and seed demo data:

   ```bash
   npm run db:schema
   npm run db:seed
   ```

5. Start both apps:

   ```bash
   npm run dev
   ```

The API runs on `http://localhost:4000` and the web app runs on `http://localhost:5173`.

## Demo Users

All seeded users use `Password123!`.

- `admin@ops.local`
- `manager@ops.local`
- `tech@ops.local`
