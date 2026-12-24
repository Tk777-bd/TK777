import { readFile } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
import { createD1Compat, translateD1Sql } from "./db-compat.js";

test("binds placeholders without changing quoted text or comments", () => {
  const translated = translateD1Sql("SELECT '?' AS literal, name FROM users WHERE id=? -- ?\nAND role=?");
  assert.equal(translated.sql, "SELECT '?' AS literal, name FROM users WHERE id=$1 -- ?\nAND role=$2");
  assert.equal(translated.count, 2);
});

test("translates INSERT OR IGNORE but leaves ordinary INSERT unchanged", () => {
  const ignored = translateD1Sql("INSERT OR IGNORE INTO settings(key,value) VALUES(?,?)");
  assert.match(ignored.sql, /^INSERT INTO settings/);
  assert.match(ignored.sql, /ON CONFLICT DO NOTHING$/);
  const normal = translateD1Sql("INSERT INTO settings(key,value) VALUES(?,?)");
  assert.doesNotMatch(normal.sql, /ON CONFLICT DO NOTHING/);
});

test("preserves explicit ON CONFLICT upsert clauses", () => {
  const translated = translateD1Sql("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value");
  assert.match(translated.sql, /ON CONFLICT\(key\) DO UPDATE/);
  assert.doesNotMatch(translated.sql, /DO NOTHING/);
});

test("preserves PostgreSQL transaction-scoped advisory locks", () => {
  const translated = translateD1Sql("SELECT pg_advisory_xact_lock(777, hashtext(?))");
  assert.equal(translated.sql, "SELECT pg_advisory_xact_lock(777, hashtext($1))");
  assert.equal(translated.count, 1);
});

test("translates SQLite date expressions used by TK777", () => {
  const expiry = translateD1Sql("SELECT CAST(strftime('%s',datetime(created_at,'+'||?||' days')) AS INTEGER) FROM signup_bonus_turnovers WHERE user_id=?");
  assert.match(expiry.sql, /EXTRACT\(EPOCH FROM \(created_at::timestamp \+ \(\(\$1::text \|\| ' days'\)::interval\)\)\)::bigint/);
  assert.equal(expiry.count, 2);

  const month = translateD1Sql("SELECT COUNT(*) FROM referrals WHERE referrer_user_id=? AND strftime('%Y-%m',created_at,'+6 hours')=strftime('%Y-%m','now','+6 hours')");
  assert.match(month.sql, /to_char\(\(created_at::timestamp \+ interval '6 hours'\),'YYYY-MM'\)/);
  assert.match(month.sql, /to_char\(\(CURRENT_TIMESTAMP \+ interval '6 hours'\),'YYYY-MM'\)/);
});

test("casts CURRENT_TIMESTAMP for D1 text timestamp columns", () => {
  const translated = translateD1Sql("UPDATE internal_messages SET read_at=CURRENT_TIMESTAMP WHERE user_id=? AND read_at IS NULL");
  assert.match(translated.sql, /read_at=to_char\(CURRENT_TIMESTAMP,'YYYY-MM-DD HH24:MI:SS'\)/);
  assert.match(translated.sql, /WHERE user_id=\$1/);
});

test("translates last-change checks and turnover scalar MIN", () => {
  const translated = translateD1Sql("UPDATE deposit_turnovers SET completed_total=MIN(required_total,completed_total+(SELECT amount FROM deposit_turnover_events WHERE id=?)) WHERE user_id=? AND changes()=1", 1);
  assert.match(translated.sql, /LEAST\(required_total,completed_total\+\(SELECT amount FROM deposit_turnover_events WHERE id=\$1\)\)/);
  assert.match(translated.sql, /AND 1=1/);
  assert.equal(translated.count, 2);
});

test("rejects unsupported schema introspection and SQLite trigger DDL in PostgreSQL mode", () => {
  assert.throws(() => translateD1Sql("PRAGMA foreign_keys"), /PRAGMA/);
  assert.throws(() => translateD1Sql("CREATE TRIGGER x AFTER INSERT ON y BEGIN SELECT 1; END"), /trigger DDL/);
});

test("emulates PRAGMA table_info through PostgreSQL information_schema", async () => {
  const calls = [];
  const client = {
    async query(sql, values) {
      calls.push({ sql, values });
      return { rows: [{ name: "id", type: "text", pk: 1 }], rowCount: 1 };
    }
  };
  const db = createD1Compat(client);
  const result = await db.prepare("PRAGMA table_info(users)").all();
  assert.equal(calls.length, 1);
  assert.ok(calls[0].sql.includes("information_schema.columns"));
  assert.deepEqual(calls[0].values, ["users"]);
  assert.equal(result.results[0].name, "id");
  assert.equal(result.results[0].type, "text");
});

