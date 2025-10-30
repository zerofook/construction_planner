CREATE TABLE steps (
  id UUID PRIMARY KEY,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  depends_on TEXT[] DEFAULT '{}',
  skill_level TEXT,
  mode TEXT,
  materials JSONB,
  tools JSONB,
  estimates JSONB,
  checks JSONB,
  metadata JSONB,
  order_index INT
);
