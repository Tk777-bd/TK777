const DML_START = /^\s*(?:INSERT|UPDATE|DELETE|WITH)\b/i;

function bindPlaceholders(sql) {
  let out = "";
  let index = 0;
  let state = "normal";
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    const next = sql[i + 1];
    if (state === "single") {
      out += ch;
      if (ch === "'" && next === "'") { out += next; i++; }
      else if (ch === "'") state = "normal";
      else if (ch === "\\" && next) { out += next; i++; }
      continue;
    }
    if (state === "double") {
      out += ch;
      if (ch === '"' && next === '"') { out += next; i++; }
      else if (ch === '"') state = "normal";
      continue;
    }
    if (state === "line") {
      out += ch;
      if (ch === "\n") state = "normal";
      continue;
    }
    if (state === "block") {
      out += ch;
      if (ch === "*" && next === "/") { out += next; i++; state = "normal"; }
      continue;
    }
    if (ch === "'") { state = "single"; out += ch; continue; }
    if (ch === '"') { state = "double"; out += ch; continue; }
    if (ch === "-" && next === "-") { state = "line"; out += ch + next; i++; continue; }
    if (ch === "/" && next === "*") { state = "block"; out += ch + next; i++; continue; }
    if (ch === "?") { out += "$" + (++index); continue; }
    out += ch;
  }
  return { sql: out, count: index };
}

export function translateD1Sql(input, lastChanges = 0) {
  let sql = String(input || "").trim();
  if (!sql) throw new Error("Empty SQL statement");
  if (/^\s*PRAGMA\b/i.test(sql)) {
    throw new Error("PRAGMA is not available in PostgreSQL mode; schema initialization must be skipped.");
  }
  if (/^\s*(?:CREATE|DROP)\s+TRIGGER\b/i.test(sql)) {
    throw new Error("SQLite trigger DDL is disabled in PostgreSQL mode; native PostgreSQL triggers are installed separately.");
  }

  const wasInsertOrIgnore = /^\s*INSERT\s+OR\s+IGNORE\s+INTO\b/i.test(sql);
  const bound = bindPlaceholders(sql);
  sql = bound.sql;
  // Match SQLite/D1's UTC text timestamp format (no timezone suffix or fractional seconds).
  sql = sql.replace(/\bCURRENT_TIMESTAMP\b/g, "to_char(CURRENT_TIMESTAMP,'YYYY-MM-DD HH24:MI:SS')");
  sql = sql.replace(/\bdate\s*\(\s*([^()]+?)\s*\)/gi, (_, expression) => "CAST(" + expression.trim() + " AS DATE)");
  sql = sql.replace(/^\s*INSERT\s+OR\s+IGNORE\s+INTO\b/i, "INSERT INTO");
  sql = sql.replace(/^\s*ALTER\s+TABLE\s+([a-zA-Z_][\w]*)\s+ADD\s+COLUMN\s+(?!IF\s+NOT\s+EXISTS\b)/i,
    "ALTER TABLE $1 ADD COLUMN IF NOT EXISTS ");

  sql = sql.replace(/lower\s*\(\s*hex\s*\(\s*randomblob\s*\(\s*16\s*\)\s*\)\s*\)/gi,
    "replace(gen_random_uuid()::text,'-','')");
  sql = sql.replace(/hex\s*\(\s*randomblob\s*\(\s*16\s*\)\s*\)/gi,
    "upper(replace(gen_random_uuid()::text,'-',''))");

  sql = sql.replace(/strftime\s*\(\s*'%s'\s*,\s*datetime\s*\(\s*created_at\s*,\s*'\+'\s*\|\|\s*\$(\d+)\s*\|\|\s*' days'\s*\)\s*\)/gi,
    (_, n) => "EXTRACT(EPOCH FROM (created_at::timestamp + (($" + n + "::text || ' days')::interval)))::bigint");
  sql = sql.replace(/strftime\s*\(\s*'%Y-%m'\s*,\s*created_at\s*,\s*'\+6 hours'\s*\)/gi,
    "to_char((created_at::timestamp + interval '6 hours'),'YYYY-MM')");
  sql = sql.replace(/strftime\s*\(\s*'%Y-%m'\s*,\s*'now'\s*,\s*'\+6 hours'\s*\)/gi,
    "to_char((CURRENT_TIMESTAMP + interval '6 hours'),'YYYY-MM')");
  sql = sql.replace(/strftime\s*\(\s*'%Y-%m-01 00:00:00'\s*,\s*'now'\s*,\s*'\+6 hours'\s*,\s*'start of month'\s*,\s*'-6 hours'\s*\)/gi,
    "to_char(date_trunc('month',CURRENT_TIMESTAMP + interval '6 hours') - interval '6 hours','YYYY-MM-DD HH24:MI:SS')");
  sql = sql.replace(/strftime\s*\(\s*'%Y-%m-01 00:00:00'\s*,\s*'now'\s*,\s*'\+6 hours'\s*,\s*'start of month'\s*,\s*'\+1 month'\s*,\s*'-6 hours'\s*\)/gi,
    "to_char(date_trunc('month',CURRENT_TIMESTAMP + interval '6 hours') + interval '1 month' - interval '6 hours','YYYY-MM-DD HH24:MI:SS')");

  sql = sql.replace(/datetime\s*\(\s*'now'\s*,\s*'\+1 minute'\s*\)/gi,
    "to_char(CURRENT_TIMESTAMP + interval '1 minute','YYYY-MM-DD HH24:MI:SS')");
  sql = sql.replace(/datetime\s*\(\s*'now'\s*\)/gi,
    "to_char(CURRENT_TIMESTAMP,'YYYY-MM-DD HH24:MI:SS')");

  sql = sql.replace(/MIN\s*\(\s*required_total\s*,\s*completed_total\s*\+\s*\(\s*SELECT\s+amount\s+FROM\s+deposit_turnover_events\s+WHERE\s+id\s*=\s*\$(\d+)\s*\)\s*\)/gi,
    (_, n) => "LEAST(required_total,completed_total+(SELECT amount FROM deposit_turnover_events WHERE id=$" + n + "))");

  sql = sql.replace(/\bchanges\s*\(\s*\)/gi, String(Math.max(0, Number(lastChanges) || 0)));

  if (wasInsertOrIgnore && !/\bON\s+CONFLICT\b/i.test(sql)) {
    sql = sql.replace(/;\s*$/, "");
    sql += " ON CONFLICT DO NOTHING";
  }

  return { sql, count: bound.count };
}

