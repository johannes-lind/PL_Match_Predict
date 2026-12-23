# PL Match Predict

Premier League match prediction app (Node.js, React, PostgreSQL).

## Backend setup

Requires Node.js 22.9 or newer.

    npm install
    copy .env.example .env
    npm run dev

- `GET /api/health`: the server is running
- `GET /api/health/db`: PostgreSQL is reachable (503 if not)