test("translates static Worker SQL outside PRAGMA and trigger DDL", async () => {
  const source = await readFile(new URL("./worker.js", import.meta.url), "utf8");
  const re = /\.prepare\s*\(\s*(['"\x60])/g;
  let match;
  let checked = 0;
  while ((match = re.exec(source))) {
    const quote = match[1];
    const start = re.lastIndex;
    let i = start;
    let escaped = false;
    while (i < source.length) {
      const ch = source[i];
      if (escaped) { escaped = false; i++; continue; }
      if (ch === "\\") { escaped = true; i++; continue; }
      if (ch === quote) break;
      i++;
    }
    const sql = source.slice(start, i).trim();
    re.lastIndex = i + 1;
    if (/^(?:PRAGMA\b|CREATE\s+TRIGGER\b|DROP\s+TRIGGER\b)/i.test(sql)) continue;
    if (sql.indexOf("$" + "{") >= 0) continue;
    const translated = translateD1Sql(sql, 1).sql;
    assert.doesNotMatch(translated, /\b(?:date|strftime|datetime|randomblob|changes)\s*\(/i, sql);
    assert.doesNotMatch(translated, /\bINSERT\s+OR\s+IGNORE\b/i, sql);
    checked++;
  }
  assert.ok(checked > 350, "expected to audit most static Worker statements");
});

test("batch executes in one transaction and carries changes() state", async () => {
  const calls = [];
  const client = {
    async query(sql, values) {
      calls.push({ sql, values });
      if (sql === "BEGIN" || sql === "COMMIT" || sql === "ROLLBACK") return { rows: [], rowCount: 0 };
      return { rows: [], rowCount: /^UPDATE/i.test(sql) ? 1 : 0 };
    }
  };
  const db = createD1Compat(client);
  await db.batch([
    db.prepare("UPDATE users SET balance=balance+? WHERE id=?").bind(5, "u1"),
    db.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) SELECT ?,id,'x',?,balance,'x' FROM users WHERE id=? AND changes()=1").bind("t1", 5, "u1")
  ]);
  assert.equal(calls[0].sql, "BEGIN");
  assert.match(calls[2].sql, /AND 1=1/);
  assert.equal(calls.at(-1).sql, "COMMIT");
});

test("PostgreSQL mode verifies existing D1 schema DDL without executing DDL", async () => {
  const calls = [];
  const client = {
    async query(sql, values) {
      calls.push({ sql, values });
      if (sql.includes("to_regclass")) return { rows: [{ relation: "tk777_live.users" }], rowCount: 1 };
      if (sql.includes("information_schema.columns")) return { rows: [{ "?column?": 1 }], rowCount: 1 };
      if (sql.includes("pg_indexes")) return { rows: [{ "?column?": 1 }], rowCount: 1 };
      throw new Error("Unexpected SQL execution: " + sql);
    }
  };
  const db = createD1Compat(client);
  const table = await db.prepare("CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY)").run();
  const column = await db.prepare("ALTER TABLE users ADD COLUMN balance NUMERIC").run();
  const index = await db.prepare("CREATE INDEX IF NOT EXISTS idx_users_balance ON users(balance)").run();
  assert.equal(table.meta.changes, 0);
  assert.equal(column.meta.changes, 0);
  assert.equal(index.meta.changes, 0);
  assert.equal(calls.length, 3);
});

test("PostgreSQL mode fails closed when a required schema object is missing", async () => {
  const client = {
    async query(sql) {
      if (sql.includes("to_regclass")) return { rows: [{ relation: null }], rowCount: 1 };
      throw new Error("Unexpected SQL execution");
    }
  };
  const db = createD1Compat(client);
  await assert.rejects(
    db.prepare("CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY)").run(),
    /missing required table: users/
  );
});

test("translates SQLite date() comparisons to PostgreSQL DATE casts", () => {
  const translated = translateD1Sql("SELECT id FROM referrals WHERE date(created_at)>=date(?) AND date(created_at)<=date(?)");
  assert.match(translated.sql, /CAST\(created_at AS DATE\)>=CAST\(\$1 AS DATE\)/);
  assert.match(translated.sql, /CAST\(created_at AS DATE\)<=CAST\(\$2 AS DATE\)/);
  assert.equal(translated.count, 2);
});
