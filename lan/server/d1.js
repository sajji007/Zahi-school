// A small stand-in for Cloudflare D1 on top of SQLite (sql.js), so the same school server code
// runs on the school's own laptop. The database lives in one file; every change is written to disk.
const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const norm = v => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);

class Stmt {
  constructor(db, sql, params = []) { this.db = db; this.sql = sql; this.params = params; }
  bind(...args) { return new Stmt(this.db, this.sql, args.map(norm)); }
  _exec() {
    const s = this.db.sql.prepare(this.sql);
    try {
      if (this.params.length) s.bind(this.params);
      const rows = [];
      while (s.step()) rows.push(s.getAsObject());
      return rows;
    } finally { s.free(); }
  }
  _meta() {
    const r = this.db.sql.exec('SELECT last_insert_rowid() id, changes() ch');
    const [id, ch] = r[0] ? r[0].values[0] : [0, 0];
    return { last_row_id: id, changes: ch };
  }
  async first(col) { const rows = this._exec(); this.db.dirty(this.sql); const r = rows[0] || null; return r && col ? r[col] : r; }
  async all() { const results = this._exec(); this.db.dirty(this.sql); return { results, success: true, meta: this._meta() }; }
  async run() { const results = this._exec(); this.db.dirty(this.sql); return { results, success: true, meta: this._meta() }; }
  async raw() { return (await this.all()).results.map(o => Object.values(o)); }
}

class LocalD1 {
  constructor(sql, file) { this.sql = sql; this.file = file; this.timer = null; }
  prepare(q) { return new Stmt(this, q); }
  async batch(list) {
    this.sql.exec('BEGIN');
    try {
      const out = list.map(s => { const results = s._exec(); return { results, success: true, meta: s._meta() }; });
      this.sql.exec('COMMIT');
      this.dirty('write');
      return out;
    } catch (e) { try { this.sql.exec('ROLLBACK'); } catch {} throw e; }
  }
  async exec(q) { this.sql.exec(q); this.dirty('write'); }
  dirty(q) {
    if (/^\s*select/i.test(q)) return;
    // saved at most 0.4 s after the first unsaved change, even while writes keep coming
    if (!this.timer) this.timer = setTimeout(() => this.save(), 400);
  }
  // Write to a temp file first, then swap, so a power cut never leaves a half-written database.
  save() {
    clearTimeout(this.timer); this.timer = null;
    const data = Buffer.from(this.sql.export());
    this.sql.exec('PRAGMA foreign_keys = ON'); // export() reopens the database and resets pragmas
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, data);
    fs.renameSync(tmp, this.file);
  }
}

async function openDb(file, wasmFile) {
  const SQL = await initSqlJs(wasmFile ? { locateFile: () => wasmFile } : {});
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const bytes = fs.existsSync(file) ? fs.readFileSync(file) : null;
  const db = new LocalD1(bytes ? new SQL.Database(bytes) : new SQL.Database(), file);
  db.sql.exec('PRAGMA foreign_keys = ON');
  return db;
}
module.exports = { openDb };
