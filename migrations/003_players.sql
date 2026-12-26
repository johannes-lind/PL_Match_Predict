-- Season totals per player, imported from the FPL API.
CREATE TABLE player_stats (
  id      integer PRIMARY KEY, -- FPL player id
  name    text NOT NULL,
  team    text NOT NULL,
  goals   smallint NOT NULL,
  assists smallint NOT NULL
);