async function skipPreprovisionedDdl(client, sql) {
  let match = /^\s*CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+([a-zA-Z_][\w]*)/i.exec(sql);
  if (match) {
    const result = await client.query("SELECT to_regclass($1) AS relation", [match[1]]);
    if (result.rows?.[0]?.relation) return true;
    throw new Error("PostgreSQL schema is missing required table: " + match[1] + ". Apply the reviewed TK777 schema migration before enabling Supabase mode.");
  }

  match = /^\s*ALTER\s+TABLE\s+([a-zA-Z_][\w]*)\s+ADD\s+COLUMN\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z_][\w]*)/i.exec(sql);
  if (match) {
    const result = await client.query(
      "SELECT 1 FROM information_schema.columns WHERE table_schema=current_schema() AND table_name=$1 AND column_name=$2 LIMIT 1",
      [match[1], match[2]]
    );
    if (result.rows?.length) return true;
    throw new Error("PostgreSQL schema is missing required column: " + match[1] + "." + match[2] + ". Apply the reviewed TK777 schema migration before enabling Supabase mode.");
  }

  match = /^\s*CREATE\s+(UNIQUE\s+)?INDEX\s+IF\s+NOT\s+EXISTS\s+([a-zA-Z_][\w]*)\s+ON\s+([a-zA-Z_][\w]*)\s*\(([^)]+)\)/i.exec(sql);
  if (match) {
    const unique = Boolean(match[1]);
    const indexName = match[2];
    const tableName = match[3];
    const columns = match[4].replace(/\s+/g, "");
    const result = await client.query(
      "SELECT 1 FROM pg_indexes WHERE schemaname=current_schema() AND (indexname=$1 OR (tablename=$2 AND indexdef ILIKE $3 AND ($4::boolean=false OR indexdef ILIKE 'CREATE UNIQUE INDEX%'))) LIMIT 1",
      [indexName, tableName, "%USING btree (" + columns + ")%", unique]
    );
    if (result.rows?.length) return true;
    throw new Error("PostgreSQL schema is missing required index: " + indexName + ". Apply the reviewed TK777 schema migration before enabling Supabase mode.");
  }

  return false;
}

