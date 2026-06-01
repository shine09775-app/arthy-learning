-- Arthy Learning Portfolio — Cloudflare D1 Schema
-- Run: wrangler d1 execute arthy-db --file=schema.sql --remote

DROP TABLE IF EXISTS xp_log;
DROP TABLE IF EXISTS journal;
DROP TABLE IF EXISTS tasks;
DROP TABLE IF EXISTS portfolio;
DROP TABLE IF EXISTS courses;
DROP TABLE IF EXISTS universities;
DROP TABLE IF EXISTS roadmap_goals;
DROP TABLE IF EXISTS profile;

CREATE TABLE profile (
  id TEXT PRIMARY KEY DEFAULT 'arthy',
  name TEXT NOT NULL DEFAULT 'Arthy',
  grade TEXT,
  school TEXT,
  bio TEXT,
  level INTEGER DEFAULT 1,
  total_xp INTEGER DEFAULT 0,
  streak_days INTEGER DEFAULT 0,
  last_active TEXT,
  avatar_color TEXT DEFAULT '#6366f1',
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE courses (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  provider TEXT,
  subject TEXT,
  level TEXT CHECK(level IN ('Beginner','Foundation','Intermediate','Advanced')),
  url TEXT,
  status TEXT DEFAULT 'not_started' CHECK(status IN ('not_started','in_progress','completed')),
  progress INTEGER DEFAULT 0 CHECK(progress >= 0 AND progress <= 100),
  notes TEXT,
  weekly_hours REAL DEFAULT 1,
  xp_value INTEGER DEFAULT 100,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE portfolio (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT,
  date TEXT,
  description TEXT,
  skills TEXT,
  outcome TEXT,
  evidence_url TEXT,
  reflection TEXT,
  xp_value INTEGER DEFAULT 100,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subject TEXT,
  due_date TEXT,
  estimated_hours REAL DEFAULT 1,
  status TEXT DEFAULT 'todo' CHECK(status IN ('todo','in_progress','done')),
  xp_value INTEGER DEFAULT 20,
  week_start TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE journal (
  id TEXT PRIMARY KEY,
  title TEXT,
  learned TEXT,
  problem_solved TEXT,
  skill_improved TEXT,
  next_action TEXT,
  tags TEXT,
  xp_earned INTEGER DEFAULT 30,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE universities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT,
  faculty TEXT,
  required_exams TEXT,
  portfolio_notes TEXT,
  priority TEXT DEFAULT 'medium' CHECK(priority IN ('high','medium','low')),
  target_year INTEGER,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE roadmap_goals (
  id TEXT PRIMARY KEY,
  subject TEXT NOT NULL,
  title TEXT NOT NULL,
  level TEXT,
  description TEXT,
  status TEXT DEFAULT 'pending' CHECK(status IN ('pending','active','completed')),
  order_index INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE xp_log (
  id TEXT PRIMARY KEY,
  source_type TEXT,
  source_id TEXT,
  source_name TEXT,
  xp INTEGER,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_courses_subject ON courses(subject);
CREATE INDEX idx_courses_status ON courses(status);
CREATE INDEX idx_portfolio_category ON portfolio(category);
CREATE INDEX idx_tasks_week ON tasks(week_start);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_xp_created ON xp_log(created_at);
