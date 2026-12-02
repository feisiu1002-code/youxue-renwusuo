const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "data");
const DB_PATH = path.join(DATA_DIR, "app.db");

function openDatabase() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  migrate(db);
  return db;
}

function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS modules (
      id INTEGER PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      intro TEXT NOT NULL DEFAULT '',
      concept_text TEXT NOT NULL DEFAULT '',
      day_flow_json TEXT NOT NULL DEFAULT '[]',
      field_rules_json TEXT NOT NULL DEFAULT '[]',
      packing_json TEXT NOT NULL DEFAULT '[]',
      is_demo INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS tours (
      id INTEGER PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      module_id INTEGER NOT NULL REFERENCES modules(id),
      note TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY,
      module_id INTEGER NOT NULL REFERENCES modules(id),
      key TEXT NOT NULL,
      name TEXT NOT NULL,
      mission TEXT NOT NULL DEFAULT '',
      focus TEXT NOT NULL DEFAULT '',
      collect TEXT NOT NULL DEFAULT '',
      deliverable TEXT NOT NULL DEFAULT '',
      tools TEXT NOT NULL DEFAULT '',
      tip TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      UNIQUE (module_id, key)
    );

    CREATE TABLE IF NOT EXISTS tools (
      id INTEGER PRIMARY KEY,
      module_id INTEGER NOT NULL REFERENCES modules(id),
      name TEXT NOT NULL,
      users TEXT NOT NULL DEFAULT '',
      usage TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY,
      module_id INTEGER NOT NULL REFERENCES modules(id),
      title TEXT NOT NULL,
      role_key TEXT NOT NULL DEFAULT '',
      detail TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS forum_schedule (
      id INTEGER PRIMARY KEY,
      module_id INTEGER NOT NULL REFERENCES modules(id),
      time_range TEXT NOT NULL DEFAULT '',
      duration TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS forum_structure (
      id INTEGER PRIMARY KEY,
      module_id INTEGER NOT NULL REFERENCES modules(id),
      title TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS forum_questions (
      id INTEGER PRIMARY KEY,
      module_id INTEGER NOT NULL REFERENCES modules(id),
      content TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS groups (
      id INTEGER PRIMARY KEY,
      tour_id INTEGER NOT NULL REFERENCES tours(id),
      name TEXT NOT NULL,
      team_code TEXT UNIQUE,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS team_sessions (
      token TEXT PRIMARY KEY,
      group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS team_notes (
      id INTEGER PRIMARY KEY,
      group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      role_key TEXT NOT NULL DEFAULT '',
      task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
      body TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS team_notes_unique
      ON team_notes (group_id, role_key, IFNULL(task_id, 0));

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      portal TEXT NOT NULL CHECK (portal IN ('admin', 'student')),
      tour_id INTEGER REFERENCES tours(id),
      group_id INTEGER REFERENCES groups(id),
      role_id INTEGER REFERENCES roles(id)
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
      body TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      UNIQUE (user_id, task_id)
    );

    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY,
      group_id INTEGER NOT NULL UNIQUE REFERENCES groups(id) ON DELETE CASCADE,
      opening TEXT NOT NULL DEFAULT '',
      evidence_json TEXT NOT NULL DEFAULT '{}',
      conclusion TEXT NOT NULL DEFAULT '',
      submitted_at TEXT,
      updated_at TEXT NOT NULL,
      updated_by INTEGER REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS feedback (
      id INTEGER PRIMARY KEY,
      group_id INTEGER NOT NULL UNIQUE REFERENCES groups(id) ON DELETE CASCADE,
      level TEXT NOT NULL CHECK (level IN ('supplement', 'met', 'excellent')),
      comment TEXT NOT NULL DEFAULT '',
      given_by INTEGER REFERENCES users(id),
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS exchange_routes (
      id INTEGER PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      place TEXT NOT NULL,
      duration TEXT NOT NULL,
      audience TEXT NOT NULL,
      code_label TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      objectives_json TEXT NOT NULL DEFAULT '[]',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS route_tasks (
      id INTEGER PRIMARY KEY,
      route_code TEXT NOT NULL REFERENCES exchange_routes(code),
      day_label TEXT NOT NULL DEFAULT '',
      visit_point TEXT NOT NULL,
      task_text TEXT NOT NULL DEFAULT '',
      learning_points_json TEXT NOT NULL DEFAULT '[]',
      alternative_group TEXT NOT NULL DEFAULT '',
      alternative_label TEXT NOT NULL DEFAULT '',
      tech_element TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS route_roles (
      id INTEGER PRIMARY KEY,
      route_code TEXT NOT NULL REFERENCES exchange_routes(code),
      key TEXT NOT NULL,
      name TEXT NOT NULL,
      brief TEXT NOT NULL DEFAULT '',
      tools TEXT NOT NULL DEFAULT '',
      mission TEXT NOT NULL DEFAULT '',
      bring TEXT NOT NULL DEFAULT '',
      tone TEXT NOT NULL DEFAULT '',
      icon TEXT NOT NULL DEFAULT '',
      tech_element TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      UNIQUE (route_code, key)
    );

    CREATE TABLE IF NOT EXISTS route_answers (
      id INTEGER PRIMARY KEY,
      route_code TEXT NOT NULL REFERENCES exchange_routes(code),
      task_id INTEGER REFERENCES route_tasks(id) ON DELETE SET NULL,
      visit_point TEXT NOT NULL DEFAULT '',
      display_name TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS route_answers_route_created
      ON route_answers (route_code, created_at DESC, id DESC);
  `);

  const groupCols = db.prepare("PRAGMA table_info(groups)").all();
  if (!groupCols.some((col) => col.name === "team_code")) {
    db.exec("ALTER TABLE groups ADD COLUMN team_code TEXT;");
  }
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS groups_team_code_unique ON groups (team_code) WHERE team_code IS NOT NULL;");

  addNullableColumn(db, "route_tasks", "tech_element");
  addNullableColumn(db, "route_roles", "tech_element");
  for (const column of [
    "photo_src",
    "photo_alt",
    "photo_kind",
    "photo_credit",
    "photo_source_url",
    "photo_license_url",
  ]) {
    addNullableColumn(db, "route_tasks", column);
  }
}

function addNullableColumn(db, table, column) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!cols.some((col) => col.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} TEXT;`);
  }
}

function tableExists(db, name) {
  return Boolean(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?").get(name));
}

module.exports = { openDatabase, DB_PATH, DATA_DIR };