class D1CompatStatement {
  constructor(db, sql, values = []) {
    this.db = db;
    this.sql = sql;
    this.values = values;
  }

  bind(...values) {
    return new D1CompatStatement(this.db, this.sql, values);
  }

  async execute() {
    // The Supabase schema is provisioned separately. Treat D1's repeated IF NOT EXISTS
    // setup as a verification-only operation so the least-privilege Worker role never
    // needs DDL permissions and cannot silently mutate production schema.
    if (await skipPreprovisionedDdl(this.db.client, this.sql)) {
      return { rows: [], rowCount: 0 };
    }
    // D1 PRAGMA table_info is used by registration/admin setup to detect legacy ID types.
    // Emulate only this read-only metadata query using PostgreSQL information_schema.
    const pragmaInfo = /^\s*PRAGMA\s+table_info\s*\(\s*["']?([a-zA-Z_][\w]*)["']?\s*\)\s*;?\s*$/i.exec(this.sql);
    if (pragmaInfo) {
      return await this.db.client.query(
        `SELECT c.ordinal_position - 1 AS cid,
                c.column_name AS name,
                CASE WHEN c.data_type = 'USER-DEFINED' THEN c.udt_name ELSE c.data_type END AS type,
                CASE WHEN c.is_nullable = 'NO' THEN 1 ELSE 0 END AS notnull,
                c.column_default AS dflt_value,
                CASE WHEN EXISTS (
                  SELECT 1
                  FROM information_schema.table_constraints tc
                  JOIN information_schema.key_column_usage kcu
                    ON kcu.constraint_name = tc.constraint_name
                   AND kcu.constraint_schema = tc.constraint_schema
                  WHERE tc.constraint_type = 'PRIMARY KEY'
                    AND tc.table_schema = c.table_schema
                    AND tc.table_name = c.table_name
                    AND kcu.column_name = c.column_name
                ) THEN 1 ELSE 0 END AS pk
         FROM information_schema.columns c
         WHERE c.table_schema = current_schema()
           AND c.table_name = $1
         ORDER BY c.ordinal_position`,
        [pragmaInfo[1]]
      );
    }
    const translated = translateD1Sql(this.sql, this.db.lastChanges);
    if (translated.count !== this.values.length) {
      throw new Error("SQL placeholder count (" + translated.count + ") does not match bound values (" + this.values.length + ")");
    }
    const result = await this.db.client.query(translated.sql, this.values);
    if (DML_START.test(this.sql)) this.db.lastChanges = Number(result.rowCount || 0);
    return result;
  }

  async first() {
    const result = await this.execute();
    return result.rows?.[0] ?? null;
  }

  async all() {
    const result = await this.execute();
    return {
      results: result.rows || [],
      success: true,
      meta: { changes: Number(result.rowCount || 0) }
    };
  }

  async run() {
    const result = await this.execute();
    return {
      success: true,
      meta: { changes: Number(result.rowCount || 0) }
    };
  }
}

export function createD1Compat(client) {
  const db = {
    dialect: "postgres",
    client,
    lastChanges: 0,
    prepare(sql) {
      return new D1CompatStatement(db, sql);
    },
    async batch(statements) {
      if (!Array.isArray(statements)) throw new TypeError("batch expects an array of prepared statements");
      await client.query("BEGIN");
      try {
        const results = [];
        for (const statement of statements) {
          if (!(statement instanceof D1CompatStatement) || statement.db !== db) {
            throw new TypeError("All batch statements must belong to the same database adapter");
          }
          const result = await statement.execute();
          results.push({ success: true, meta: { changes: Number(result.rowCount || 0) } });
        }
        await client.query("COMMIT");
        return results;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
  };
  return db;
}
