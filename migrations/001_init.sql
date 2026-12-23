-- Initial schema.
-- Accounts.
CREATE TABLE users (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username      text NOT NULL,
  email         text NOT NULL,
  password_hash text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);
-- Usernames and emails are unique regardless of letter case.
CREATE UNIQUE INDEX users_username_key ON users (lower(username));
CREATE UNIQUE INDEX users_email_key ON users (lower(email));

-- Private competitions, joined with an invite code.
CREATE TABLE leagues (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        text NOT NULL,
  invite_code text NOT NULL UNIQUE,
  owner_id    integer NOT NULL REFERENCES users (id),
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Which users belong to which leagues.
CREATE TABLE league_members (
  league_id integer NOT NULL REFERENCES leagues (id) ON DELETE CASCADE,
  user_id   integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (league_id, user_id)
);
CREATE INDEX league_members_user_idx ON league_members (user_id);

-- Fixtures and results. external_id is reserved for a football data API.
-- Card counts are totals for both teams. A finished match needs a full result.
CREATE TABLE matches (
  id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  external_id  text UNIQUE,
  matchweek    smallint NOT NULL,
  home_team    text NOT NULL,
  away_team    text NOT NULL,
  kickoff_at   timestamptz NOT NULL,
  status       text NOT NULL DEFAULT 'scheduled'
               CHECK (status IN ('scheduled', 'live', 'finished', 'postponed')),
  home_goals   smallint CHECK (home_goals >= 0),
  away_goals   smallint CHECK (away_goals >= 0),
  yellow_cards smallint CHECK (yellow_cards >= 0),
  red_cards    smallint CHECK (red_cards >= 0),
  CHECK (home_team <> away_team),
  CHECK (status <> 'finished' OR
         num_nulls(home_goals, away_goals, yellow_cards, red_cards) = 0)
);
CREATE INDEX matches_kickoff_idx ON matches (kickoff_at);

-- One prediction per user and match, shared by all of the user's leagues.
-- points stays NULL until the match has been scored.
CREATE TABLE predictions (
  id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  match_id     integer NOT NULL REFERENCES matches (id) ON DELETE CASCADE,
  home_goals   smallint NOT NULL CHECK (home_goals >= 0),
  away_goals   smallint NOT NULL CHECK (away_goals >= 0),
  yellow_cards smallint NOT NULL CHECK (yellow_cards >= 0),
  red_cards    smallint NOT NULL CHECK (red_cards >= 0),
  points       integer,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, match_id)
);
CREATE INDEX predictions_match_idx ON predictions (match_id);
