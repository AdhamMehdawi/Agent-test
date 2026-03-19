-- ============================================================
-- Vibe Design Platform - Database Schema
-- PostgreSQL with UUID support
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users
CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email       TEXT UNIQUE NOT NULL,
  name        TEXT,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Projects
CREATE TABLE projects (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  design_md   TEXT DEFAULT '',
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_projects_user ON projects(user_id);

-- Screens
CREATE TABLE screens (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id      UUID REFERENCES projects(id) ON DELETE CASCADE,
  exploration_id  UUID REFERENCES explorations(id) ON DELETE SET NULL,
  title           TEXT,
  html            TEXT NOT NULL,
  screenshot_url  TEXT,
  canvas_x        FLOAT DEFAULT 0,
  canvas_y        FLOAT DEFAULT 0,
  canvas_w        FLOAT DEFAULT 1280,
  canvas_h        FLOAT DEFAULT 800,
  prompt          TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_screens_project ON screens(project_id);
CREATE INDEX idx_screens_exploration ON screens(exploration_id);

-- Explorations (parallel design directions)
CREATE TABLE explorations (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id  UUID REFERENCES projects(id) ON DELETE CASCADE,
  name        TEXT,
  status      TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  llm_history JSONB DEFAULT '[]'::jsonb,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_explorations_project ON explorations(project_id);

-- Prototype Links (screen-to-screen navigation)
CREATE TABLE prototype_links (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id        UUID REFERENCES projects(id) ON DELETE CASCADE,
  source_screen_id  UUID REFERENCES screens(id) ON DELETE CASCADE,
  target_screen_id  UUID REFERENCES screens(id) ON DELETE CASCADE,
  trigger_selector  TEXT,
  transition_type   TEXT DEFAULT 'slide' CHECK (transition_type IN ('slide', 'fade', 'none'))
);

CREATE INDEX idx_links_project ON prototype_links(project_id);
CREATE INDEX idx_links_source ON prototype_links(source_screen_id);

-- Design Tokens (parsed from DESIGN.md)
CREATE TABLE design_tokens (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id  UUID REFERENCES projects(id) ON DELETE CASCADE,
  category    TEXT CHECK (category IN ('color', 'typography', 'spacing', 'component', 'layout')),
  name        TEXT,
  value       TEXT,
  metadata    JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX idx_tokens_project ON design_tokens(project_id);
CREATE INDEX idx_tokens_category ON design_tokens(category);

-- Generation Cache (for cost optimization)
CREATE TABLE generation_cache (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  prompt_hash     TEXT NOT NULL,
  design_system_hash TEXT,
  html            TEXT NOT NULL,
  model           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  hit_count       INTEGER DEFAULT 0
);

CREATE UNIQUE INDEX idx_cache_prompt ON generation_cache(prompt_hash, design_system_hash);

-- Audit Log
CREATE TABLE audit_log (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES users(id),
  project_id  UUID REFERENCES projects(id),
  action      TEXT NOT NULL,
  details     JSONB,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_user ON audit_log(user_id);
CREATE INDEX idx_audit_project ON audit_log(project_id);
