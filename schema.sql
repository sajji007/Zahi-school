-- Zahi School: database schema (Cloudflare D1 / SQLite)
CREATE TABLE IF NOT EXISTS schools (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  created TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  school_id INTEGER NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','teacher','parent')),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  pass_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS users_phone ON users(phone);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS classes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  school_id INTEGER NOT NULL,
  name TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  school_id INTEGER NOT NULL,
  class_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  father TEXT NOT NULL,
  phone TEXT NOT NULL,
  roll INTEGER,
  fee INTEGER NOT NULL DEFAULT 0,
  comment TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS students_school ON students(school_id, class_id);
CREATE TABLE IF NOT EXISTS attendance (
  school_id INTEGER NOT NULL,
  student_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('P','A','L')),
  PRIMARY KEY (student_id, date)
);
CREATE TABLE IF NOT EXISTS homework (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  school_id INTEGER NOT NULL,
  class_id INTEGER NOT NULL,
  subject TEXT NOT NULL,
  text TEXT NOT NULL,
  date TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  school_id INTEGER NOT NULL,
  class_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  total INTEGER NOT NULL,
  UNIQUE (class_id, name, subject)
);
CREATE TABLE IF NOT EXISTS marks (
  test_id INTEGER NOT NULL,
  student_id INTEGER NOT NULL,
  marks REAL NOT NULL,
  PRIMARY KEY (test_id, student_id)
);
CREATE TABLE IF NOT EXISTS fees (
  school_id INTEGER NOT NULL,
  student_id INTEGER NOT NULL,
  month TEXT NOT NULL,
  amount INTEGER NOT NULL,
  paid_date TEXT NOT NULL,
  PRIMARY KEY (student_id, month)
);
CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  school_id INTEGER NOT NULL,
  class_id INTEGER,
  text TEXT NOT NULL,
  date TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS ann_seen (
  ann_id INTEGER NOT NULL,
  student_id INTEGER NOT NULL,
  PRIMARY KEY (ann_id, student_id)
);
CREATE TABLE IF NOT EXISTS meta (
  school_id INTEGER NOT NULL DEFAULT 0,
  k TEXT NOT NULL,
  v TEXT,
  PRIMARY KEY (school_id, k)
);
CREATE TABLE IF NOT EXISTS timetable (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  school_id INTEGER NOT NULL,
  class_id INTEGER NOT NULL,
  day INTEGER NOT NULL,
  period INTEGER NOT NULL,
  subject TEXT NOT NULL,
  teacher TEXT NOT NULL DEFAULT '',
  time TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS timetable_class ON timetable(class_id, day, period);
CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  school_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  category TEXT NOT NULL,
  amount INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS staff_att (
  school_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('P','A','L')),
  PRIMARY KEY (user_id, date)
);
CREATE TABLE IF NOT EXISTS leaves (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  school_id INTEGER NOT NULL,
  student_id INTEGER NOT NULL,
  from_date TEXT NOT NULL,
  to_date TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  school_id INTEGER NOT NULL,
  student_id INTEGER NOT NULL,
  text TEXT NOT NULL,
  date TEXT NOT NULL,
  reply TEXT,
  reply_date TEXT
);
CREATE TABLE IF NOT EXISTS incomes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  school_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  category TEXT NOT NULL,
  amount INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT ''
);
