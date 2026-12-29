-- Enforce case-insensitive unique team names (FEAT-004 decision)
CREATE UNIQUE INDEX IF NOT EXISTS uq_teams_name_lower ON teams (LOWER(name));