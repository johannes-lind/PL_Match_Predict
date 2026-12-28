# PL Match Predict

Predict Premier League matches and compete in leagues.

**Status:** registration, login, leagues and predictions work. Finished matches are scored after each sync.

## Requirements

- Node.js 22.12 or newer
- PostgreSQL, with a database named `pl_match_predict`

## Setup (Git Bash, from the repo root)

    npm install
    cp .env.example .env     # then set your database password
    npm run migrate
    npm run seed             # optional: test matches
    npm run dev              # backend on http://localhost:3000

In a second terminal:

    cd client
    npm install
    npm run dev              # frontend on http://localhost:5173

## Environment variables (`.env`)

| Name | Purpose |
| --- | --- |
| `PORT` | Backend port, default 3000. The Vite proxy expects 3000. |
| `DATABASE_URL` | PostgreSQL connection string. URL-encode special characters in the password. |
| `NODE_ENV` | `production` makes the session cookie HTTPS-only. |

## API

| Method and path | Body | Success |
| --- | --- | --- |
| `GET /api/health` | | 200 |
| `GET /api/health/db` | | 200 (503 if the database is down) |
| `POST /api/auth/register` | `username`, `email`, `password` | 201 |
| `POST /api/auth/login` | `identifier` (email or username), `password` | 200 |
| `GET /api/auth/me` | | 200 (401 if logged out) |
| `PUT /api/auth/password` | `currentPassword`, `newPassword` | 204 |
| `DELETE /api/auth/me` | `password` | 204 |
| `POST /api/auth/logout` | | 204 |
| `GET /api/leagues` | | 200 |
| `POST /api/leagues` | `name` | 201 |
| `POST /api/leagues/join` | `inviteCode` | 200 |
| `GET /api/leagues/:id/members` | | 200 |
| `GET /api/season` | | 200 |
| `GET /api/matches` | | 200 |
| `GET /api/matches/results` | | 200 |
| `PUT /api/matches/:id/prediction` | `homeGoals`, `awayGoals`, `yellowCards`, `redCards` | 200 (409 after kickoff) |

Errors are returned as `{ "error": "message" }`.

## Structure

    src/          Express backend (routes/ holds the API routes)
    migrations/   SQL schema changes, applied in filename order
    client/       React frontend (Vite)

Add schema changes as a new numbered file; an applied migration is not run again.

## Tests

    npm test                 # backend, from the repo root
    cd client && npm test    # frontend

Tests use a fake database and API, so PostgreSQL doesn't need to be running.
SQL statements are therefore not verified by these tests.

## Match data

Fixtures, scores and card totals come from the unofficial
[Fantasy Premier League API](https://fantasy.premierleague.com/api/fixtures/) (no key needed).
The backend syncs on startup and every 6 hours; `npm run sync` does it once.
Cards are summed from player statistics, so cards shown to managers are not counted.

## Prediction deadline

All predictions for a gameweek close when its first match kicks off.

## Integration tests

These run the real SQL for account deletion, scoring, the fixture import and the
prediction deadline. **They delete all data** in their database.

1. Create a database named `pl_match_predict_test`.
2. Add `TEST_DATABASE_URL` to `.env` (see `.env.example`).
3. Run `npm run test:integration`.

## Run with Docker

Needs Docker Desktop. Add `DB_PASSWORD=...` (letters and digits only) to `.env`, then:

    docker compose up --build -d   # start, or update after code changes
    docker compose logs -f app     # follow the server log
    docker compose down            # stop (data is kept)

Open http://localhost:8090. The Docker database is separate from your local one.
`docker compose down -v` also **deletes** its data.
