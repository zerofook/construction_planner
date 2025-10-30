CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  context JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
