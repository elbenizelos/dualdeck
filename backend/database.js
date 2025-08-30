const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./dualdeck.db');

// ✅ Create users table (with name field included)
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      email TEXT UNIQUE,
      password TEXT,
      role TEXT
    )
  `);

  // ✅ Insert test users with names (only if not existing)
  db.run(`INSERT OR IGNORE INTO users (name, email, password, role) VALUES 
    ('User One', 'user1@mail.com', 'userpass', 'user'),
    ('Manager One', 'manager1@mail.com', 'manager123', 'manager')
  `);
});

// ✅ Create attendance table
db.run(`
  CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    arrival TEXT,
    leaving TEXT
  )
`);

// ✅ Create scans log table
db.run(`
  CREATE TABLE IF NOT EXISTS scans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT CHECK(type IN ('arrival', 'departure')),
    timestamp TEXT NOT NULL
  )
`);

module.exports = db;
