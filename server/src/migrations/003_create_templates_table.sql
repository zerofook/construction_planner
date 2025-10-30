CREATE TABLE templates (
  id TEXT PRIMARY KEY,
  applies_if JSONB NOT NULL,
  body JSONB NOT NULL
);
