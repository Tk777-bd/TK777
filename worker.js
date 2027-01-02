import { Client } from "pg";
import * as WebPush from "@portable/web-push";
import { createD1Compat } from "./db-compat.js";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS"
};

const parseDepositContent = raw => {
  const defaults = {
    fields: {
      pageTitle: "Deposit",
      numberLabel: "NUMBER · COPY ONLY",
      copyButton: "Copy",
      numberNotice: "এটি শুধু সেন্ড মানি নম্বর। কোনো ক্যাশ আউট করবেন না।",
      paymentTitle: "পেমেন্ট পদ্ধতি (Wallet)",
      amountLabel: "পরিমাণ",
      amountPlaceholder: "Amount লিখুন",
      referenceLabel: "Transaction ID",
      referencePlaceholder: "Transaction ID লিখুন",
      referenceHint: "সঠিক Transaction ID লিখুন। এটি আসল ডকুমেন্ট।",
      submitButton: "Submit Request",
      historyTitle: "আমার Requests",
      loadingText: "লোড হচ্ছে…",
      backButton: "Member Center",
      chooseMethodError: "আগে একটি পেমেন্ট পদ্ধতি সিলেক্ট করুন।",
      amountError: "সঠিক Amount লিখুন।",
      referenceError: "Transaction ID লিখুন।",
      successMessage: "ডিপজিট Request জমা হয়েছে। ২ মিনিটের মধ্যে টাকা জমা হবে।",
      emptyHistory: "এখনো কোনো Request নেই",
      historySuffix: "(টাকা)",
      statusPending: "Pending",
      statusAccepted: "Accepted",
      statusCancelled: "Cancelled",
      currencyPrefix: "৳",
      methodBkash: "bKash",
      methodNagad: "Nagad",
      methodRocket: "Rocket",
      Badge: "BD",
      copiedButton: "Copied",
      copySuccess: "নম্বর কপি হয়েছে",
      preset100: "100",
      preset200: "200",
      preset300: "300",
      preset500: "500",
      preset1000: "1000"
    },
    categories: []
  };

  try {
    const parsed = JSON.parse(String(raw || "{}"));
    const fields = {};
    for (const [key, fallback] of Object.entries(defaults.fields)) {
      const value = parsed?.fields?.[key];
      fields[key] = typeof value === "string" ? value.slice(0, 300) : fallback;
    }

    const categories = Array.isArray(parsed?.categories)
      ? parsed.categories
          .filter(c =>
            !(String(c?.title || "").trim() === "নির্দেশনা" && String(c?.text || "").trim() === "এখানে সঠিক তথ্য ব্যাবহার করুন।") &&
            !(String(c?.title || "").trim() === "অতিরিক্ত তথ্য" && String(c?.text || "").trim() === "টাকা জমা করুন উইনিং হন।")
          )
          .slice(0, 12)
          .map((c, i) => ({
            id: "custom-" + i,
            title: String(c?.title || "").slice(0, 80),
            text: String(c?.text || "").slice(0, 300)
          }))
      : defaults.categories;

    return { fields, categories };
  } catch {
    return defaults;
  }
};

const parseWithdrawContent = raw => {
  const defaults = {
    fields: {
      pageTitle: "Withdrawal",
      safetyNote: "শুধু উইথড্র Request। বিকাশ/নগদ/রকেট বাটনগুলো কেবল পদ্ধতি ওয়ালেট নম্বর, টাকা উত্তোলন করুন।",
      methodTitle: "পদ্ধতি নির্বাচন করুন",
      methodBkash: "bKash",
      methodNagad: "Nagad",
      methodRocket: "Rocket",
      Badge: "bKash",
      IdsHint: "টাকা দেখাবে।",
      IdsLabel: "শুধু পরিচিতি:",
      noIds: "এই পদ্ধতিতে কোনো পরিচিতি যোগ করা হয়নি।",
      amountLabel: "টাকার পরিমাণ",
      amountPlaceholder: "কত টাকা উইথড্র করতে চান",
      balanceLabel: "বর্তমান ব্যালেন্স:",
      coinSuffix: "Coin",
      submitButton: "Submit Withdrawal",
      historyTitle: "আমার Withdrawal Requests",
      loadingText: "লোড হচ্ছে…",
      emptyHistory: "এখনো কোনো Request নেই",
      recordTitle: "Withdrawal Record",
      emptyRecord: "কোনো Withdrawal Record নেই",
      backButton: "Member Center",
      chooseMethodError: "বিকাশ, নগদ অথবা রকেট নির্বাচন করুন।",
      amountError: "সঠিক ব্যালেন্স পরিমাণ লিখুন।",
      balanceError: "আপনার ব্যালেন্সে পর্যাপ্ত টাকা নেই।",
      successMessage: "উইথড্র রিকুয়েষ্ট জমা দেয়া হয়েছে, সার্ভার গতি ঠিক থাকলে ২-৩ মিনিটের মধ্যেই পাবেন।",
      statusPending: "Pending",
      statusApproved: "Approved",
      statusRejected: "Rejected",
      historyCoinSuffix: "Coin"
    }
  };

  try {
    const parsed = JSON.parse(String(raw || "{}"));
    const fields = { ...defaults.fields };
    if (parsed?.fields && typeof parsed.fields === "object" && !Array.isArray(parsed.fields)) {
      for (const [key, value] of Object.entries(parsed.fields)) {
        if (typeof value === "string" && value.length <= 300) fields[key] = value;
      }
    }
    return { fields };
  } catch {
    return defaults;
  }
};

const parseRefIds = (raw, fallback) => {
  try {
    const values = JSON.parse(String(raw || "[]"));
    if (!Array.isArray(values)) return [fallback];
    const clean = [...new Set(
      values
        .map(x => String(x).trim().toUpperCase())
        .filter(x => /^[A-Z0-9_-]{2,32}$/.test(x))
    )].slice(0, 10);
    return clean.length ? clean : [fallback];
  } catch {
    return [fallback];
  }
};

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json" }
  });

const uid = () => crypto.randomUUID();
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;

const goldmanSymbols = [
  {id:"chest",weight:0.023077},{id:"coin",weight:0.034615},{id:"orange",weight:0.051923},{id:"blue",weight:0.069231},
  {id:"clover",weight:0.080769},{id:"emerald",weight:0.20364},{id:"crown",weight:0.22909},{id:"goldbar",weight:0.26727},
  {id:"wild",weight:0.025962},{id:"scatter",weight:0.014423}
];
const goldmanPaytable = {
  chest:{3:2.5,4:6,5:15},coin:{3:2,4:5,5:12.5},orange:{3:1.5,4:4,5:10},blue:{3:1.25,4:3,5:7.5},
  clover:{3:1,4:2.5,5:6},emerald:{3:.75,4:2,5:5},crown:{3:.5,4:1.5,5:4},goldbar:{3:.4,4:1,5:2.5}
};
const enc = new TextEncoder();

async function sendAdminPush(env, title, body, tag) {
  const result = { sent: 0, failed: 0, gone: 0 };
  if (!env?.VAPID_PUBLIC_KEY || !env?.VAPID_PRIVATE_KEY) return result;
  try {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_push_subscriptions(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,endpoint TEXT NOT NULL UNIQUE,p256dh TEXT NOT NULL,auth TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
    const rows = await env.DB.prepare("SELECT endpoint,p256dh,auth FROM admin_push_subscriptions").all();
    for (const target of (rows.results || [])) {
      try {
        const sent = await WebPush.send({
          subscription: { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
          payload: JSON.stringify({ title, body, url: "/admin.html", tag }),
          vapid: { subject: "mailto:dhmatelecom1@gmail.com", publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY },
          ttl: 86400,
          urgency: "high"
        });
        if (sent.kind === "sent") result.sent++;
        else if (sent.kind === "gone") {
          result.gone++;
          await env.DB.prepare("DELETE FROM admin_push_subscriptions WHERE endpoint=?").bind(target.endpoint).run();
        }
      } catch (error) {
        result.failed++;
        console.error("TK777 admin push failed", error?.status || error?.message || "unknown");
      }
    }
  } catch (error) {
    console.error("TK777 admin push setup failed", error?.message || "unknown");
  }
  return result;
}


async function ensureWithdrawalNumberSchema(env) {
  try { await env.DB.prepare("ALTER TABLE demo_withdrawals ADD COLUMN withdrawal_number TEXT NOT NULL DEFAULT ''").run(); } catch (e) {}
  const missing = await env.DB.prepare("SELECT id FROM demo_withdrawals WHERE withdrawal_number IS NULL OR withdrawal_number='' ORDER BY created_at,id").all();
  for (const row of missing.results || []) {
    let number = '';
    for (let attempt = 0; attempt < 30; attempt++) {
      const value = crypto.getRandomValues(new Uint32Array(1))[0];
      const candidate = String(1000000000 + (value % 9000000000));
      const exists = await env.DB.prepare("SELECT id FROM demo_withdrawals WHERE withdrawal_number=? LIMIT 1").bind(candidate).first();
      if (!exists) { number = candidate; break; }
    }
    if (!number) throw new Error('Unique Withdrawal number তৈরি করা যায়নি');
    await env.DB.prepare("UPDATE demo_withdrawals SET withdrawal_number=? WHERE id=? AND (withdrawal_number IS NULL OR withdrawal_number='')").bind(number, row.id).run();
  }
  await env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS idx_demo_withdrawals_number ON demo_withdrawals(withdrawal_number)").run();
}

async function ensureWithdrawalRequestSchema(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS demo_withdrawals (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,method TEXT NOT NULL,amount INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,reviewed_at TEXT,reviewed_by TEXT)").run();
  try { await env.DB.prepare("ALTER TABLE demo_withdrawals ADD COLUMN coin_reserved INTEGER NOT NULL DEFAULT 0").run(); } catch (e) {}
  try { await env.DB.prepare("ALTER TABLE demo_withdrawals ADD COLUMN wallet_number TEXT NOT NULL DEFAULT ''").run(); } catch (e) {}
  await ensureWithdrawalNumberSchema(env);
}

async function generateWithdrawalNumber(env) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const value = crypto.getRandomValues(new Uint32Array(1))[0];
    const candidate = String(1000000000 + (value % 9000000000));
    const exists = await env.DB.prepare("SELECT id FROM demo_withdrawals WHERE withdrawal_number=? LIMIT 1").bind(candidate).first();
    if (!exists) return candidate;
  }
  throw new Error('Unique Withdrawal number তৈরি করা যায়নি');
}

/* Cache successful schema setup within each Worker isolate to avoid repeating D1 migrations on every API call. */
const tk777SchemaInitPromises = new Map();
async function ensureSchemaOnce(key, initializer, env) {
  if (env?.DB?.dialect === "postgres") return Promise.resolve();
  let pending = tk777SchemaInitPromises.get(key);
  if (!pending) {
    pending = Promise.resolve().then(() => initializer(env)).catch(error => {
      tk777SchemaInitPromises.delete(key);
      throw error;
    });
    tk777SchemaInitPromises.set(key, pending);
  }
  return pending;
}

/* SUPER ACE: initialize its tables once per Worker isolate, not on every spin. */
async function ensureSuperAceSchema(env) {
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS superace_state (user_id TEXT PRIMARY KEY,free_spins INTEGER NOT NULL DEFAULT 0,bet_amount INTEGER NOT NULL DEFAULT 50,bet_multiplier INTEGER NOT NULL DEFAULT 1,free_spin_pending_win INTEGER NOT NULL DEFAULT 0,free_spin_refund INTEGER NOT NULL DEFAULT 0)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS superace_requests (user_id TEXT NOT NULL,request_id TEXT NOT NULL,status TEXT NOT NULL,response_json TEXT,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(user_id,request_id))"),
    env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS superace_one_processing_per_user ON superace_requests(user_id) WHERE status='processing'")
  ]);
  if(env.DB.dialect==="postgres"){
    await env.DB.prepare("ALTER TABLE superace_state ADD COLUMN IF NOT EXISTS free_spin_pending_win INTEGER NOT NULL DEFAULT 0").run();
    await env.DB.prepare("ALTER TABLE superace_state ADD COLUMN IF NOT EXISTS free_spin_refund INTEGER NOT NULL DEFAULT 0").run();
  }else{
    await env.DB.prepare("ALTER TABLE superace_state ADD COLUMN free_spin_pending_win INTEGER NOT NULL DEFAULT 0").run().catch(()=>{});
    await env.DB.prepare("ALTER TABLE superace_state ADD COLUMN free_spin_refund INTEGER NOT NULL DEFAULT 0").run().catch(()=>{});
  }
}

/* GOLD MAN: independent 5x3 slot state and idempotent spin requests. */
async function ensureGoldManSchema(env) {
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS goldman_state (user_id TEXT PRIMARY KEY,free_spins INTEGER NOT NULL DEFAULT 0,bet_amount INTEGER NOT NULL DEFAULT 10)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS goldman_requests (user_id TEXT NOT NULL,request_id TEXT NOT NULL,status TEXT NOT NULL,response_json TEXT,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(user_id,request_id))"),
    env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS goldman_one_processing_per_user ON goldman_requests(user_id) WHERE status='processing'")
  ]);
}

/* ACE JOKER: independent 6x5 cascade slot state and idempotent requests. */
async function ensureAceJokerSchema(env) {
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS acejoker_state (user_id TEXT PRIMARY KEY,free_spins INTEGER NOT NULL DEFAULT 0,bet_amount INTEGER NOT NULL DEFAULT 1)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS acejoker_requests (user_id TEXT NOT NULL,request_id TEXT NOT NULL,status TEXT NOT NULL,response_json TEXT,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(user_id,request_id))"),
    env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS acejoker_one_processing_per_user ON acejoker_requests(user_id) WHERE status='processing'")
  ]);
}

/* COMPATIBILITY LAYER: preserve the legacy integer user IDs and old records. */
async function ensureLegacyCompatibleSchema(env) {
  const info = await env.DB.prepare("PRAGMA table_info(users)").all();
  const columns = new Set((info.results || []).map(row => row.name));
  const additions = [
    ["email", "TEXT"],
    ["password", "TEXT NOT NULL DEFAULT ''"],
    ["password_hash", "TEXT"],
    ["password_salt", "TEXT"],
    ["role", "TEXT NOT NULL DEFAULT 'user'"]
  ];
  for (const [name, definition] of additions) {
    if (!columns.has(name)) {
      await env.DB.prepare("ALTER TABLE users ADD COLUMN " + name + " " + definition).run();
    }
  }
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS tk777_migrations (key TEXT PRIMARY KEY,applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
  const emailBackfill = await env.DB.prepare("SELECT key FROM tk777_migrations WHERE key='legacy_user_email_backfill_v1'").first();
  if (!emailBackfill) {
    await env.DB.prepare("UPDATE users SET email=username WHERE email IS NULL OR email=''").run();
    await env.DB.prepare("INSERT OR IGNORE INTO tk777_migrations(key) VALUES('legacy_user_email_backfill_v1')").run();
  }
  await env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email)").run();

  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY,value TEXT NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS categories (id TEXT PRIMARY KEY,name TEXT NOT NULL,image_url TEXT NOT NULL DEFAULT '',sort_order INTEGER NOT NULL DEFAULT 0,active INTEGER NOT NULL DEFAULT 1)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY,name TEXT NOT NULL,category_id TEXT,image_url TEXT NOT NULL DEFAULT '',game_type TEXT NOT NULL DEFAULT 'aviator',html_content TEXT NOT NULL DEFAULT '',active INTEGER NOT NULL DEFAULT 1,sort_order INTEGER NOT NULL DEFAULT 0,FOREIGN KEY(category_id) REFERENCES categories(id) ON DELETE SET NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS game_rounds (id TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),game_id TEXT NOT NULL,game_type TEXT NOT NULL,bet_amount INTEGER NOT NULL,multiplier REAL NOT NULL,payout INTEGER NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_rounds_user_created ON game_rounds(user_id,created_at)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS crash_sessions (id TEXT PRIMARY KEY,game_id TEXT NOT NULL,crash_multiplier REAL NOT NULL,start_ms INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'active',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_crash_sessions_game_status ON crash_sessions(game_id,status)"),
    // Keep crash-state history queries index-backed instead of scanning every past round.
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_crash_sessions_game_created ON crash_sessions(game_id,created_at DESC)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_crash_sessions_game_status_created ON crash_sessions(game_id,status,created_at DESC)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS tk777_migrations (key TEXT PRIMARY KEY,applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS crash_rounds (id TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),game_id TEXT NOT NULL,session_id TEXT NOT NULL,bet_amount INTEGER NOT NULL,crash_multiplier REAL NOT NULL,start_ms INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'active',cashout_multiplier REAL NOT NULL DEFAULT 0,payout INTEGER NOT NULL DEFAULT 0,settled INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_crash_user_status ON crash_rounds(user_id,status)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_crash_rounds_session_created ON crash_rounds(session_id,created_at DESC)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_crash_rounds_game_status_created ON crash_rounds(game_id,status,created_at DESC)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS tk_transactions (id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),type TEXT NOT NULL,amount REAL NOT NULL,balance_after REAL NOT NULL DEFAULT 0,note TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'completed',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_tk_transactions_user_created ON tk_transactions(user_id,created_at)")
  ]);

  await env.DB.prepare("INSERT OR IGNORE INTO categories(id,name,image_url,sort_order) VALUES('hot','Hot Games','',1),('favorites','Favorites','',2),('slots','Slots','',3),('live','Live','',4),('sports','Sports','',5),('esports','E-sports','',6),('poker','Poker','',7),('fish','Fish','',8),('lottery','Lottery','',9),('mission','Mission','',10),('vip','VIP','',11),('promotion','Promotion','',12)").run();
  await env.DB.prepare("INSERT OR IGNORE INTO games(id,name,category_id,image_url,game_type,sort_order) VALUES('aviator','Aviator','hot','','aviator',1),('super-ace','Super Ace','slots','','superace',2)").run();
  await env.DB.prepare("INSERT INTO games(id,name,category_id,image_url,game_type,active,sort_order) VALUES('gold-man','Gold Man','slots','/Gold%20Man/348be5d2-6732-4fc4-b29a-aadbc9667576.jpeg','goldman',1,3) ON CONFLICT(id) DO NOTHING").run();
  await env.DB.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('site_name','TK777'),('maintenance','false')").run();

  // Import legacy transactions once per database, not once per Worker isolate.
  // Re-scanning the entire legacy table on every cold isolate can exhaust D1 Rows Read.
  const legacyImport = await env.DB.prepare("SELECT key FROM tk777_migrations WHERE key='legacy_transactions_import_v1'").first();
  if (!legacyImport) {
    const txInfo = await env.DB.prepare("PRAGMA table_info(transactions)").all();
    const txColumns = new Set((txInfo.results || []).map(row => row.name));
    if (txColumns.has("status")) {
      await env.DB.prepare("INSERT OR IGNORE INTO tk_transactions(id,user_id,type,amount,balance_after,note,status,created_at) SELECT CAST(t.id AS TEXT),t.user_id,t.type,t.amount,COALESCE(u.balance,0),'Imported legacy transaction',COALESCE(t.status,'completed'),t.created_at FROM transactions t LEFT JOIN users u ON u.id=t.user_id").run();
    } else if (txColumns.has("balance_after") && txColumns.has("note")) {
      await env.DB.prepare("INSERT OR IGNORE INTO tk_transactions(id,user_id,type,amount,balance_after,note,status,created_at) SELECT CAST(t.id AS TEXT),t.user_id,t.type,t.amount,t.balance_after,t.note,'completed',t.created_at FROM transactions t").run();
    }
    await env.DB.prepare("INSERT OR IGNORE INTO tk777_migrations(key) VALUES('legacy_transactions_import_v1')").run();
  }
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_crash_rounds_user_created ON crash_rounds(user_id,created_at)").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_tk_transactions_user_type_status_created ON tk_transactions(user_id,type,status,created_at)").run();
  const crashInfo = await env.DB.prepare("PRAGMA table_info(crash_rounds)").all();
  const crashColumns = new Set((crashInfo.results || []).map(row => row.name));
  if (!crashColumns.has("session_id")) await env.DB.prepare("ALTER TABLE crash_rounds ADD COLUMN session_id TEXT NOT NULL DEFAULT ''").run();
  if (!crashColumns.has("start_ms")) await env.DB.prepare("ALTER TABLE crash_rounds ADD COLUMN start_ms INTEGER NOT NULL DEFAULT 0").run();
}



/* INTERNAL MESSAGES */
async function ensureInternalMessageSchema(env){await env.DB.prepare("CREATE TABLE IF NOT EXISTS internal_messages (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,title TEXT NOT NULL,body TEXT NOT NULL,type TEXT NOT NULL DEFAULT 'info',source_key TEXT UNIQUE,read_at TEXT,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();}
async function createInternalMessage(env,userId,title,body,type="info",sourceKey=null){await ensureSchemaOnce('internal_messages', ensureInternalMessageSchema, env);await env.DB.prepare("INSERT OR IGNORE INTO internal_messages(id,user_id,title,body,type,source_key) VALUES(?,?,?,?,?,?)").bind(uid(),userId,String(title||"বার্তা").slice(0,100),String(body||"").slice(0,500),String(type||"info").slice(0,30),sourceKey).run();}

/* REBATE: 1 paisa per 1 taka wagered; display amounts as demo taka */
async function ensureRebateSchema(env){
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS rebate_accounts (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,pending_paisa INTEGER NOT NULL DEFAULT 0)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS rebate_claims (id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,amount_paisa INTEGER NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE TRIGGER IF NOT EXISTS rebate_on_game_round AFTER INSERT ON game_rounds WHEN NEW.bet_amount>0 BEGIN INSERT OR IGNORE INTO rebate_accounts(user_id,pending_paisa) VALUES(NEW.user_id,0); UPDATE rebate_accounts SET pending_paisa=pending_paisa+CAST(ROUND(NEW.bet_amount) AS INTEGER) WHERE user_id=NEW.user_id; END"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS deposit_turnovers (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,required_total REAL NOT NULL DEFAULT 0,completed_total REAL NOT NULL DEFAULT 0,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS signup_bonus_turnovers (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,bonus_amount REAL NOT NULL DEFAULT 109,required_turnover REAL NOT NULL DEFAULT 327,completed_turnover REAL NOT NULL DEFAULT 0,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("DROP TRIGGER IF EXISTS signup_bonus_turnover_on_game_round"),
    env.DB.prepare("CREATE TRIGGER signup_bonus_turnover_on_game_round AFTER INSERT ON game_rounds WHEN NEW.bet_amount>0 BEGIN UPDATE signup_bonus_turnovers SET completed_turnover=MIN(required_turnover,completed_turnover+MAX(0,NEW.bet_amount)),updated_at=CURRENT_TIMESTAMP WHERE user_id=NEW.user_id; END"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS deposit_turnover_events (id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,amount REAL NOT NULL,eligible_at TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',credited_at TEXT)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_turnover_events_due ON deposit_turnover_events(user_id,status,eligible_at)"),
    env.DB.prepare("DROP TRIGGER IF EXISTS deposit_turnover_on_game_round"),
    env.DB.prepare("CREATE TRIGGER deposit_turnover_on_game_round AFTER INSERT ON game_rounds WHEN NEW.bet_amount>0 BEGIN INSERT OR IGNORE INTO deposit_turnovers(user_id,required_total,completed_total) VALUES(NEW.user_id,0,0); INSERT INTO deposit_turnover_events(id,user_id,amount,eligible_at) VALUES(lower(hex(randomblob(16))),NEW.user_id,NEW.bet_amount,datetime('now','+1 minute')); END")
  ]);
  // Backfill legacy rebate balances only once per database. The previous unguarded
  // aggregate scanned the complete game_rounds table whenever a new Worker isolate
  // initialized this schema, multiplying D1 Rows Read under normal traffic.
  const rebateBackfill = await env.DB.prepare("SELECT key FROM tk777_migrations WHERE key='rebate_accounts_backfill_v1'").first();
  if (!rebateBackfill) {
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO rebate_accounts(user_id,pending_paisa) SELECT user_id,CAST(ROUND(COALESCE(SUM(bet_amount),0)) AS INTEGER) FROM game_rounds GROUP BY user_id"),
      env.DB.prepare("INSERT OR IGNORE INTO tk777_migrations(key) VALUES('rebate_accounts_backfill_v1')")
    ]);
  }
}
async function applyMaturedDepositTurnover(env,userId){
  // Supabase/PostgreSQL: credit all matured events atomically in one statement.
  // This avoids one SELECT plus one transaction per event on every turnover check.
  if(env?.DB?.dialect==="postgres"){
    await env.DB.prepare(`
      WITH credited AS (
        UPDATE deposit_turnover_events
        SET status='credited',credited_at=CURRENT_TIMESTAMP
        WHERE user_id=? AND status='pending' AND eligible_at<=CURRENT_TIMESTAMP
        RETURNING amount
      ), totals AS (
        SELECT COALESCE(SUM(amount),0) AS amount FROM credited
      )
      UPDATE deposit_turnovers
      SET completed_total=LEAST(required_total,completed_total+totals.amount),
          updated_at=CURRENT_TIMESTAMP
      FROM totals
      WHERE user_id=? AND totals.amount>0
    `).bind(userId,userId).run();
    return;
  }

  // Keep the original D1-compatible path unchanged.
  const due=await env.DB.prepare("SELECT id FROM deposit_turnover_events WHERE user_id=? AND status='pending' AND eligible_at<=CURRENT_TIMESTAMP ORDER BY eligible_at LIMIT 100").bind(userId).all();
  for(const event of (due.results||[])){
    await env.DB.batch([
      env.DB.prepare("UPDATE deposit_turnover_events SET status='credited',credited_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending' AND eligible_at<=CURRENT_TIMESTAMP").bind(event.id),
      env.DB.prepare("UPDATE deposit_turnovers SET completed_total=MIN(required_total,completed_total+(SELECT amount FROM deposit_turnover_events WHERE id=?)),updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND changes()=1").bind(event.id,userId)
    ]);
  }
}

/* REFERRAL COINS */
async function ensureReferralSchema(env) {
  await ensureSchemaOnce('internal_messages', ensureInternalMessageSchema, env);
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS referral_codes (code TEXT PRIMARY KEY,user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS referrals (referred_user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,referrer_user_id TEXT NOT NULL REFERENCES users(id),reward_paid INTEGER NOT NULL DEFAULT 0,turnover INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS referral_milestone_claims (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,milestone INTEGER NOT NULL,amount INTEGER NOT NULL,claimed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(user_id,milestone))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS demo_deposits (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,method TEXT NOT NULL,amount INTEGER NOT NULL,demo_reference TEXT NOT NULL,deposit_serial TEXT NOT NULL DEFAULT '',payment_channel TEXT NOT NULL DEFAULT '',wallet_number TEXT NOT NULL DEFAULT '',bonus_offer_id TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,received_amount REAL NOT NULL DEFAULT 0,handling_fee REAL NOT NULL DEFAULT 0,bonus_amount REAL NOT NULL DEFAULT 0,received_time TEXT,promotions TEXT NOT NULL DEFAULT '',remarks TEXT NOT NULL DEFAULT '')"),
    env.DB.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('referral_threshold','200'),('referral_turnover_threshold','3000'),('referral_bonus','108')")
  ]);
  try { await env.DB.prepare("ALTER TABLE referrals ADD COLUMN turnover INTEGER NOT NULL DEFAULT 0").run(); } catch (e) {}
  for (const col of ["received_amount REAL NOT NULL DEFAULT 0","wallet_number TEXT NOT NULL DEFAULT ''","bonus_offer_id TEXT NOT NULL DEFAULT ''"]) { try { await env.DB.prepare("ALTER TABLE demo_deposits ADD COLUMN "+col).run(); } catch (e) {} }

  // PostgreSQL mode uses native database triggers installed by the Supabase migration.
  if (env.DB.dialect === "postgres") return;

  await env.DB.prepare("DROP TRIGGER IF EXISTS referral_reward_on_balance").run();
  await env.DB.prepare("DROP TRIGGER IF EXISTS referral_reward_on_turnover").run();
  await env.DB.prepare("DROP TRIGGER IF EXISTS referral_reward_on_link").run();
  await env.DB.prepare("DROP TRIGGER IF EXISTS referral_reward_on_deposit").run();

  const awardSql = (userExpr) => `
    UPDATE referrals SET reward_paid=1
    WHERE referred_user_id=${userExpr} AND reward_paid=0
      AND turnover >= CAST((SELECT value FROM settings WHERE key='referral_turnover_threshold') AS INTEGER)
      AND COALESCE((SELECT SUM(received_amount) FROM demo_deposits
        WHERE user_id=${userExpr} AND status='accepted'),0)
        >= CAST((SELECT value FROM settings WHERE key='referral_threshold') AS INTEGER);
    UPDATE users SET balance=balance + CAST((SELECT value FROM settings WHERE key='referral_bonus') AS INTEGER)
    WHERE id=(SELECT referrer_user_id FROM referrals WHERE referred_user_id=${userExpr} AND reward_paid=1)
      AND changes()=1;
    INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note)
    SELECT lower(hex(randomblob(16))),u.id,'referral_bonus',
      CAST((SELECT value FROM settings WHERE key='referral_bonus') AS INTEGER),
      u.balance,'Referral reward: referred player deposited 200 and completed 3000 turnover'
    FROM users u WHERE u.id=(SELECT referrer_user_id FROM referrals WHERE referred_user_id=${userExpr} AND reward_paid=1)
      AND NOT EXISTS (SELECT 1 FROM tk_transactions WHERE user_id=u.id AND type='referral_bonus'
        AND note='Referral reward: referred player deposited 200 and completed 3000 turnover'
        AND created_at >= (SELECT created_at FROM referrals WHERE referred_user_id=${userExpr}));
    INSERT OR IGNORE INTO internal_messages(id,user_id,title,body,type,source_key)
    SELECT lower(hex(randomblob(16))),${userExpr},'রেফারেল সম্পন্ন','আপনার রেফারেল কার্যক্রম সফলভাবে সম্পন্ন হয়েছে।','referral','referred-'||${userExpr}
    WHERE EXISTS (SELECT 1 FROM referrals WHERE referred_user_id=${userExpr} AND reward_paid=1);
  `;

  await env.DB.prepare(`
    CREATE TRIGGER referral_reward_on_deposit
    AFTER UPDATE OF status ON demo_deposits
    WHEN NEW.status='accepted' AND OLD.status<>'accepted'
      AND EXISTS (SELECT 1 FROM referrals WHERE referred_user_id=NEW.user_id AND reward_paid=0)
    BEGIN
      ${awardSql('NEW.user_id')}
    END
  `).run();

  await env.DB.prepare(`
    CREATE TRIGGER referral_reward_on_turnover
    AFTER INSERT ON game_rounds
    WHEN EXISTS (SELECT 1 FROM referrals WHERE referred_user_id=NEW.user_id AND reward_paid=0)
    BEGIN
      UPDATE referrals SET turnover=turnover+MAX(0,NEW.bet_amount)
      WHERE referred_user_id=NEW.user_id AND reward_paid=0;
      ${awardSql('NEW.user_id')}
    END
  `).run();

  await env.DB.prepare(`
    CREATE TRIGGER referral_reward_on_link
    AFTER INSERT ON referrals
    WHEN EXISTS (SELECT 1 FROM demo_deposits d WHERE d.user_id=NEW.referred_user_id AND d.status='accepted'
      GROUP BY d.user_id HAVING SUM(d.received_amount)>=CAST((SELECT value FROM settings WHERE key='referral_threshold') AS INTEGER))
      AND NEW.turnover>=CAST((SELECT value FROM settings WHERE key='referral_turnover_threshold') AS INTEGER)
    BEGIN
      ${awardSql('NEW.referred_user_id')}
    END
  `).run();
}
async function makeReferralCode(env,userId) {
  const existing=await env.DB.prepare("SELECT code FROM referral_codes WHERE user_id=?").bind(userId).first();
  if(existing)return existing.code;
  for(let i=0;i<5;i++){
    const code="TK"+uid().replace(/-/g,"").slice(0,8).toUpperCase();
    try{await env.DB.prepare("INSERT INTO referral_codes(code,user_id) VALUES(?,?)").bind(code,userId).run();return code;}catch(e){}
  }
  throw new Error("Referral code তৈরি করা যায়নি");
}


const b64 = b =>
  btoa(String.fromCharCode(...new Uint8Array(b)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

async function hash(s) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return [...new Uint8Array(d)]
    .map(x => x.toString(16).padStart(2, "0"))
    .join("");
}

async function passHash(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: enc.encode(salt),
      iterations: 100000,
      hash: "SHA-256"
    },
    key,
    256
  );

  return [...new Uint8Array(bits)]
    .map(x => x.toString(16).padStart(2, "0"))
    .join("");
}

async function currentUser(req, env) {
  const token = (req.headers.get("Authorization") || "")
    .replace(/^Bearer /, "");

  if (!token) return null;

  return await env.DB.prepare(`
    SELECT u.id,u.username,u.email,u.role,u.balance
    FROM sessions s
    JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>?
  `).bind(await hash(token), Date.now()).first() || null;
}

async function requireAdmin(req, env) {
  const u = await currentUser(req, env);
  return u && u.role === "admin" ? u : null;
}

/* ---------------- CRASH ENGINE ---------------- */

async function finishCrashSession(env, session) {
  if (!session || session.status !== "active") return;

  const current = Math.exp(
    Math.max(0, Date.now() - Number(session.start_ms)) / 12000
  );

  if (current < Number(session.crash_multiplier)) return;

  // Ensure the rebate trigger exists before recording a settled Aviator round.
  await ensureSchemaOnce('rebate', ensureRebateSchema, env);
  await env.DB.batch([
    // Serialize Aviator settlement and cash-out for this round in PostgreSQL.
    ...(env.DB.dialect === "postgres"
      ? [env.DB.prepare("SELECT pg_advisory_xact_lock(777, hashtext(?))").bind("tk777-crash:" + session.id)]
      : []),
    env.DB.prepare(`
      INSERT OR IGNORE INTO game_rounds
      (id,user_id,game_id,game_type,bet_amount,multiplier,payout)
      SELECT id,user_id,game_id,'aviator',bet_amount,crash_multiplier,0
      FROM crash_rounds
      WHERE session_id=? AND status='active'
    `).bind(session.id),

    env.DB.prepare(`
      UPDATE crash_rounds
      SET status='crashed',settled=1
      WHERE session_id=? AND status='active'
    `).bind(session.id),

    env.DB.prepare(`
      UPDATE crash_sessions
      SET status='crashed'
      WHERE id=? AND status='active'
    `).bind(session.id)
  ]);
}

// 1% house edge crash distribution; every multiplier from 1.00x up to 10000x remains possible.
function generateCrashMultiplier() {
  const raw = 0.99 / (1 - rand());
  return Number(Math.min(10000, Math.max(1, raw)).toFixed(2));
}

async function getCrashSession(env, gameId) {
  let s = await env.DB.prepare(`
    SELECT *
    FROM crash_sessions
    WHERE game_id=? AND status='active'
    LIMIT 1
  `).bind(gameId).first();

  if (s) {
    const current = Math.exp(
      Math.max(0, Date.now() - Number(s.start_ms)) / 12000
    );

    // Do not issue another D1 read while the round is still running.
    if (current >= Number(s.crash_multiplier)) {
      await finishCrashSession(env, s);
      s = await env.DB.prepare(`
        SELECT * FROM crash_sessions WHERE id=?
      `).bind(s.id).first();
    }

    if (s && s.status === "active") return s;
  }

  const last = await env.DB.prepare(`
    SELECT *
    FROM crash_sessions
    WHERE game_id=?
    ORDER BY created_at DESC
    LIMIT 1
  `).bind(gameId).first();

  if (last && last.status === "crashed") {
    const crashAt =
      Number(last.start_ms) +
      Math.log(Number(last.crash_multiplier)) * 12000;

    if (Date.now() < crashAt + 2500) return last;
  }

  const previewRow = await env.DB.prepare(`
    SELECT value FROM settings WHERE key='aviator_next_crash_multiplier'
  `).first();
  const previewValue = Number(previewRow?.value);
  const generatedMultiplier =
    Number.isFinite(previewValue) && previewValue >= 1.01 && previewValue <= 10000
      ? Number(previewValue.toFixed(2))
      : generateCrashMultiplier();

  const fresh = {
    id: uid(),
    game_id: gameId,
    crash_multiplier: generatedMultiplier,
    start_ms: Date.now() + 5000
  };

  try {
    const inserted = await env.DB.prepare(`
      INSERT INTO crash_sessions
      (id,game_id,crash_multiplier,start_ms,status)
      SELECT ?,?,?,?,'active'
      WHERE NOT EXISTS (
        SELECT 1 FROM crash_sessions WHERE game_id=? AND status='active'
      )
    `).bind(
      fresh.id,
      fresh.game_id,
      fresh.crash_multiplier,
      fresh.start_ms,
      gameId
    ).run();

    if (inserted.meta.changes) {
      const nextPreview = generateCrashMultiplier();
      await env.DB.prepare(`
        INSERT INTO settings(key,value)
        VALUES('aviator_next_crash_multiplier',?)
        ON CONFLICT(key) DO UPDATE SET value=excluded.value
      `).bind(String(nextPreview)).run();
    }
  } catch (e) {
    // অন্য অনুরোধ ইতিমধ্যে নতুন রাউন্ড তৈরি করে থাকতে পারে।
  }

  s = await env.DB.prepare(`
    SELECT *
    FROM crash_sessions
    WHERE game_id=? AND status='active'
    LIMIT 1
  `).bind(gameId).first();

  return s || await env.DB.prepare(`
    SELECT *
    FROM crash_sessions
    WHERE game_id=?
    ORDER BY created_at DESC
    LIMIT 1
  `).bind(gameId).first();
}

// Per-isolate short cache: multiplier state stays authoritative, while the
// previous-round history is reused between polls and refreshed on round change.
const crashHistoryCache = new Map();

async function crashState(env, gameId) {
  const s = await getCrashSession(env, gameId);
  if (!s) throw new Error("Crash session তৈরি করা যায়নি");

  const cacheKey = String(gameId);
  let cachedHistory = crashHistoryCache.get(cacheKey);
  if (!cachedHistory || cachedHistory.sessionId !== s.id || Date.now() >= cachedHistory.expiresAt) {
    const history = await env.DB.prepare(`
      SELECT crash_multiplier,created_at
      FROM crash_sessions
      WHERE game_id=? AND status='crashed'
      ORDER BY created_at DESC
      LIMIT 25
    `).bind(gameId).all();
    cachedHistory = {
      sessionId: s.id,
      expiresAt: Date.now() + 1500,
      results: history.results || []
    };
    crashHistoryCache.set(cacheKey, cachedHistory);
  }

  const now = Date.now();
  const startMs = Number(s.start_ms);
  const elapsed = Math.max(0, now - startMs);

  let phase = s.status;
  let multiplier = Number(s.crash_multiplier);
  let countdownMs = 0;

  if (s.status === "active") {
    if (now < startMs) {
      phase = "countdown";
      multiplier = 1;
      countdownMs = startMs - now;
    } else {
      phase = "active";
      multiplier = Number(Math.exp(elapsed / 12000).toFixed(2));
    }
  }

  return {
    sessionId: s.id,
    status: phase,
    multiplier,
    crashMultiplier: Number(s.crash_multiplier),
    countdownMs,
    startMs,
    serverNow: Date.now(),
    previous: cachedHistory.results
  };
}

/* ---------------- MAIN ROUTES ---------------- */


async function ensureMissionSchema(env){
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS mission_claims (id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,mission_key TEXT NOT NULL,period_key TEXT NOT NULL,amount REAL NOT NULL DEFAULT 0,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,mission_key,period_key))").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_mission_claims_user_created ON mission_claims(user_id,created_at DESC)").run();
  for(const [c,d] of [["display_name","TEXT NOT NULL DEFAULT ''"],["whatsapp_number","TEXT NOT NULL DEFAULT ''"],["facebook_url","TEXT NOT NULL DEFAULT ''"],["gmail","TEXT NOT NULL DEFAULT ''"]]) await env.DB.prepare("ALTER TABLE users ADD COLUMN "+c+" "+d).run().catch(()=>{});
}


async function ensureSmsReceiverSchema(env) {
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS sms_receiver_devices (device_id TEXT PRIMARY KEY,token_hash TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,approved_at TEXT,last_seen_at TEXT,revoked_at TEXT)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_sms_receiver_devices_status ON sms_receiver_devices(status,created_at)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS sms_receiver_events (id TEXT PRIMARY KEY,device_id TEXT NOT NULL,provider TEXT NOT NULL,amount REAL NOT NULL,trx_id TEXT NOT NULL,sender TEXT NOT NULL DEFAULT '',received_at TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending_review',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(provider,trx_id))"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_sms_receiver_events_created ON sms_receiver_events(created_at DESC)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_sms_receiver_events_device ON sms_receiver_events(device_id,created_at DESC)")
  ]);
}

async function verifySmsReceiverDevice(req, env, deviceId) {
  const token = String(req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token || token.length < 40 || token.length > 160) return null;
  const row = await env.DB.prepare("SELECT device_id,token_hash,status FROM sms_receiver_devices WHERE device_id=? LIMIT 1").bind(deviceId).first();
  if (!row || row.token_hash !== await hash(token)) return null;
  return row;
}

async function route(req, env) {
  const url = new URL(req.url);
  const p = url.pathname;
  const method = req.method;

  if (method === "OPTIONS") {
    return new Response(null, { headers: cors });
  }

  if (p === "/.well-known/assetlinks.json" && method === "GET") {
    const asset = await env.ASSETS.fetch(new Request(new URL("/assetlinks.json", url)));
    const headers = new Headers(asset.headers);
    headers.set("Content-Type", "application/json; charset=utf-8");
    headers.set("Cache-Control", "public, max-age=3600");
    return new Response(asset.body, { status: asset.status, statusText: asset.statusText, headers });
  }

  if (p.startsWith("/api/") && p !== "/api/health") await ensureSchemaOnce('legacy', ensureLegacyCompatibleSchema, env);

  if (p === "/api/health") {
    await env.DB.prepare("SELECT 1 AS ok").first();
    return json({ ok: true, site: "TK777", database: "connected", database_mode: env?.DATABASE_MODE === "supabase" ? "supabase" : "d1" });
  }


  /* TK777 SMS RECEIVER: device enrollment, approval and transaction signals. */
  if (p.startsWith("/api/sms-receiver/") || p.startsWith("/api/admin/sms-receiver/")) {
    await ensureSchemaOnce("sms_receiver", ensureSmsReceiverSchema, env);
  }

  if (p === "/api/sms-receiver/register" && method === "POST") {
    let body;
    try { body = await req.json(); } catch { return json({error:"সঠিক তথ্য পাঠান"},400); }
    const deviceId = String(body.deviceId || "").trim().toLowerCase();
    const deviceToken = String(body.deviceToken || "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(deviceId) ||
        !/^[A-Za-z0-9_-]{40,160}$/.test(deviceToken)) {
      return json({error:"Device ID বা Device Token সঠিক নয়"},400);
    }
    const tokenHash = await hash(deviceToken);
    const existing = await env.DB.prepare("SELECT token_hash,status FROM sms_receiver_devices WHERE device_id=? LIMIT 1").bind(deviceId).first();
    if (existing && existing.token_hash !== tokenHash) return json({error:"এই Device ID অন্য পরিচয় দিয়ে নিবন্ধিত"},409);
    if (!existing) {
      await env.DB.prepare("INSERT INTO sms_receiver_devices(device_id,token_hash,status) VALUES(?,?,'pending')").bind(deviceId,tokenHash).run();
    }
    const row = await env.DB.prepare("SELECT status,created_at,approved_at FROM sms_receiver_devices WHERE device_id=?").bind(deviceId).first();
    return json({ok:true,deviceId,status:row?.status || "pending",message:row?.status === "approved" ? "ডিভাইস অনুমোদিত" : "অ্যাডমিন অনুমোদনের অপেক্ষায়"});
  }

  if (p === "/api/sms-receiver/status" && method === "GET") {
    const deviceId = String(url.searchParams.get("deviceId") || "").trim().toLowerCase();
    if (!/^[0-9a-f-]{36}$/.test(deviceId)) return json({error:"Device ID সঠিক নয়"},400);
    const device = await verifySmsReceiverDevice(req,env,deviceId);
    if (!device) return json({error:"Device authentication failed"},401);
    const smsNowExpr = env.DB.dialect === "postgres" ? "NOW()" : "CURRENT_TIMESTAMP";
    await env.DB.prepare(`UPDATE sms_receiver_devices SET last_seen_at=${smsNowExpr} WHERE device_id=?`).bind(deviceId).run();
    return json({ok:true,deviceId,status:device.status,canUpload:device.status === "approved"});
  }

  if (p === "/api/sms-receiver/events" && method === "POST") {
    let body;
    try { body = await req.json(); } catch { return json({error:"সঠিক SMS তথ্য পাঠান"},400); }
    const deviceId = String(body.deviceId || "").trim().toLowerCase();
    const device = await verifySmsReceiverDevice(req,env,deviceId);
    if (!device) return json({error:"Device authentication failed"},401);
    if (device.status !== "approved") return json({error:"ডিভাইস এখনো অ্যাডমিন অনুমোদন পায়নি"},403);
    const provider = String(body.provider || "");
    const amount = Number(body.amount);
    const trxId = String(body.trxId || "").trim().toUpperCase();
    const sender = String(body.sender || "").slice(0,100);
    const receivedAt = String(body.receivedAt || "");
    if (!["bKash","Nagad"].includes(provider) || !Number.isFinite(amount) || amount <= 0 || amount > 10000000 ||
        !/^[A-Z0-9]{6,32}$/.test(trxId) || !/^\d{10,16}$/.test(receivedAt)) {
      return json({error:"SMS তথ্য যাচাই করা যায়নি"},400);
    }
    const inserted = await env.DB.prepare("INSERT INTO sms_receiver_events(id,device_id,provider,amount,trx_id,sender,received_at,status) VALUES(?,?,?,?,?,?,?,'pending_review') ON CONFLICT(provider,trx_id) DO NOTHING")
      .bind(uid(),deviceId,provider,amount,trxId,sender,new Date(Number(receivedAt)).toISOString()).run();
    const duplicate = Number(inserted?.meta?.changes || 0) === 0;
    return json({ok:true,duplicate,status:duplicate ? "duplicate" : "pending_review"});
  }

  if (p === "/api/admin/sms-receiver/devices" && method === "GET") {
    if (!await requireAdmin(req,env)) return json({error:"Admin access প্রয়োজন"},403);
    const rows = await env.DB.prepare("SELECT device_id,status,created_at,approved_at,last_seen_at,revoked_at FROM sms_receiver_devices ORDER BY created_at DESC LIMIT 200").all();
    return json({devices:rows.results || []});
  }

  if (p === "/api/admin/sms-receiver/devices" && method === "POST") {
    if (!await requireAdmin(req,env)) return json({error:"Admin access প্রয়োজন"},403);
    let body;
    try { body = await req.json(); } catch { return json({error:"সঠিক তথ্য দিন"},400); }
    const deviceId = String(body.deviceId || "").trim().toLowerCase();
    const action = String(body.action || "").toLowerCase();
    if (!/^[0-9a-f-]{36}$/.test(deviceId) || !["approve","revoke"].includes(action)) return json({error:"Device ID বা action সঠিক নয়"},400);
    const existing = await env.DB.prepare("SELECT device_id FROM sms_receiver_devices WHERE device_id=?").bind(deviceId).first();
    if (!existing) return json({error:"ডিভাইস পাওয়া যায়নি"},404);
    const smsNowExpr = env.DB.dialect === "postgres" ? "NOW()" : "CURRENT_TIMESTAMP";
    if (action === "approve") {
      await env.DB.prepare(`UPDATE sms_receiver_devices SET status='approved',approved_at=${smsNowExpr},revoked_at=NULL WHERE device_id=?`).bind(deviceId).run();
    } else {
      await env.DB.prepare(`UPDATE sms_receiver_devices SET status='revoked',revoked_at=${smsNowExpr} WHERE device_id=?`).bind(deviceId).run();
    }
    return json({ok:true,deviceId,status:action === "approve" ? "approved" : "revoked"});
  }

  if (p === "/api/admin/sms-receiver/events" && method === "GET") {
    if (!await requireAdmin(req,env)) return json({error:"Admin access প্রয়োজন"},403);
    const rows = await env.DB.prepare("SELECT id,device_id,provider,amount,trx_id,sender,received_at,status,created_at FROM sms_receiver_events ORDER BY created_at DESC LIMIT 200").all();
    return json({events:rows.results || []});
  }

  /* REGISTER: new accounts use mobile number + password; existing email accounts remain unchanged */

  if (p === "/api/register" && method === "POST") {
    const body = await req.json();
    let phone = String(body.phone || "").trim();
    const password = String(body.password || "");
    const confirmPassword = String(body.confirmPassword || "");
    phone = phone.replace(/[\s()-]/g, "");
    if (phone.startsWith("+880")) phone = "0" + phone.slice(4);
    else if (phone.startsWith("880")) phone = "0" + phone.slice(3);
    if (!/^01[3-9]\d{8}$/.test(phone)) return json({ error: "সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন" }, 400);
    if (password.length < 6 || password.length > 128) return json({ error: "পাসওয়ার্ড কমপক্ষে ৬ অক্ষর হতে হবে" }, 400);
    if (password !== confirmPassword) return json({ error: "পাসওয়ার্ড ও কনফার্ম পাসওয়ার্ড মিলছে না" }, 400);
    const salt = uid(), ph = await passHash(password, salt);
    try {
      await ensureSchemaOnce('referral', ensureReferralSchema, env);
      await ensureSchemaOnce("rebate", ensureRebateSchema, env);
      const referralCode = String(body.referralCode || "").trim().toUpperCase();
      let referrer = null;
      if (referralCode) {
        referrer = await env.DB.prepare("SELECT user_id FROM referral_codes WHERE code=?").bind(referralCode).first();
        if (!referrer) return json({ error: "Referral Link সঠিক নয়" }, 400);
      }
      const signupCfgRow=await env.DB.prepare("SELECT value FROM settings WHERE key='signup_bonus_config'").first();
      let signupCfg={amount:109,popupMessage:"নতুন প্লেয়ার বোনাস {amount} টাকা পেয়েছেন। গেম খেলুন ও জয়ী হন।"};
      try{const parsed=JSON.parse(String(signupCfgRow?.value||""));if(parsed&&typeof parsed==="object")signupCfg={...signupCfg,...parsed};}catch{}
      const signupBonusAmount=Math.max(0,Math.min(100000,Math.round(Number(signupCfg.amount)||0)));
      const signupPopupMessage=String(signupCfg.popupMessage||"নতুন প্লেয়ার বোনাস {amount} টাকা পেয়েছেন। গেম খেলুন ও জয়ী হন।").slice(0,300).replace(/\{amount\}/g,String(signupBonusAmount));
      const userInfo = await env.DB.prepare("PRAGMA table_info(users)").all();
      const idColumn = (userInfo.results || []).find(column => column.name === "id");
      let id;
      if (String(idColumn?.type || "").toUpperCase().includes("INT")) {
        const inserted = await env.DB.prepare("INSERT INTO users (username,password,email,password_hash,password_salt,balance,role) VALUES(?,'',?,?,?,?, 'user')").bind(phone, phone, ph, salt, signupBonusAmount).run();
        id = Number(inserted.meta?.last_row_id);
      } else {
        id = uid();
        await env.DB.prepare("INSERT INTO users (id,username,password,email,password_hash,password_salt,balance,role) VALUES(?,?,'',?,?,?,?, 'user')").bind(id, phone, phone, ph, salt, signupBonusAmount).run();
      }
      if (id === undefined || id === null || id === "" || (typeof id === "number" && (!Number.isSafeInteger(id) || id <= 0))) throw new Error("নতুন User ID পাওয়া যায়নি");
      await makeReferralCode(env,id);
      await env.DB.prepare("INSERT INTO signup_bonus_turnovers(user_id,bonus_amount,required_turnover,completed_turnover) VALUES(?,?,?,0)").bind(id,signupBonusAmount,signupBonusAmount*3).run();
      await env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) VALUES(?,?,?,?,?,?)").bind(uid(),id,"signup_bonus",signupBonusAmount,signupBonusAmount,"New player registration bonus").run();
      if(referrer && String(referrer.user_id)!==String(id)) await env.DB.prepare("INSERT OR IGNORE INTO referrals(referred_user_id,referrer_user_id) VALUES(?,?)").bind(id,referrer.user_id).run();
      return await loginUser(id, env, { signupBonusAwarded: true, signupBonusAmount, signupBonusMessage: signupPopupMessage }, req);
    } catch (e) {
      const message = String(e?.message || e || "");
      console.error("TK777 registration failed", { message });
      if (/UNIQUE constraint failed: users\.(username|email)/i.test(message)) {
        return json({ error: "এই মোবাইল নম্বর দিয়ে অ্যাকাউন্ট আগে থেকেই খোলা হয়েছে" }, 409);
      }
      return json({ error: "রেজিস্ট্রেশন সম্পন্ন হয়নি। Database সংযোগ বা প্রয়োজনীয় টেবিল পরীক্ষা করতে হবে।" }, 500);
    }
  }

  if (p === "/api/login" && method === "POST") {
    const body = await req.json();
    let phone = String(body.phone || "").trim();
    const password = body.password;
    phone = phone.replace(/[\s()-]/g, "");
    if (phone.startsWith("+880")) phone = "0" + phone.slice(4);
    else if (phone.startsWith("880")) phone = "0" + phone.slice(3);
    if (!/^01[3-9]\d{8}$/.test(phone)) return json({ error: "সঠিক মোবাইল নম্বর দিন" }, 400);

    // Login throttling: use the D1 table when available. In Supabase mode,
    // never run runtime DDL; older Supabase schemas may not yet include this table.
    const now = Math.floor(Date.now() / 1000);
    const windowSeconds = 15 * 60;
    const clientIp = req.headers.get("CF-Connecting-IP") || "unknown";
    const digestKey = async (value) => {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
      return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
    };
    const phoneKey = "phone:" + await digestKey(phone);
    const ipKey = "ip:" + await digestKey(clientIp);
    let loginRateLimitAvailable = true;
    try {
      if (env.DB.dialect === "postgres") {
        const table = await env.DB.prepare("SELECT to_regclass('tk777_live.login_rate_limits') AS relation").first();
        loginRateLimitAvailable = !!table?.relation;
      } else {
        await env.DB.prepare("CREATE TABLE IF NOT EXISTS login_rate_limits (rate_key TEXT PRIMARY KEY, window_start INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0)").run();
      }
    } catch (rateLimitSetupError) {
      loginRateLimitAvailable = false;
      console.warn("TK777 login rate limit unavailable; continuing login", rateLimitSetupError?.message);
    }
    const readAttempts = async (key) => {
      if (!loginRateLimitAvailable) return 0;
      const row = await env.DB.prepare("SELECT window_start,attempts FROM login_rate_limits WHERE rate_key=?").bind(key).first();
      if (!row || Number(row.window_start) <= now - windowSeconds) return 0;
      return Number(row.attempts) || 0;
    };
    let rateLimitCheckFailed = false;
    let phoneAttempts = 0, ipAttempts = 0;
    try {
      phoneAttempts = await readAttempts(phoneKey);
      ipAttempts = await readAttempts(ipKey);
    } catch (rateLimitReadError) {
      loginRateLimitAvailable = false;
      rateLimitCheckFailed = true;
      console.warn("TK777 login rate limit read failed; continuing login", rateLimitReadError?.message);
    }
    if (!rateLimitCheckFailed && (phoneAttempts >= 8 || ipAttempts >= 40)) {
      return json({ error: "অনেকবার ভুল লগইন চেষ্টা হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন।" }, 429);
    }
    const recordFailure = async (key) => {
      if (!loginRateLimitAvailable) return;
      try {
        await env.DB.prepare("INSERT INTO login_rate_limits(rate_key,window_start,attempts) VALUES(?,?,1) ON CONFLICT(rate_key) DO UPDATE SET attempts=CASE WHEN login_rate_limits.window_start <= ? THEN 1 ELSE login_rate_limits.attempts+1 END, window_start=CASE WHEN login_rate_limits.window_start <= ? THEN excluded.window_start ELSE login_rate_limits.window_start END").bind(key, now, now - windowSeconds, now - windowSeconds).run();
      } catch (rateLimitWriteError) {
        loginRateLimitAvailable = false;
        console.warn("TK777 login rate limit write failed", rateLimitWriteError?.message);
      }
    };

    const u = await env.DB.prepare("SELECT * FROM users WHERE email=? OR username=?").bind(phone, phone).first();
    const passwordProvided = typeof password === "string" && password.length <= 128;
    if (!u || !passwordProvided) {
      await recordFailure(phoneKey);
      await recordFailure(ipKey);
      return json({ error: "লগইন তথ্য সঠিক নয়" }, 401);
    }
    const hasModernHash = typeof u.password_hash === "string" && !!u.password_hash && typeof u.password_salt === "string" && !!u.password_salt;
    const validPassword = hasModernHash
      ? await passHash(password, u.password_salt) === u.password_hash
      : String(u.password || "") === password;
    if (!validPassword) {
      await recordFailure(phoneKey);
      await recordFailure(ipKey);
      return json({ error: "লগইন তথ্য সঠিক নয়" }, 401);
    }
    // Clear throttling records only when the table was verified as available.
    // In Supabase mode the table may not exist on older schemas.
    if (loginRateLimitAvailable) {
      try {
        await env.DB.batch([
          env.DB.prepare("DELETE FROM login_rate_limits WHERE rate_key=?").bind(phoneKey),
          env.DB.prepare("DELETE FROM login_rate_limits WHERE rate_key=?").bind(ipKey)
        ]);
      } catch (rateLimitClearError) {
        console.warn("TK777 login rate limit clear failed; continuing login", rateLimitClearError?.message);
      }
    }
    if (!hasModernHash) {
      const salt = uid();
      const passwordHash = await passHash(password, salt);
      await env.DB.prepare("UPDATE users SET password_hash=?,password_salt=?,password='' WHERE id=?").bind(passwordHash, salt, u.id).run();
    }
    return await loginUser(u.id, env, {}, req);
  }

  /* ADMIN BOOTSTRAP */

  if (p === "/api/admin/bootstrap" && method === "POST") {
    if (!env.ADMIN_PASSWORD || !env.ADMIN_EMAIL) {
      return json({ error: "ADMIN_EMAIL এবং ADMIN_PASSWORD secrets configure করুন" }, 400);
    }
    const adminEmail = String(env.ADMIN_EMAIL).trim().toLowerCase();
    const { email, password, username } = await req.json();

    if (!adminEmail || String(email || "").trim().toLowerCase() !== adminEmail ||
        password !== env.ADMIN_PASSWORD) {
      return json({ error: "অনুমোদন হয়নি" }, 403);
    }

    // Reuse the existing admin account so its ID, balance and related records remain intact.
    const emailOwner = await env.DB.prepare(
      "SELECT id,role FROM users WHERE lower(email)=? LIMIT 1"
    ).bind(adminEmail).first();

    let u = await env.DB.prepare(
      "SELECT id FROM users WHERE role='admin' ORDER BY id LIMIT 1"
    ).first();

    if (emailOwner && (!u || String(emailOwner.id) !== String(u.id)) && emailOwner.role !== "admin") {
      return json({ error: "এই Email অন্য একটি User account-এ ব্যবহৃত হচ্ছে। আগে আলাদা Email দিন।" }, 409);
    }

    const salt = uid();
    const ph = await passHash(password, salt);

    if (u) {
      await env.DB.prepare(`
        UPDATE users
        SET email=?,password_hash=?,password_salt=?,password='',role='admin'
        WHERE id=?
      `).bind(adminEmail, ph, salt, u.id).run();
    } else if (emailOwner && emailOwner.role === "admin") {
      u = { id: emailOwner.id };
      await env.DB.prepare(`
        UPDATE users
        SET password_hash=?,password_salt=?,password='',role='admin'
        WHERE id=?
      `).bind(ph, salt, u.id).run();
    } else {
      const userInfo = await env.DB.prepare("PRAGMA table_info(users)").all();
      const idColumn = (userInfo.results || []).find(column => column.name === "id");
      let id;
      if (String(idColumn?.type || "").toUpperCase().includes("INT")) {
        const inserted = await env.DB.prepare(`
          INSERT INTO users
          (username,password,email,password_hash,password_salt,balance,role)
          VALUES(?,'',?,?,?,0,'admin')
        `).bind(username || "tk777admin", adminEmail, ph, salt).run();
        id = Number(inserted.meta?.last_row_id);
      } else {
        id = uid();
        await env.DB.prepare(`
          INSERT INTO users
          (id,username,password,email,password_hash,password_salt,balance,role)
          VALUES(?,?,'',?,?,?,0,'admin')
        `).bind(id, username || "tk777admin", adminEmail, ph, salt).run();
      }
      if (id === undefined || id === null || id === "" || (typeof id === "number" && (!Number.isSafeInteger(id) || id <= 0))) throw new Error("Admin User ID পাওয়া যায়নি");
      u = { id };
    }

    // Revoke previous sessions for this admin after credential rotation.
    await env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(u.id).run();
    return await loginUser(u.id, env);
  }

  /* AUTHENTICATED API */

  if (p.startsWith("/api/")) {
    const user = await currentUser(req, env);
    const admin = () => requireAdmin(req, env);




    /* MISSIONS: login/profile tasks only; no deposit or wagering requirements. */
    if (p === "/api/missions" && method === "GET" && user) {
      await ensureSchemaOnce("missions",ensureMissionSchema,env);
      const defaults=[
        {id:"daily_login",title:"Daily Login",description:"প্রতিদিন TK777-তে লগইন করে Mission পেজ থেকে Claim করুন।",reward:2,active:true,type:"daily_login"},
        {id:"profile_complete",title:"Complete Your Profile",description:"Security Center-এ নাম ও যোগাযোগের তথ্য সম্পন্ন করুন।",reward:10,active:true,type:"profile_complete"}
      ];
      const setting=await env.DB.prepare("SELECT value FROM settings WHERE key='mission_config'").first();
      let config=defaults;
      try{const parsed=JSON.parse(String(setting?.value||""));if(Array.isArray(parsed))config=defaults.map(d=>{const x=parsed.find(v=>v.id===d.id)||{};return {...d,title:String(x.title||d.title).slice(0,60),description:String(x.description||d.description).slice(0,180),reward:Math.max(0,Math.min(1000,Math.floor(Number(x.reward??d.reward)||0))),active:x.active!==false};});}catch{}
      const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Dhaka",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
      const dailyKey=parts.find(x=>x.type==="year").value+"-"+parts.find(x=>x.type==="month").value+"-"+parts.find(x=>x.type==="day").value;
      const profile=await env.DB.prepare("SELECT display_name,whatsapp_number,facebook_url,gmail FROM users WHERE id=?").bind(user.id).first();
      const claims=await env.DB.prepare("SELECT mission_key,period_key FROM mission_claims WHERE user_id=? AND (mission_key='profile_complete' OR (mission_key='daily_login' AND period_key=?))").bind(user.id,dailyKey).all();
      const claimed=new Set((claims.results||[]).map(x=>x.mission_key));
      const profileReady=!!(profile?.display_name&&profile?.whatsapp_number&&profile?.facebook_url&&profile?.gmail);
      const missions=config.map(m=>{const done=claimed.has(m.id),ready=m.id==="daily_login"?true:profileReady;return {...m,progress:done?100:ready?100:0,claimed:done,ready,period:m.id==="daily_login"?dailyKey:"once"};});
      return json({missions});
    }
    if (p === "/api/missions/claim" && method === "POST" && user) {
      await ensureSchemaOnce("missions",ensureMissionSchema,env);
      const body=await req.json(),missionId=String(body.id||"");
      const defaults=[
        {id:"daily_login",title:"Daily Login",description:"প্রতিদিন TK777-তে লগইন করে Mission পেজ থেকে Claim করুন।",reward:2,active:true},
        {id:"profile_complete",title:"Complete Your Profile",description:"Security Center-এ নাম ও যোগাযোগের তথ্য সম্পন্ন করুন।",reward:10,active:true}
      ];
      const setting=await env.DB.prepare("SELECT value FROM settings WHERE key='mission_config'").first();
      let config=defaults;try{const parsed=JSON.parse(String(setting?.value||""));if(Array.isArray(parsed))config=defaults.map(d=>({...d,...(parsed.find(v=>v.id===d.id)||{})}));}catch{}
      const mission=config.find(x=>x.id===missionId);
      if(!mission||mission.active===false)return json({error:"এই Mission বর্তমানে চালু নেই"},404);
      const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Dhaka",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
      const periodKey=missionId==="daily_login"?parts.find(x=>x.type==="year").value+"-"+parts.find(x=>x.type==="month").value+"-"+parts.find(x=>x.type==="day").value:"once";
      if(missionId==="profile_complete"){
        const profile=await env.DB.prepare("SELECT display_name,whatsapp_number,facebook_url,gmail FROM users WHERE id=?").bind(user.id).first();
        if(!(profile?.display_name&&profile?.whatsapp_number&&profile?.facebook_url&&profile?.gmail))return json({error:"আগে Security Center-এ নাম ও যোগাযোগের তথ্য সম্পন্ন করুন"},400);
      }
      const amount=Math.max(0,Math.min(1000,Math.floor(Number(mission.reward)||0))),claimId=uid(),title=String(mission.title||missionId).slice(0,60),note="Mission reward: "+title;
      const result=await env.DB.batch([
        env.DB.prepare("INSERT OR IGNORE INTO mission_claims(id,user_id,mission_key,period_key,amount) VALUES(?,?,?,?,?)").bind(claimId,user.id,missionId,periodKey,amount),
        env.DB.prepare("UPDATE users SET balance=balance+? WHERE id=? AND changes()=1").bind(amount,user.id),
        env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) SELECT ?,?,'mission_bonus',?,balance,? FROM users WHERE id=? AND changes()=1").bind(uid(),user.id,amount,note,user.id)
      ]);
      if(Number(result?.[0]?.meta?.changes||0)!==1)return json({error:"এই Mission আগেই Claim করা হয়েছে"},409);
      const balance=await env.DB.prepare("SELECT balance FROM users WHERE id=?").bind(user.id).first();
      await createInternalMessage(env,user.id,"Mission Reward পেয়েছেন",amount+" টাকা বোনাস যোগ হয়েছে: "+title,"bonus","mission-"+missionId+"-"+periodKey+"-"+user.id);
      return json({ok:true,amount,balance:Number(balance?.balance||0)});
    }
    if (p === "/api/admin/missions" && (method === "GET" || method === "POST")) {
      if (!await admin()) return json({error:"Admin access প্রয়োজন"},403);
      await ensureSchemaOnce("missions",ensureMissionSchema,env);
      const defaults=[
        {id:"daily_login",title:"Daily Login",description:"প্রতিদিন TK777-তে লগইন করে Mission পেজ থেকে Claim করুন।",reward:2,active:true},
        {id:"profile_complete",title:"Complete Your Profile",description:"Security Center-এ নাম ও যোগাযোগের তথ্য সম্পন্ন করুন।",reward:10,active:true}
      ];
      if(method==="GET"){
        const row=await env.DB.prepare("SELECT value FROM settings WHERE key='mission_config'").first();let missions=defaults;
        try{const parsed=JSON.parse(String(row?.value||""));if(Array.isArray(parsed))missions=defaults.map(d=>{const x=parsed.find(v=>v.id===d.id)||{};return {...d,title:String(x.title||d.title).slice(0,60),description:String(x.description||d.description).slice(0,180),reward:Math.max(0,Math.min(1000,Math.floor(Number(x.reward??d.reward)||0))),active:x.active!==false};});}catch{}
        return json({missions});
      }
      const body=await req.json(),incoming=Array.isArray(body.missions)?body.missions:[];
      if(incoming.length!==2)return json({error:"দুটি Mission-এর সেটিং দিন"},400);
      if(incoming.some(x=>!["daily_login","profile_complete"].includes(String(x?.id||""))||!Number.isInteger(Number(x?.reward))||Number(x.reward)<0||Number(x.reward)>1000))return json({error:"Reward ০ থেকে ১০০০ টাকার মধ্যে পূর্ণসংখ্যা হতে হবে"},400);const clean=defaults.map(d=>{const x=incoming.find(v=>v.id===d.id);if(!x)return null;return {...d,title:String(x.title||"").trim().slice(0,60),description:String(x.description||"").trim().slice(0,180),reward:Number(x.reward),active:x.active===true};});
      if(clean.some(x=>!x||!x.title||!x.description))return json({error:"Mission-এর নাম ও বিবরণ পূরণ করুন"},400);
      await env.DB.prepare("INSERT INTO settings(key,value) VALUES('mission_config',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify(clean)).run();
      return json({ok:true,missions:clean});
    }

    if(p==="/api/support/threads"&&method==="POST"){
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS support_threads(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,username TEXT NOT NULL,category TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS support_messages(id TEXT PRIMARY KEY,thread_id TEXT NOT NULL,sender_type TEXT NOT NULL,sender_id TEXT NOT NULL,body TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,read_by_admin INTEGER NOT NULL DEFAULT 0,read_by_user INTEGER NOT NULL DEFAULT 0)").run();
      const b=await req.json(),username=String(b.username||"").trim(),category=String(b.category||"").trim();
      const allowed=["লগইন সমস্যা","ডিপোজিট সমস্যা","উইথড্র সমস্যা","গেম সংক্রান্ত সমস্যা","ব্যালেন্স সমস্যা","অ্যাকাউন্ট সমস্যা","অন্যান্য","Suggestion","Game Feedback","Website Feedback","Complaint","Other"];
      if(!username||username.length>40)return json({error:"আপনার নাম বা মোবাইল নম্বর লিখুন"},400);
      if(user&&username!==String(user.username||""))return json({error:"আপনার অ্যাকাউন্টের সঠিক ইউজার নাম দিন"},403);
      if(!allowed.includes(category))return json({error:"সমস্যার ধরন নির্বাচন করুন"},400);
      const id="CS-"+uid(),threadUserId=user?user.id:"guest:"+uid();
      await env.DB.prepare("INSERT INTO support_threads(id,user_id,username,category) VALUES(?,?,?,?)").bind(id,threadUserId,username,category).run();
      return json({ok:true,thread:{id,username,category,status:"open"}});
    }
    if(p.startsWith("/api/support/threads/")&&p.endsWith("/messages")&&method==="POST"){
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS support_threads(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,username TEXT NOT NULL,category TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS support_messages(id TEXT PRIMARY KEY,thread_id TEXT NOT NULL,sender_type TEXT NOT NULL,sender_id TEXT NOT NULL,body TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,read_by_admin INTEGER NOT NULL DEFAULT 0,read_by_user INTEGER NOT NULL DEFAULT 0)").run();
      const id=decodeURIComponent(p.split("/")[4]||""),b=await req.json(),body=String(b.body||"").trim();
      const thread=await env.DB.prepare("SELECT id,user_id,status,category,username FROM support_threads WHERE id=?").bind(id).first();
      const guest=String(thread?.user_id||"").startsWith("guest:");
      if(!thread||(!guest&&(!user||thread.user_id!==user.id)))return json({error:"এই Chat ID পাওয়া যায়নি"},404);
      if(thread.status!=="open")return json({error:"এই কথোপকথনটি বন্ধ করা হয়েছে"},409);
      if(!body||body.length>2000)return json({error:"মেসেজ ১–২০০০ অক্ষরের মধ্যে লিখুন"},400);
      const senderId=user?.id||thread.user_id;
      await env.DB.batch([
        env.DB.prepare("INSERT INTO support_messages(id,thread_id,sender_type,sender_id,body) VALUES(?,?,'user',?,?)").bind(uid(),id,senderId,body),
        env.DB.prepare("UPDATE support_threads SET updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(id)
      ]);
      await sendAdminPush(env,"নতুন Customer Service Message",String(thread.username||user?.username||"Guest")+" · "+String(thread.category||"Customer Service"),"tk777-admin-support-"+uid());
      return json({ok:true});
    }
    if(p.startsWith("/api/support/threads/")&&method==="GET"){
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS support_threads(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,username TEXT NOT NULL,category TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS support_messages(id TEXT PRIMARY KEY,thread_id TEXT NOT NULL,sender_type TEXT NOT NULL,sender_id TEXT NOT NULL,body TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,read_by_admin INTEGER NOT NULL DEFAULT 0,read_by_user INTEGER NOT NULL DEFAULT 0)").run();
      const id=decodeURIComponent(p.split("/")[4]||""),thread=await env.DB.prepare("SELECT id,user_id,username,category,status,created_at,updated_at FROM support_threads WHERE id=?").bind(id).first();
      const guest=String(thread?.user_id||"").startsWith("guest:");
      if(!thread||(!guest&&(!user||thread.user_id!==user.id)))return json({error:"এই Chat ID পাওয়া যায়নি"},404);
      const rows=await env.DB.prepare("SELECT sender_type,body,created_at FROM support_messages WHERE thread_id=? ORDER BY created_at ASC,rowid ASC LIMIT 500").bind(id).all();
      await env.DB.prepare("UPDATE support_messages SET read_by_user=1 WHERE thread_id=? AND sender_type='admin'").bind(id).run();
      return json({thread,messages:rows.results||[]});
    }
    if(p==="/api/user-push-subscription"&&method==="POST"){
      if(!user)return json({error:"লগইন করুন"},401);
      const b=await req.json(),sub=b.subscription||b;
      const endpoint=String(sub.endpoint||"").trim(),p256dh=String(sub.keys?.p256dh||"").trim(),auth=String(sub.keys?.auth||"").trim();
      if(!endpoint.startsWith("https://")||!p256dh||!auth)return json({error:"সঠিক Push subscription পাওয়া যায়নি"},400);
      const subscriptionTable=user.role==="admin"?"admin_push_subscriptions":"user_push_subscriptions";
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS "+subscriptionTable+"(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,endpoint TEXT NOT NULL UNIQUE,p256dh TEXT NOT NULL,auth TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      await env.DB.prepare("INSERT INTO "+subscriptionTable+"(id,user_id,endpoint,p256dh,auth) VALUES(?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET user_id=excluded.user_id,p256dh=excluded.p256dh,auth=excluded.auth").bind(uid(),String(user.id),endpoint,p256dh,auth).run();
      return json({ok:true,role:user.role});
    }
    if(p==="/api/user-push-subscription"&&method==="DELETE"){
      if(!user)return json({error:"লগইন করুন"},401);
      const b=await req.json().catch(()=>({})),endpoint=String(b.endpoint||"");
      const subscriptionTable=user.role==="admin"?"admin_push_subscriptions":"user_push_subscriptions";
      if(endpoint)await env.DB.prepare("DELETE FROM "+subscriptionTable+" WHERE user_id=? AND endpoint=?").bind(String(user.id),endpoint).run();
      return json({ok:true});
    }
    if(p==="/api/admin/user-notifications"&&method==="POST"){
      if(!await admin())return json({error:"Admin access প্রয়োজন"},403);
      const b=await req.json(),title=String(b.title||"").trim(),body=String(b.body||"").trim();
      if(!title||title.length>80||!body||body.length>300)return json({error:"শিরোনাম ১–৮০ এবং মেসেজ ১–৩০০ অক্ষরের মধ্যে লিখুন"},400);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS user_notifications(id TEXT PRIMARY KEY,title TEXT NOT NULL,body TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS user_push_subscriptions(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,endpoint TEXT NOT NULL UNIQUE,p256dh TEXT NOT NULL,auth TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      const id=uid();
      await env.DB.prepare("INSERT INTO user_notifications(id,title,body) VALUES(?,?,?)").bind(id,title,body).run();
      let pushSent=0,pushFailed=0,pushGone=0;
      if(env.VAPID_PUBLIC_KEY&&env.VAPID_PRIVATE_KEY){
        const rows=await env.DB.prepare("SELECT endpoint,p256dh,auth FROM user_push_subscriptions").all();
        for(const row of (rows.results||[])){
          try{
            const result=await WebPush.send({
              subscription:{endpoint:row.endpoint,keys:{p256dh:row.p256dh,auth:row.auth}},
              payload:JSON.stringify({id,title,body,url:"/",tag:"tk777-notice-"+id}),
              vapid:{subject:"mailto:dhmatelecom1@gmail.com",publicKey:env.VAPID_PUBLIC_KEY,privateKey:env.VAPID_PRIVATE_KEY},
              ttl:86400,urgency:"normal"
            });
            if(result.kind==="sent")pushSent++;
            else if(result.kind==="gone"){pushGone++;await env.DB.prepare("DELETE FROM user_push_subscriptions WHERE endpoint=?").bind(row.endpoint).run();}
          }catch(error){pushFailed++;console.error("TK777 push delivery failed",error?.status||error?.message||"unknown");}
        }
      }
      return json({ok:true,id,pushSent,pushFailed,pushGone,subscribers:pushSent+pushFailed+pushGone});
    }
    if(p==="/api/user-notifications"&&method==="GET"){
      if(!user)return json({error:"লগইন করুন"},401);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS user_notifications(id TEXT PRIMARY KEY,title TEXT NOT NULL,body TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      const rows=await env.DB.prepare("SELECT id,title,body,created_at FROM user_notifications ORDER BY created_at DESC,id DESC LIMIT 10").all();
      return json({notifications:rows.results||[]});
    }

    if(p==="/api/admin/notifications"&&method==="GET"){
      if(!await admin())return json({error:"Admin access প্রয়োজন"},403);
      const deposits=await env.DB.prepare("SELECT d.id,d.amount,u.username FROM demo_deposits d JOIN users u ON u.id=d.user_id WHERE d.status='pending' ORDER BY d.created_at DESC LIMIT 30").all();
      const withdrawals=await env.DB.prepare("SELECT d.id,d.amount,u.username FROM demo_withdrawals d JOIN users u ON u.id=d.user_id WHERE d.status='pending' ORDER BY d.created_at DESC LIMIT 30").all();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS support_threads(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,username TEXT NOT NULL,category TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS support_messages(id TEXT PRIMARY KEY,thread_id TEXT NOT NULL,sender_type TEXT NOT NULL,sender_id TEXT NOT NULL,body TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,read_by_admin INTEGER NOT NULL DEFAULT 0,read_by_user INTEGER NOT NULL DEFAULT 0)").run();
      const support=await env.DB.prepare("SELECT t.id,t.username,t.category,t.updated_at,(SELECT m.body FROM support_messages m WHERE m.thread_id=t.id ORDER BY m.created_at DESC,m.rowid DESC LIMIT 1) AS last_message,(SELECT COUNT(*) FROM support_messages m WHERE m.thread_id=t.id AND m.sender_type='user' AND m.read_by_admin=0) AS unread_admin FROM support_threads t WHERE EXISTS(SELECT 1 FROM support_messages m WHERE m.thread_id=t.id AND m.sender_type='user' AND m.read_by_admin=0) ORDER BY t.updated_at DESC LIMIT 30").all();
      return json({deposits:deposits.results||[],withdrawals:withdrawals.results||[],support:support.results||[]});
    }

    if(p==="/api/admin/support/threads"&&method==="GET"){
      if(!await admin())return json({error:"Admin access প্রয়োজন"},403);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS support_threads(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,username TEXT NOT NULL,category TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS support_messages(id TEXT PRIMARY KEY,thread_id TEXT NOT NULL,sender_type TEXT NOT NULL,sender_id TEXT NOT NULL,body TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,read_by_admin INTEGER NOT NULL DEFAULT 0,read_by_user INTEGER NOT NULL DEFAULT 0)").run();
      const type=new URL(req.url).searchParams.get("type")||"",suggestionCategories=["Suggestion","Game Feedback","Website Feedback","Complaint","Other"];
      const query=type==="suggestion"?"SELECT t.id,t.username,t.category,t.status,t.created_at,t.updated_at,(SELECT body FROM support_messages m WHERE m.thread_id=t.id ORDER BY m.created_at DESC,m.rowid DESC LIMIT 1) AS last_message,(SELECT COUNT(*) FROM support_messages m WHERE m.thread_id=t.id AND m.sender_type='user' AND m.read_by_admin=0) AS unread_admin FROM support_threads t WHERE t.category IN (?,?,?,?,?) ORDER BY t.updated_at DESC LIMIT 300":"SELECT t.id,t.username,t.category,t.status,t.created_at,t.updated_at,(SELECT body FROM support_messages m WHERE m.thread_id=t.id ORDER BY m.created_at DESC,m.rowid DESC LIMIT 1) AS last_message,(SELECT COUNT(*) FROM support_messages m WHERE m.thread_id=t.id AND m.sender_type='user' AND m.read_by_admin=0) AS unread_admin FROM support_threads t ORDER BY t.updated_at DESC LIMIT 300";
      const rows=type==="suggestion"?await env.DB.prepare(query).bind(...suggestionCategories).all():await env.DB.prepare(query).all();
      return json({threads:rows.results||[]});
    }
    if(p.startsWith("/api/admin/support/threads/")&&p.endsWith("/reply")&&method==="POST"){
      if(!await admin())return json({error:"Admin access প্রয়োজন"},403);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS support_threads(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,username TEXT NOT NULL,category TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS support_messages(id TEXT PRIMARY KEY,thread_id TEXT NOT NULL,sender_type TEXT NOT NULL,sender_id TEXT NOT NULL,body TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,read_by_admin INTEGER NOT NULL DEFAULT 0,read_by_user INTEGER NOT NULL DEFAULT 0)").run();
      const id=decodeURIComponent(p.split("/")[5]||""),thread=await env.DB.prepare("SELECT id,status FROM support_threads WHERE id=?").bind(id).first(),b=await req.json(),body=String(b.body||"").trim();
      if(!thread)return json({error:"Chat পাওয়া যায়নি"},404);
      if(thread.status!=="open")return json({error:"এই কথোপকথনটি বন্ধ"},409);
      if(!body||body.length>2000)return json({error:"রিপ্লাই ১–২০০০ অক্ষরের মধ্যে লিখুন"},400);
      await env.DB.batch([
        env.DB.prepare("INSERT INTO support_messages(id,thread_id,sender_type,sender_id,body) VALUES(?,?,'admin',?,?)").bind(uid(),id,user.id,body),
        env.DB.prepare("UPDATE support_threads SET updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(id)
      ]);
      return json({ok:true});
    }
    if(p.startsWith("/api/admin/support/threads/")&&method==="GET"){
      if(!await admin())return json({error:"Admin access প্রয়োজন"},403);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS support_threads(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,username TEXT NOT NULL,category TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS support_messages(id TEXT PRIMARY KEY,thread_id TEXT NOT NULL,sender_type TEXT NOT NULL,sender_id TEXT NOT NULL,body TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,read_by_admin INTEGER NOT NULL DEFAULT 0,read_by_user INTEGER NOT NULL DEFAULT 0)").run();
      const id=decodeURIComponent(p.split("/")[5]||""),thread=await env.DB.prepare("SELECT id,user_id,username,category,status,created_at,updated_at FROM support_threads WHERE id=?").bind(id).first();
      if(!thread)return json({error:"Chat পাওয়া যায়নি"},404);
      const rows=await env.DB.prepare("SELECT sender_type,body,created_at FROM support_messages WHERE thread_id=? ORDER BY created_at ASC,rowid ASC LIMIT 500").bind(id).all();
      await env.DB.prepare("UPDATE support_messages SET read_by_admin=1 WHERE thread_id=? AND sender_type='user'").bind(id).run();
      return json({thread,messages:rows.results||[]});
    }

    if(p==="/api/rebate"&&method==="GET"){
      if(!user)return json({error:"লগইন করুন"},401);
      await ensureSchemaOnce('rebate', ensureRebateSchema, env);
      const row=await env.DB.prepare("SELECT pending_paisa FROM rebate_accounts WHERE user_id=?").bind(user.id).first();
      const sums=await env.DB.prepare("SELECT COALESCE(SUM(amount_paisa),0) AS claimed_paisa FROM rebate_claims WHERE user_id=?").bind(user.id).first();
      const balance=await env.DB.prepare("SELECT balance FROM users WHERE id=?").bind(user.id).first();
      const pending=Number(row?.pending_paisa||0),claimed=Number(sums?.claimed_paisa||0);
      return json({pending:pending/100,earned:(pending+claimed)/100,claimed:claimed/100,balance:Number(balance?.balance||0)});
    }
    if(p==="/api/rebate/claim"&&method==="POST"){
      if(!user)return json({error:"লগইন করুন"},401);
      await ensureSchemaOnce('rebate', ensureRebateSchema, env);
      const claimId=uid();
      const result=await env.DB.batch([
        env.DB.prepare("INSERT INTO rebate_claims(id,user_id,amount_paisa) SELECT ?,user_id,pending_paisa FROM rebate_accounts WHERE user_id=? AND pending_paisa>0").bind(claimId,user.id),
        env.DB.prepare("UPDATE rebate_accounts SET pending_paisa=0 WHERE user_id=? AND EXISTS(SELECT 1 FROM rebate_claims WHERE id=? AND user_id=?)").bind(user.id,claimId,user.id),
        env.DB.prepare("UPDATE users SET balance=balance+(SELECT amount_paisa/100.0 FROM rebate_claims WHERE id=? AND user_id=?) WHERE id=? AND EXISTS(SELECT 1 FROM rebate_claims WHERE id=? AND user_id=?)").bind(claimId,user.id,user.id,claimId,user.id),
        env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) SELECT ?,?, 'rebate_bonus',amount_paisa/100.0,(SELECT balance FROM users WHERE id=?),'Rebate claimed' FROM rebate_claims WHERE id=? AND user_id=?").bind(uid(),user.id,user.id,claimId,user.id)
      ]);
      const claim=await env.DB.prepare("SELECT amount_paisa FROM rebate_claims WHERE id=? AND user_id=?").bind(claimId,user.id).first();
      if(!claim)return json({error:"ক্লেইম করার মতো রিবেট এখনো জমা হয়নি"},400);
      const balance=await env.DB.prepare("SELECT balance FROM users WHERE id=?").bind(user.id).first();
      return json({ok:true,amount:Number(claim.amount_paisa)/100,balance:Number(balance?.balance||0)});
    }
    if(p==="/api/new-player-reward"&&method==="GET"){
      if(!user)return json({error:"লগইন করুন"},401);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS new_player_reward_claims(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,card_key TEXT NOT NULL,claim_id TEXT NOT NULL UNIQUE,amount INTEGER NOT NULL,claimed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(user_id,card_key))").run();
      const rows=await env.DB.prepare("SELECT card_key FROM new_player_reward_claims WHERE user_id=?").bind(user.id).all();
      const cfgRow=await env.DB.prepare("SELECT value FROM settings WHERE key='new_player_reward_config'").first();
      const defaults={days:7,cards:[{key:"welcome-2",amount:2,name:"নতুন সদস্যদের জন্য স্বাগত বোনাস",voucher:"WELCOME BONUS",voucherName:"Welcome Gift",description:"নতুন প্লেয়ার বোনাস",enabled:true,tone:"sky"},{key:"vip-5",amount:5,name:"VIP সদস্যদের বিশেষ পুরস্কার",voucher:"REWARD VOUCHER",voucherName:"VIP Bonus",description:"VIP Privilege Bonus",enabled:true,tone:"rose"},{key:"special-7",amount:7,name:"TK777-এর বিশেষ উপহার",voucher:"REWARD VOUCHER",voucherName:"Special Gift",description:"Special Gift Bonus",enabled:true,tone:"lime"}]};
      let config=defaults;try{const parsed=JSON.parse(String(cfgRow?.value||""));if(parsed&&Array.isArray(parsed.cards))config={days:Math.max(1,Math.min(30,Number(parsed.days)||7)),cards:defaults.cards.map(def=>({...def,...(parsed.cards.find(x=>x.key===def.key)||{})}))};}catch{}
      const expiry=await env.DB.prepare("SELECT CAST(strftime('%s',datetime(created_at,'+'||?||' days')) AS INTEGER) AS expires_at FROM signup_bonus_turnovers WHERE user_id=?").bind(config.days,user.id).first();
      return json({claimed:(rows.results||[]).map(x=>x.card_key),expiresAt:Number(expiry?.expires_at||0),config});
    }
    if(p==="/api/new-player-reward/claim"&&method==="POST"){
      if(!user)return json({error:"লগইন করুন"},401);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS new_player_reward_claims(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,card_key TEXT NOT NULL,claim_id TEXT NOT NULL UNIQUE,amount INTEGER NOT NULL,claimed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(user_id,card_key))").run();
      const body=await req.json(),cardKey=String(body.cardKey||"");
      const cfgRow=await env.DB.prepare("SELECT value FROM settings WHERE key='new_player_reward_config'").first();
      const defaults={days:7,cards:[{key:"welcome-2",amount:2,enabled:true},{key:"vip-5",amount:5,enabled:true},{key:"special-7",amount:7,enabled:true}]};
      let config=defaults;try{const parsed=JSON.parse(String(cfgRow?.value||""));if(parsed&&Array.isArray(parsed.cards))config={days:Math.max(1,Math.min(30,Number(parsed.days)||7)),cards:defaults.cards.map(def=>({...def,...(parsed.cards.find(x=>x.key===def.key)||{})}))};}catch{}
      const selected=config.cards.find(x=>x.key===cardKey);
      if(!selected||selected.enabled===false)return json({error:"এই বোনাসটি বর্তমানে চালু নেই"},400);
      const amount=Number(selected.amount);
      if(!Number.isSafeInteger(amount)||amount<0||amount>100000)return json({error:"বোনাসের পরিমাণ সঠিক নয়"},400);
      const expiry=await env.DB.prepare("SELECT CAST(strftime('%s',datetime(created_at,'+'||?||' days')) AS INTEGER) AS expires_at FROM signup_bonus_turnovers WHERE user_id=?").bind(config.days,user.id).first();
      if(!expiry?.expires_at)return json({error:"এই বোনাসের রেজিস্ট্রেশন সময় পাওয়া যায়নি"},400);
      if(Number(expiry.expires_at)<=Math.floor(Date.now()/1000))return json({error:"রেজিস্ট্রেশনের ৭ দিনের বোনাস সময় শেষ হয়েছে"},410);
      const claimId=uid();
      await env.DB.batch([
        env.DB.prepare("INSERT OR IGNORE INTO new_player_reward_claims(user_id,card_key,claim_id,amount) VALUES(?,?,?,?)").bind(user.id,cardKey,claimId,amount),
        env.DB.prepare("UPDATE users SET balance=balance+? WHERE id=? AND EXISTS(SELECT 1 FROM new_player_reward_claims WHERE user_id=? AND card_key=? AND claim_id=?)").bind(amount,user.id,user.id,cardKey,claimId),
        env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) SELECT ?,?, 'new_player_reward',?,(SELECT balance FROM users WHERE id=?),? WHERE EXISTS(SELECT 1 FROM new_player_reward_claims WHERE user_id=? AND card_key=? AND claim_id=?)").bind(uid(),user.id,amount,user.id,"TK777 "+cardKey+" welcome reward",user.id,cardKey,claimId)
      ]);
      const claimed=await env.DB.prepare("SELECT amount FROM new_player_reward_claims WHERE user_id=? AND card_key=? AND claim_id=?").bind(user.id,cardKey,claimId).first();
      if(!claimed)return json({error:"এই বোনাস কার্ডটি আগেই ক্লেইম করা হয়েছে"},409);
      const balance=await env.DB.prepare("SELECT balance FROM users WHERE id=?").bind(user.id).first();
      return json({ok:true,cardKey,amount:Number(claimed.amount),balance:Number(balance?.balance||0)});
    }

    if(p==="/api/messages"&&method==="GET"){
      if(!user)return json({error:"লগইন করুন"},401);
      await ensureSchemaOnce('internal_messages', ensureInternalMessageSchema, env);
      const tx=await env.DB.prepare("SELECT t.id,t.type,t.amount,t.note FROM tk_transactions t WHERE t.user_id=? AND t.type IN ('coin_bonus','signup_bonus','referral_bonus','referral_milestone_bonus','admin_adjustment','admin_balance_set','bonus','new_user_bonus','mission_bonus','withdrawal_refund') AND NOT EXISTS (SELECT 1 FROM internal_messages m WHERE m.source_key='transaction-'||t.id) ORDER BY t.created_at DESC LIMIT 100").bind(user.id).all();
      for(const t of(tx.results||[])){
        const n=Number(t.amount||0),reason=String(t.note||"");let title="অ্যাকাউন্ট আপডেট",body=reason||"আপনার অ্যাকাউন্টে পরিবর্তন হয়েছে।",type="info";
        if(["referral_bonus","referral_milestone_bonus"].includes(t.type)){title="রেফারেল বোনাস";body=n+" টাকা বোনাস যোগ হয়েছে। "+reason;type="bonus";}
        else if(["coin_bonus","signup_bonus","bonus","new_user_bonus","mission_bonus"].includes(t.type)){title=t.type==="signup_bonus"?"প্রথম রেজিস্ট্রেশন বোনাস":"বোনাস পেয়েছেন";body=t.type==="signup_bonus"?"অভিনন্দন! আপনি প্রথম রেজিস্ট্রেশন বোনাস হিসেবে "+n+" টাকা পেয়েছেন।":n+" টাকা বোনাস যোগ হয়েছে। "+reason;type="bonus";}
        else if(["admin_adjustment","admin_balance_set"].includes(t.type)){title="অ্যাডমিন ব্যালেন্স আপডেট";body=(n>=0?"+":"")+n+" টাকা ব্যালেন্স পরিবর্তন হয়েছে। কারণ: "+reason;type="balance";}
        else if(t.type==="withdrawal_refund"){title="উইথড্র রিফান্ড";body=n+" টাকা ব্যালেন্সে ফেরত দেওয়া হয়েছে।";type="balance";}
        await createInternalMessage(env,user.id,title,body,type,"transaction-"+t.id);
      }
      const rows=await env.DB.prepare("SELECT id,title,body,type,created_at,read_at FROM internal_messages WHERE user_id=? ORDER BY created_at DESC LIMIT 100").bind(user.id).all();
      const unread=await env.DB.prepare("SELECT COUNT(*) AS count FROM internal_messages WHERE user_id=? AND read_at IS NULL").bind(user.id).first();
      return json({messages:rows.results||[],unread:Number(unread?.count||0)});
    }
    if(p==="/api/messages/read"&&method==="POST"){
      if(!user)return json({error:"লগইন করুন"},401);
      await ensureSchemaOnce('internal_messages', ensureInternalMessageSchema, env);
      await env.DB.prepare("UPDATE internal_messages SET read_at=CURRENT_TIMESTAMP WHERE user_id=? AND read_at IS NULL").bind(user.id).run();
      return json({ok:true,unread:0});
    }
    if (p === "/api/referral" && method === "GET") {
      if (!user) return json({ error: "লগইন করুন" }, 401);
      await ensureSchemaOnce('referral', ensureReferralSchema, env);
      const code=await makeReferralCode(env,user.id);
      const stats=await env.DB.prepare("SELECT COUNT(*) AS total,SUM(CASE WHEN reward_paid=1 THEN 1 ELSE 0 END) AS qualified FROM referrals WHERE referrer_user_id=?").bind(user.id).first();
      const rewards=await env.DB.prepare("SELECT COALESCE(SUM(amount),0) AS total FROM tk_transactions WHERE user_id=? AND type IN ('referral_bonus','referral_milestone_bonus')").bind(user.id).first();
      const config=await env.DB.prepare("SELECT key,value FROM settings WHERE key IN ('referral_threshold','referral_turnover_threshold','referral_bonus')").all();
      const values=Object.fromEntries((config.results||[]).map(x=>[x.key,Number(x.value)]));
      const progress=await env.DB.prepare("SELECT COALESCE(SUM(turnover),0) AS turnover FROM referrals WHERE referrer_user_id=?").bind(user.id).first();
      const claimed=await env.DB.prepare("SELECT milestone FROM referral_milestone_claims WHERE user_id=?").bind(user.id).all();
      const claimedSet=new Set((claimed.results||[]).map(x=>Number(x.milestone)));
      const qualified=Number(stats?.qualified||0);
      const milestoneTiers=[{milestone:3,amount:30},{milestone:7,amount:40},{milestone:12,amount:50},{milestone:20,amount:100},{milestone:50,amount:300},{milestone:100,amount:500},{milestone:200,amount:1000},{milestone:500,amount:3000},{milestone:1000,amount:5000}];
      const milestones=milestoneTiers.map(x=>({...x,claimed:claimedSet.has(x.milestone),available:qualified>=x.milestone}));
      return json({code,total:Number(stats?.total||0),qualified,earned:Number(rewards?.total||0),turnover:Number(progress?.turnover||0),threshold:values.referral_threshold||200,turnoverThreshold:values.referral_turnover_threshold||3000,bonus:values.referral_bonus||108,milestones});
    }
    if (p === "/api/referral/records" && method === "GET") {
      if (!user) return json({ error: "লগইন করুন" }, 401);
      await ensureSchemaOnce('referral', ensureReferralSchema, env);
      const type=String(url.searchParams.get("type")||"invitation").toLowerCase();
      const start=String(url.searchParams.get("start")||"").slice(0,10);
      const end=String(url.searchParams.get("end")||"").slice(0,10);
      if ((start && !/^\d{4}-\d{2}-\d{2}$/.test(start)) || (end && !/^\d{4}-\d{2}-\d{2}$/.test(end))) return json({error:"সঠিক তারিখ নির্বাচন করুন"},400);
      let rows=[];
      if(type==="invitation"){
        const clauses=["r.referrer_user_id=?","r.reward_paid=1"],args=[user.id];
        if(start){clauses.push("date(r.created_at)>=date(?)");args.push(start);}
        if(end){clauses.push("date(r.created_at)<=date(?)");args.push(end);}
        const result=await env.DB.prepare("SELECT r.created_at,u.username,CAST((SELECT value FROM settings WHERE key='referral_bonus') AS INTEGER) AS amount FROM referrals r JOIN users u ON u.id=r.referred_user_id WHERE "+clauses.join(" AND ")+" ORDER BY r.created_at DESC LIMIT 200").bind(...args).all();
        rows=result.results||[];
      } else if(type==="achievement"){
        const clauses=["c.user_id=?"],args=[user.id];
        if(start){clauses.push("date(c.claimed_at)>=date(?)");args.push(start);}
        if(end){clauses.push("date(c.claimed_at)<=date(?)");args.push(end);}
        const result=await env.DB.prepare("SELECT c.claimed_at AS created_at,'Milestone '||c.milestone AS username,c.amount FROM referral_milestone_claims c WHERE "+clauses.join(" AND ")+" ORDER BY c.claimed_at DESC LIMIT 200").bind(...args).all();
        rows=result.results||[];
      } else if(type==="betting"){
        await ensureSchemaOnce("rebate",ensureRebateSchema,env);
        const clauses=["user_id=?"],args=[user.id];
        if(start){clauses.push("date(created_at)>=date(?)");args.push(start);}
        if(end){clauses.push("date(created_at)<=date(?)");args.push(end);}
        const result=await env.DB.prepare("SELECT created_at,'Betting Rebate' AS username,amount_paisa/100.0 AS amount FROM rebate_claims WHERE "+clauses.join(" AND ")+" ORDER BY created_at DESC LIMIT 200").bind(...args).all();
        rows=result.results||[];
      }
      return json({rows,total:rows.reduce((sum,row)=>sum+Number(row.amount||0),0)});
    }
    if (p === "/api/referral/invited" && method === "GET") {
      if (!user) return json({ error: "লগইন করুন" }, 401);
      await ensureSchemaOnce('referral', ensureReferralSchema, env);
      const status=String(url.searchParams.get("status")||"all").toLowerCase();
      const start=String(url.searchParams.get("start")||"").slice(0,10),end=String(url.searchParams.get("end")||"").slice(0,10);
      const clauses=["r.referrer_user_id=?"],args=[user.id];
      if(status==="qualified")clauses.push("r.reward_paid=1");else if(status==="unqualified")clauses.push("r.reward_paid=0");
      if(start){if(!/^\d{4}-\d{2}-\d{2}$/.test(start))return json({error:"সঠিক তারিখ নির্বাচন করুন"},400);clauses.push("date(r.created_at)>=date(?)");args.push(start);}
      if(end){if(!/^\d{4}-\d{2}-\d{2}$/.test(end))return json({error:"সঠিক তারিখ নির্বাচন করুন"},400);clauses.push("date(r.created_at)<=date(?)");args.push(end);}
      const result=await env.DB.prepare("SELECT r.created_at,u.username,r.reward_paid,r.turnover FROM referrals r JOIN users u ON u.id=r.referred_user_id WHERE "+clauses.join(" AND ")+" ORDER BY r.created_at DESC LIMIT 200").bind(...args).all();
      const month=await env.DB.prepare("SELECT COUNT(*) AS count FROM referrals WHERE referrer_user_id=? AND strftime('%Y-%m',created_at,'+6 hours')=strftime('%Y-%m','now','+6 hours')").bind(user.id).first();
      return json({rows:result.results||[],currentMonth:Number(month?.count||0)});
    }
    if (p === "/api/referral/claim" && method === "POST") {
      if (!user) return json({ error: "লগইন করুন" }, 401);
      await ensureSchemaOnce('referral', ensureReferralSchema, env);
      const body=await req.json(),milestone=Number(body.milestone);
      const milestoneAmounts={3:30,7:40,12:50,20:100,50:300,100:500,200:1000,500:3000,1000:5000};
      if(!Object.prototype.hasOwnProperty.call(milestoneAmounts,String(milestone)))return json({error:"সঠিক বোনাস ধাপ নির্বাচন করুন"},400);
      const amount=milestoneAmounts[milestone];
      const result=await env.DB.batch([
        env.DB.prepare("INSERT OR IGNORE INTO referral_milestone_claims(user_id,milestone,amount) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM referrals WHERE referrer_user_id=? AND reward_paid=1)>=?").bind(user.id,milestone,amount,user.id,milestone),
        env.DB.prepare("UPDATE users SET balance=balance+? WHERE id=? AND changes()=1").bind(amount,user.id),
        env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) SELECT lower(hex(randomblob(16))),?, 'referral_milestone_bonus', ?, balance, ? FROM users WHERE id=? AND changes()=1").bind(user.id,amount,"Referral milestone "+milestone+" bonus",user.id)
      ]);
      const claimed=await env.DB.prepare("SELECT amount FROM referral_milestone_claims WHERE user_id=? AND milestone=?").bind(user.id,milestone).first();
      if(!claimed)return json({error:"এই বোনাস পাওয়ার জন্য আরও সফল রেফার প্রয়োজন"},400);
      const inserted=Number(result?.[0]?.meta?.changes||0)===1;
      if(inserted) await createInternalMessage(env,user.id,"রেফারেল বোনাস পেয়েছেন",milestone+" জন সফল রেফারের জন্য "+Number(claimed.amount)+" টাকা বোনাস যোগ হয়েছে।","bonus","referral-milestone-"+milestone+"-"+user.id);
      return json({ok:true,claimed:inserted,amount:Number(claimed.amount),message:inserted?"বোনাস সফলভাবে যোগ হয়েছে":"এই বোনাস আগেই ক্লেইম করা হয়েছে"});
    }
    if (p === "/api/admin/referral-settings" && method === "GET") {
      if (!await admin()) return json({error:"Admin access প্রয়োজন"},403);
      await ensureSchemaOnce('referral', ensureReferralSchema, env);
      const rows=await env.DB.prepare("SELECT key,value FROM settings WHERE key IN ('referral_threshold','referral_turnover_threshold','referral_bonus')").all();
      const values=Object.fromEntries((rows.results||[]).map(x=>[x.key,Number(x.value)]));
      return json({threshold:values.referral_threshold||200,turnoverThreshold:values.referral_turnover_threshold||3000,bonus:values.referral_bonus||108});
    }
    if (p === "/api/admin/referral-settings" && method === "POST") {
      if (!await admin()) return json({error:"Admin access প্রয়োজন"},403);
      await ensureSchemaOnce('referral', ensureReferralSchema, env);
      const body=await req.json(),threshold=Number(body.threshold),turnoverThreshold=Number(body.turnoverThreshold),bonus=Number(body.bonus);
      if(!Number.isSafeInteger(threshold)||threshold<1||threshold>1000000||!Number.isSafeInteger(turnoverThreshold)||turnoverThreshold<1||turnoverThreshold>100000000||!Number.isSafeInteger(bonus)||bonus<1||bonus>1000000)return json({error:"সঠিক পূর্ণসংখ্যার পরিমাণ দিন"},400);
      await env.DB.batch([
        env.DB.prepare("INSERT INTO settings(key,value) VALUES('referral_threshold',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(threshold)),
        env.DB.prepare("INSERT INTO settings(key,value) VALUES('referral_turnover_threshold',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(turnoverThreshold)),
        env.DB.prepare("INSERT INTO settings(key,value) VALUES('referral_bonus',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(bonus))
      ]);
      return json({ok:true,threshold,turnoverThreshold,bonus});
    }

    if (p === "/api/demo-deposits" && method === "GET" && user) {
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS demo_deposits (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,method TEXT NOT NULL,amount INTEGER NOT NULL,demo_reference TEXT NOT NULL,deposit_serial TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      try { await env.DB.prepare("ALTER TABLE demo_deposits ADD COLUMN payment_channel TEXT NOT NULL DEFAULT ''").run(); } catch (_) {}
      for (const col of ["deposit_serial TEXT NOT NULL DEFAULT ''","received_amount REAL NOT NULL DEFAULT 0","handling_fee REAL NOT NULL DEFAULT 0","bonus_amount REAL NOT NULL DEFAULT 0","received_time TEXT","promotions TEXT NOT NULL DEFAULT ''","remarks TEXT NOT NULL DEFAULT ''","wallet_number TEXT NOT NULL DEFAULT ''","bonus_offer_id TEXT NOT NULL DEFAULT ''"]) { try { await env.DB.prepare("ALTER TABLE demo_deposits ADD COLUMN "+col).run(); } catch (_) {} }
      const missingSerials = await env.DB.prepare("SELECT id FROM demo_deposits WHERE user_id=? AND (deposit_serial IS NULL OR deposit_serial='') ORDER BY created_at DESC LIMIT 30").bind(user.id).all();
      for (const row of (missingSerials.results || [])) {
        let serial = "";
        for (let attempt=0; attempt<8; attempt++) {
          const bytes=crypto.getRandomValues(new Uint32Array(2));
          const value=(BigInt(bytes[0])<<32n)|BigInt(bytes[1]);
          const candidate=(1000000000000000n+(value%9000000000000000n)).toString();
          const exists=await env.DB.prepare("SELECT id FROM demo_deposits WHERE deposit_serial=? LIMIT 1").bind(candidate).first();
          if(!exists){serial=candidate;break;}
        }
        if(!serial) throw new Error("Deposit serial তৈরি করা যায়নি");
        await env.DB.prepare("UPDATE demo_deposits SET deposit_serial=? WHERE id=? AND (deposit_serial IS NULL OR deposit_serial='')").bind(serial,row.id).run();
      }
      const rows = await env.DB.prepare("SELECT id,deposit_serial,method,amount,payment_channel,status,created_at,CASE WHEN status='accepted' THEN received_amount ELSE NULL END AS received_amount,CASE WHEN status='accepted' THEN handling_fee ELSE NULL END AS handling_fee,CASE WHEN status='accepted' THEN bonus_amount ELSE NULL END AS bonus_amount,CASE WHEN status='accepted' THEN received_time ELSE NULL END AS received_time,CASE WHEN status='accepted' THEN promotions ELSE NULL END AS promotions,CASE WHEN status='accepted' THEN remarks ELSE NULL END AS remarks FROM demo_deposits WHERE user_id=? ORDER BY created_at DESC LIMIT 30").bind(user.id).all();
      return json({ requests: rows.results || [] });
    }

    if (p === "/api/demo-deposits" && method === "POST") {
      if (!user) return json({ error: "লগইন করুন" }, 401);
      const body = await req.json();
      const methodName = String(body.method || "");
      const amount = Number(body.amount);
      const ref = String(body.demo_reference || "");
      const trxPattern = methodName.toLowerCase().includes("bkash") ? /^[A-Z0-9_-]{10}$/ : methodName.toLowerCase().includes("nagad") ? /^[A-Z0-9_-]{8}$/ : /^[A-Z0-9_-]{3,80}$/;
      if (!["bKash", "Nagad", "Rocket", "Nagad Send Money", "Nagad VIP Cash Out", "bKash VIP Cash Out", "bKash Send Money", "USDT-TRC20"].includes(methodName) || !Number.isSafeInteger(amount) || amount < 1 || amount > 1000000 || !trxPattern.test(ref)) {
        return json({ error: "সঠিক ডিপজিট তথ্য দিন" }, 400);
      }
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS demo_deposits (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,method TEXT NOT NULL,amount INTEGER NOT NULL,demo_reference TEXT NOT NULL,deposit_serial TEXT NOT NULL DEFAULT '',payment_channel TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      try { await env.DB.prepare("ALTER TABLE demo_deposits ADD COLUMN deposit_serial TEXT NOT NULL DEFAULT ''").run(); } catch (_) {}
      try { await env.DB.prepare("ALTER TABLE demo_deposits ADD COLUMN payment_channel TEXT NOT NULL DEFAULT ''").run(); } catch (_) {}
      for (const col of ["received_amount REAL NOT NULL DEFAULT 0","handling_fee REAL NOT NULL DEFAULT 0","bonus_amount REAL NOT NULL DEFAULT 0","received_time TEXT","promotions TEXT NOT NULL DEFAULT ''","remarks TEXT NOT NULL DEFAULT ''","wallet_number TEXT NOT NULL DEFAULT ''","bonus_offer_id TEXT NOT NULL DEFAULT ''"]) { try { await env.DB.prepare("ALTER TABLE demo_deposits ADD COLUMN "+col).run(); } catch (_) {} }
      const channel = String(body.channel || "").slice(0,100);
      const walletNumber = String(body.wallet_number || "").replace(/[^0-9A-Za-z+_-]/g,"").slice(0,40);
      const bonusOfferId = String(body.bonus_offer_id || "").slice(0,80);
      if (!walletNumber) return json({error:"নির্বাচিত Wallet Number পাওয়া যায়নি"},400);
      if (bonusOfferId) {
        const bonusRow = await env.DB.prepare("SELECT value FROM settings WHERE key='deposit_bonus_settings'").first();
        let bonusConfig = {}; try { bonusConfig = JSON.parse(String(bonusRow?.value || "{}")); } catch (_) {}
        const offer = (Array.isArray(bonusConfig.offers)?bonusConfig.offers:[]).find(x=>x && x.id===bonusOfferId && x.enabled!==false);
        const minDeposit = Math.max(0,Number(offer?.minDeposit)||0);
        const maxDeposit = Math.max(minDeposit,Number(offer?.maxDeposit)||1000000000);
        if (bonusConfig.enabled!==true || !offer || amount<minDeposit || amount>maxDeposit) return json({error:"এই ডিপোজিটের জন্য বোনাসটি প্রযোজ্য নয়"},400);
        const usage = await env.DB.prepare("SELECT COUNT(*) AS total FROM demo_deposits WHERE user_id=? AND bonus_offer_id=? AND status='accepted'").bind(user.id,bonusOfferId).first();
        if (Number(usage?.total||0)>=1) return json({error:"এই বোনাসটি আপনি ইতিমধ্যে একবার নিয়েছেন"},400);
      }
      const duplicate = await env.DB.prepare("SELECT id FROM demo_deposits WHERE lower(trim(demo_reference))=lower(trim(?)) LIMIT 1").bind(ref).first();
      if (duplicate) return json({ error: "এই TrxID নম্বরটি আগে জমা দেওয়া হয়েছে। অন্য TrxID দিন।" }, 409);
      let depositSerial = "";
      for (let attempt=0; attempt<8; attempt++) {
        const bytes=crypto.getRandomValues(new Uint32Array(2));
        const value=(BigInt(bytes[0])<<32n)|BigInt(bytes[1]);
        const candidate=(1000000000000000n+(value%9000000000000000n)).toString();
        const exists=await env.DB.prepare("SELECT id FROM demo_deposits WHERE deposit_serial=? LIMIT 1").bind(candidate).first();
        if(!exists){depositSerial=candidate;break;}
      }
      if(!depositSerial) return json({error:"Deposit ID তৈরি করা যায়নি, আবার চেষ্টা করুন"},500);
      await env.DB.prepare("INSERT INTO demo_deposits(id,user_id,method,amount,demo_reference,deposit_serial,payment_channel,wallet_number,bonus_offer_id) VALUES(?,?,?,?,?,?,?,?,?)").bind(uid(), user.id, methodName, amount, ref, depositSerial, channel, walletNumber, bonusOfferId).run();
      let adminPushSent=0,adminPushFailed=0;
      try {
        await env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_push_subscriptions(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,endpoint TEXT NOT NULL UNIQUE,p256dh TEXT NOT NULL,auth TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
        if(env.VAPID_PUBLIC_KEY&&env.VAPID_PRIVATE_KEY){
          const admins=await env.DB.prepare("SELECT endpoint,p256dh,auth FROM admin_push_subscriptions").all();
          for(const target of (admins.results||[])){
            try{
              const result=await WebPush.send({
                subscription:{endpoint:target.endpoint,keys:{p256dh:target.p256dh,auth:target.auth}},
                payload:JSON.stringify({title:"নতুন Deposit Request",body:"নতুন ডিপজিট জমা হয়েছে · "+amount+" টাকা",url:"/admin.html",tag:"tk777-admin-deposit-"+uid()}),
                vapid:{subject:"mailto:dhmatelecom1@gmail.com",publicKey:env.VAPID_PUBLIC_KEY,privateKey:env.VAPID_PRIVATE_KEY},
                ttl:86400,urgency:"normal"
              });
              if(result.kind==="sent")adminPushSent++;
              else if(result.kind==="gone")await env.DB.prepare("DELETE FROM admin_push_subscriptions WHERE endpoint=?").bind(target.endpoint).run();
            }catch(error){adminPushFailed++;console.error("TK777 admin deposit push failed",error?.status||error?.message||"unknown");}
          }
        }
      } catch(error){console.error("TK777 admin deposit push setup failed",error?.message||"unknown");}
      return json({ ok: true, adminPushSent, adminPushFailed });
    }

    if (p === "/api/withdraw-turnover" && method === "GET") {
      if (!user) return json({ error: "লগইন করুন" }, 401);
      await ensureSchemaOnce("rebate", ensureRebateSchema, env);
      await applyMaturedDepositTurnover(env,user.id);
      const row = await env.DB.prepare("SELECT required_total,completed_total FROM deposit_turnovers WHERE user_id=?").bind(user.id).first();
      const bonus = await env.DB.prepare("SELECT required_turnover,completed_turnover FROM signup_bonus_turnovers WHERE user_id=?").bind(user.id).first();
      const depositRequired = Math.max(0, Number(row?.required_total || 0));
      const depositCompleted = Math.min(depositRequired, Math.max(0, Number(row?.completed_total || 0)));
      const bonusRequired = Math.max(0, Number(bonus?.required_turnover || 0));
      const bonusCompleted = Math.min(bonusRequired, Math.max(0, Number(bonus?.completed_turnover || 0)));
      const required = depositRequired + bonusRequired;
      const completed = depositCompleted + bonusCompleted;
      const remaining = Math.max(0, required - completed);
      return json({
        gameType: "General",
        required: Number(required.toFixed(2)),
        completed: Number(completed.toFixed(2)),
        remaining: Number(remaining.toFixed(2)),
        isComplete: remaining <= 0.009
      });
    }

    if (p === "/api/withdraw-requests" && method === "GET" && user) {
      await ensureSchemaOnce("withdrawal-requests", ensureWithdrawalRequestSchema, env);
      const rows = await env.DB.prepare("SELECT id,method,amount,wallet_number,withdrawal_number,status,reject_reason,created_at FROM demo_withdrawals WHERE user_id=? ORDER BY created_at DESC LIMIT 30").bind(user.id).all();
      return json({ requests: rows.results || [] });
    }

    if (p === "/api/withdraw-requests" && method === "POST") {
      if (!user) return json({ error: "লগইন করুন" }, 401);
      const firstDepositGateRow = await env.DB.prepare("SELECT value FROM settings WHERE key=?").bind("first_deposit_withdraw_gate").first();
      let firstDepositGate = { enabled: true, message: "উইথড্র করার জন্য প্রথমে ১ টি ডিপজিট সম্পুর্ন করুন" };
      try { if (firstDepositGateRow?.value) firstDepositGate = { ...firstDepositGate, ...JSON.parse(firstDepositGateRow.value) }; } catch (_) {}
      if (firstDepositGate.enabled !== false) {
        const approvedDeposit = await env.DB.prepare("SELECT COUNT(*) AS total FROM tk_transactions WHERE user_id=? AND type='deposit'").bind(user.id).first();
        if (Number(approvedDeposit?.total || 0) < 1) return json({ error: String(firstDepositGate.message || "উইথড্র করার জন্য প্রথমে ১ টি ডিপজিট সম্পুর্ন করুন") }, 400);
      }
      const body = await req.json();
      const methodName = String(body.method || "").replace(/^Demo\s+/i, "");
      const amount = Number(body.amount);
      const walletNumber=String(body.walletNumber||"").replace(/\D/g,"");
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS bank_accounts (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,slot INTEGER NOT NULL,method TEXT NOT NULL,number TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,slot))").run();
      const savedAccount=await env.DB.prepare("SELECT number FROM bank_accounts WHERE user_id=? AND method=? AND number=? LIMIT 1").bind(user.id,methodName,walletNumber).first();
      if(!savedAccount)return json({error:"Bank Account থেকে সঠিক সংরক্ষিত নম্বর নির্বাচন করুন"},400);
      await env.DB.prepare("ALTER TABLE users ADD COLUMN withdraw_password_hash TEXT NOT NULL DEFAULT ''").run().catch(() => {});
      await env.DB.prepare("ALTER TABLE users ADD COLUMN withdraw_password_salt TEXT NOT NULL DEFAULT ''").run().catch(() => {});
      await env.DB.prepare("ALTER TABLE users ADD COLUMN withdraw_password_attempts INTEGER NOT NULL DEFAULT 0").run().catch(() => {});
      await env.DB.prepare("ALTER TABLE users ADD COLUMN withdraw_password_locked_until INTEGER NOT NULL DEFAULT 0").run().catch(() => {});
      const passRow=await env.DB.prepare("SELECT withdraw_password_hash,withdraw_password_salt,withdraw_password_attempts,withdraw_password_locked_until FROM users WHERE id=?").bind(user.id).first();
      if(!passRow?.withdraw_password_hash)return json({error:"আগে উইথড্র পাসওয়ার্ড সেট করুন"},400);
      if(Number(passRow.withdraw_password_locked_until||0)>Date.now())return json({error:"অনেকবার ভুল পাসওয়ার্ড দেওয়া হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।"},429);
      const withdrawPassword=String(body.withdrawPassword||"");
      if(!/^\d{6,50}$/.test(withdrawPassword))return json({error:"নিম্ন ৬ টি পাসওয়ার্ড দিন"},400);
      const candidateHash=await passHash(withdrawPassword,String(passRow.withdraw_password_salt||""));
      if(candidateHash!==String(passRow.withdraw_password_hash)){
        await env.DB.prepare("UPDATE users SET withdraw_password_attempts=withdraw_password_attempts+1,withdraw_password_locked_until=CASE WHEN withdraw_password_attempts+1>=5 THEN ? ELSE withdraw_password_locked_until END WHERE id=?").bind(Date.now()+15*60*1000,user.id).run();
        return json({error:"উইথড্র পাসওয়ার্ড সঠিক নয়।"},401);
      }
      await env.DB.prepare("UPDATE users SET withdraw_password_attempts=0,withdraw_password_locked_until=0 WHERE id=?").bind(user.id).run();
      if (!["bKash", "Nagad", "Rocket"].includes(methodName) || !Number.isSafeInteger(amount) || amount < 1 || amount > 10000000) {
        return json({ error: "সঠিক Withdrawal তথ্য দিন" }, 400);
      }
      const methodKey=methodName==='bKash'?'bkash':methodName==='Nagad'?'nagad':'rocket';
      const minWithdrawSetting = await env.DB.prepare("SELECT value FROM settings WHERE key=?").bind("minimum_withdraw_amount_"+methodKey).first();
      const legacyMinWithdrawSetting = await env.DB.prepare("SELECT value FROM settings WHERE key='minimum_withdraw_amount'").first();
      const minimumWithdrawAmount = Math.max(1,Math.min(10000000,Number(minWithdrawSetting?.value)||Number(legacyMinWithdrawSetting?.value)||100));
      if (amount < minimumWithdrawAmount) return json({error:"সর্বনিম্ন Withdrawal Amount "+minimumWithdrawAmount+" টাকা।"} ,400);
      await ensureSchemaOnce("rebate", ensureRebateSchema, env);
      await applyMaturedDepositTurnover(env,user.id);
      const turnover=await env.DB.prepare("SELECT required_total,completed_total FROM deposit_turnovers WHERE user_id=?").bind(user.id).first();
      const bonusTurnover=await env.DB.prepare("SELECT required_turnover,completed_turnover FROM signup_bonus_turnovers WHERE user_id=?").bind(user.id).first();
      const depositRemaining=Math.max(0,Number(turnover?.required_total||0)-Number(turnover?.completed_total||0));
      const bonusRemaining=Math.max(0,Number(bonusTurnover?.required_turnover||0)-Number(bonusTurnover?.completed_turnover||0));
      const turnoverRemaining=depositRemaining+bonusRemaining;
      if(turnoverRemaining>0.009){
        const message=bonusRemaining>0.009
          ? "নতুন প্লেয়ার বোনাসের টার্নওভার সম্পন্ন হয়নি। বাকি "+bonusRemaining.toFixed(2)+" টাকা।"
          : "ডিপোজিট টার্নওভার সম্পন্ন হয়নি। বাকি "+depositRemaining.toFixed(2)+" টাকা।";
        return json({error:message,turnoverRemaining,bonusRemaining,depositRemaining},400);
      }
      await ensureSchemaOnce("withdrawal-requests", ensureWithdrawalRequestSchema, env);
      const requestId = uid();
      const withdrawalNumber = await generateWithdrawalNumber(env);
      const reserved = await env.DB.batch([
        env.DB.prepare("UPDATE users SET balance=balance-? WHERE id=? AND balance>=? AND NOT EXISTS (SELECT 1 FROM demo_withdrawals WHERE user_id=? AND status='pending')").bind(amount, user.id, amount, user.id),
        env.DB.prepare("INSERT INTO demo_withdrawals(id,user_id,method,amount,wallet_number,withdrawal_number,status,coin_reserved) SELECT ?,?,?,?,?,?, 'pending',1 WHERE changes()=1").bind(requestId, user.id, methodName, amount, walletNumber, withdrawalNumber),
        env.DB.prepare("SELECT changes() AS inserted")
      ]);
      const insertedRequest = await env.DB.prepare("SELECT id FROM demo_withdrawals WHERE id=? AND user_id=? AND status='pending' LIMIT 1").bind(requestId, user.id).first();
      if (!insertedRequest) {
        const pending = await env.DB.prepare("SELECT id FROM demo_withdrawals WHERE user_id=? AND status='pending' LIMIT 1").bind(user.id).first();
        if (pending) return json({ error: "আপনার একটি Withdrawal Request এখনো Pending আছে" }, 409);
        return json({ error: "পর্যাপ্ত কয়েন নেই" }, 400);
      }
      const after = await env.DB.prepare("SELECT balance FROM users WHERE id=?").bind(user.id).first();
      await env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) VALUES(?,?,?,?,?,?)").bind(uid(), user.id, "withdrawal_hold", -amount, after.balance, "Coin reserved on withdrawal request").run();
      await sendAdminPush(env, "নতুন Withdrawal Request", "নতুন উইথড্র রিকোয়েস্ট · " + String(user.username || "User") + " · " + amount + " টাকা", "tk777-admin-withdraw-" + requestId);
      return json({ ok: true, balance: after.balance, withdrawal_number: withdrawalNumber });
    }

    if (p === "/api/coin-requests" && method === "GET" && user) {
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS coin_requests (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,amount INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,reviewed_at TEXT,reviewed_by TEXT)").run();
      const rows = await env.DB.prepare("SELECT id,amount,status,created_at FROM coin_requests WHERE user_id=? ORDER BY created_at DESC LIMIT 30").bind(user.id).all();
      return json({ requests: rows.results || [] });
    }

    if (p === "/api/coin-requests" && method === "POST") {
      if (!user) return json({ error: "লগইন করুন" }, 401);
      const body = await req.json();
      const amount = Number(body.amount);
      if (![100, 200, 300, 500, 1000].includes(amount)) {
        return json({ error: "সঠিক কয়েন পরিমাণ নির্বাচন করুন" }, 400);
      }
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS coin_requests (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,amount INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,reviewed_at TEXT,reviewed_by TEXT)").run();
      const pending = await env.DB.prepare("SELECT id FROM coin_requests WHERE user_id=? AND status='pending' LIMIT 1").bind(user.id).first();
      if (pending) return json({ error: "আপনার একটি Request এখনো Pending আছে" }, 409);
      await env.DB.prepare("INSERT INTO coin_requests(id,user_id,amount,status) VALUES(?,?,?,'pending')").bind(uid(), user.id, amount).run();
      return json({ ok: true });
    }


    if (p === "/api/admin/withdrawal-accounts" && method === "GET") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      const q=String(url.searchParams.get("q")||"").replace(/\D/g,"").slice(0,20);
      if(q.length<3)return json({error:"কমপক্ষে ৩টি সংখ্যা দিয়ে ইউজার সার্চ করুন"},400);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS bank_accounts (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,slot INTEGER NOT NULL,method TEXT NOT NULL,number TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,slot))").run();
      const rows=await env.DB.prepare("SELECT u.id AS user_id,u.username,u.email,u.username AS phone,b.id,b.method,b.number,b.created_at FROM users u LEFT JOIN bank_accounts b ON b.user_id=u.id WHERE u.username LIKE ? OR u.email LIKE ? ORDER BY u.created_at DESC,b.slot ASC LIMIT 200").bind("%"+q+"%","%"+q+"%").all();
      const grouped=new Map();
      for(const row of rows.results||[]){
        if(!grouped.has(row.user_id))grouped.set(row.user_id,{id:row.user_id,username:row.username,phone:row.phone,accounts:[]});
        if(row.id)grouped.get(row.user_id).accounts.push({id:row.id,method:row.method,number:row.number,created_at:row.created_at});
      }
      return json({users:Array.from(grouped.values())});
    }
    if (p === "/api/admin/withdrawal-accounts" && method === "POST") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      const body=await req.json(),id=String(body.id||"").trim();
      if(!id||id.length>128)return json({error:"সঠিক Wallet ID প্রয়োজন"},400);
      const result=await env.DB.prepare("DELETE FROM bank_accounts WHERE id=?").bind(id).run();
      if(!result.meta?.changes)return json({error:"নাম্বারটি পাওয়া যায়নি বা আগে ডিলেট হয়েছে"},404);
      return json({ok:true});
    }

    if (p === "/api/bank-accounts" && method === "GET") {
      if (!user) return json({ error: "লগইন করুন" }, 401);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS bank_accounts (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,slot INTEGER NOT NULL,method TEXT NOT NULL,number TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,slot))").run();
      const rows=await env.DB.prepare("SELECT method,number,slot,created_at FROM bank_accounts WHERE user_id=? ORDER BY slot ASC").bind(user.id).all();
      return json({accounts:rows.results||[]});
    }
    if (p === "/api/bank-accounts" && method === "POST") {
      if (!user) return json({ error: "লগইন করুন" }, 401);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS bank_accounts (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,slot INTEGER NOT NULL,method TEXT NOT NULL,number TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,slot))").run();
      const body=await req.json(),methodName=String(body.method||""),number=String(body.number||"").replace(/\D/g,"");
      if(!["bKash","Nagad","Rocket"].includes(methodName)||!/^01[3-9]\d{8}$/.test(number))return json({error:"সঠিক ১১ সংখ্যার বাংলাদেশি নম্বর দিন"},400);
      const duplicateWallet=await env.DB.prepare("SELECT 1 AS found FROM bank_accounts WHERE number=? AND method=? LIMIT 1").bind(number,methodName).first();
      if(duplicateWallet)return json({error:"এই নাম্বারটি এই ওয়ালেটে আগে থেকেই যুক্ত আছে। অন্য ওয়ালেট পদ্ধতি ব্যবহার করুন।"},409);
      const result=await env.DB.prepare("INSERT INTO bank_accounts(id,user_id,slot,method,number) SELECT ?,?,COALESCE(MAX(slot),0)+1,?,? FROM bank_accounts WHERE user_id=? AND NOT EXISTS (SELECT 1 FROM bank_accounts WHERE number=? AND method=?) HAVING COUNT(*)<5").bind(uid(),user.id,methodName,number,user.id,number,methodName).run();
      if(!result.meta?.changes){
        const duplicateAfterCheck=await env.DB.prepare("SELECT 1 AS found FROM bank_accounts WHERE number=? AND method=? LIMIT 1").bind(number,methodName).first();
        if(duplicateAfterCheck)return json({error:"এই নাম্বারটি এই ওয়ালেটে আগে থেকেই যুক্ত আছে। অন্য ওয়ালেট পদ্ধতি ব্যবহার করুন।"},409);
        return json({error:"সর্বোচ্চ ৫টি নাম্বার যোগ করা যাবে। নতুন নাম্বার যোগ করতে একটি পুরোনো নাম্বার ডিলিট করুন।"},400);
      }
      const rows=await env.DB.prepare("SELECT method,number,slot,created_at FROM bank_accounts WHERE user_id=? ORDER BY slot ASC").bind(user.id).all();
      return json({ok:true,accounts:rows.results||[]});
    }

    if (p === "/api/me") {
      if (!user) return json({ error: "লগইন করুন" }, 401);
      const successfulDeposit = await env.DB.prepare(
        "SELECT 1 AS found FROM tk_transactions WHERE user_id=? AND type='deposit' AND status='completed' LIMIT 1"
      ).bind(user.id).first();
      return json({ user: { ...user, has_successful_deposit: !!successfulDeposit } });
    }
    if (p === "/api/account/profile" && user && method === "GET") {
      for (const [c,d] of [["display_name","TEXT NOT NULL DEFAULT ''"],["gmail","TEXT NOT NULL DEFAULT ''"],["last_login_at","TEXT NOT NULL DEFAULT ''"],["last_login_device","TEXT NOT NULL DEFAULT ''"]]) await env.DB.prepare("ALTER TABLE users ADD COLUMN "+c+" "+d).run().catch(()=>{});
      const userColumns=await env.DB.prepare("PRAGMA table_info(users)").all();
      const userColumnNames=new Set((userColumns.results||[]).map(x=>x.name));
      const nameColumn=userColumnNames.has("name")?"name":(userColumnNames.has("nickname")?"nickname":"''");
      const displayExpr=userColumnNames.has("display_name")?"NULLIF(display_name,'')":"NULL";
      const gmailExpr=userColumnNames.has("gmail")?"gmail":"''";
      const createdExpr=userColumnNames.has("created_at")?"NULLIF(created_at,'')":"NULL";
      const lastLoginExpr=userColumnNames.has("last_login_at")?"last_login_at":"''";
      const lastDeviceExpr=userColumnNames.has("last_login_device")?"last_login_device":"''";
      const profile=await env.DB.prepare("SELECT id,username,email,COALESCE("+displayExpr+",NULLIF("+nameColumn+",''),'') AS display_name,"+gmailExpr+" AS gmail,"+createdExpr+" AS created_at,role,"+lastLoginExpr+" AS last_login_at,"+lastDeviceExpr+" AS last_login_device FROM users WHERE id=?").bind(user.id).first();
      const [allTotals,monthTotals,depositTotals,rawVip]=await Promise.all([
        env.DB.prepare("SELECT COALESCE((SELECT SUM(bet_amount) FROM game_rounds WHERE user_id=?),0)+COALESCE((SELECT SUM(bet_amount) FROM crash_rounds WHERE user_id=?),0) AS turnover").bind(user.id,user.id).first().catch(()=>({turnover:0})),
        env.DB.prepare("SELECT COALESCE((SELECT SUM(bet_amount) FROM game_rounds WHERE user_id=? AND created_at>=strftime('%Y-%m-01 00:00:00','now','+6 hours','start of month','-6 hours') AND created_at<strftime('%Y-%m-01 00:00:00','now','+6 hours','start of month','+1 month','-6 hours')),0)+COALESCE((SELECT SUM(bet_amount) FROM crash_rounds WHERE user_id=? AND created_at>=strftime('%Y-%m-01 00:00:00','now','+6 hours','start of month','-6 hours') AND created_at<strftime('%Y-%m-01 00:00:00','now','+6 hours','start of month','+1 month','-6 hours')),0) AS turnover").bind(user.id,user.id).first().catch(()=>({turnover:0})),
        env.DB.prepare("SELECT COALESCE(SUM(amount),0) AS deposits FROM tk_transactions WHERE user_id=? AND type='deposit' AND status='completed' AND strftime('%Y-%m',created_at,'+6 hours')=strftime('%Y-%m','now','+6 hours')").bind(user.id).first().catch(()=>({deposits:0})),
        env.DB.prepare("SELECT value FROM settings WHERE key='vip_tiers'").first().catch(()=>null)
      ]);
      const defaults=[{level:1,name:"Silver",deposit:50000,turnover:0},{level:2,name:"Gold",deposit:150000,turnover:0},{level:3,name:"Platinum",deposit:500000,turnover:0},{level:4,name:"Diamond",deposit:2000000,turnover:0}];
      let tiers=defaults;try{const parsed=JSON.parse(String(rawVip?.value||""));if(Array.isArray(parsed)&&parsed.length===4)tiers=parsed;}catch{}
      const deposits=Number(depositTotals?.deposits||0),monthlyTurnover=Number(monthTotals?.turnover||0);
      let vipLevel=0;for(const tier of tiers){if(Number(tier.deposit)>0&&Number(tier.turnover)>0&&deposits>=Number(tier.deposit)&&monthlyTurnover>=Number(tier.turnover))vipLevel=Number(tier.level);}
      const nextTier=tiers.find(t=>Number(t.level)===vipLevel+1)||null,gmail=String(profile?.gmail||"");
      return json({profile:{user_id:profile?.id||"",phone:profile?.username||"",email:profile?.email||"",display_name:profile?.display_name||"",created_at:profile?.created_at||"",gmail_masked:gmail?gmail.slice(0,3)+"******":"",account_status:profile?"Active":"",last_login:profile?.last_login_at||"",last_login_device:profile?.last_login_device||"",turnover:Number(allTotals?.turnover||0),monthly_turnover:monthlyTurnover,monthly_deposit:deposits,vip_level:vipLevel,vip_tiers:tiers,next_vip:nextTier}});
    }
    if (p === "/api/security/profile" && user && method === "GET") {
      for (const [c,d] of [["display_name","TEXT NOT NULL DEFAULT ''"],["whatsapp_number","TEXT NOT NULL DEFAULT ''"],["facebook_url","TEXT NOT NULL DEFAULT ''"],["gmail","TEXT NOT NULL DEFAULT ''"]]) await env.DB.prepare("ALTER TABLE users ADD COLUMN "+c+" "+d).run().catch(()=>{});
      const profile=await env.DB.prepare("SELECT display_name,whatsapp_number,facebook_url,gmail FROM users WHERE id=?").bind(user.id).first();
      const contactsSaved=!!(profile?.whatsapp_number&&profile?.facebook_url&&profile?.gmail);
      if(contactsSaved)profile.gmail_masked=String(profile.gmail).slice(0,3)+"******";
      delete profile.gmail;
      return json({profile:profile||{},contactsSaved});
    }
    if (p === "/api/security/profile" && user && method === "POST") {
      for (const [c,d] of [["display_name","TEXT NOT NULL DEFAULT ''"],["whatsapp_number","TEXT NOT NULL DEFAULT ''"],["facebook_url","TEXT NOT NULL DEFAULT ''"],["gmail","TEXT NOT NULL DEFAULT ''"]]) await env.DB.prepare("ALTER TABLE users ADD COLUMN "+c+" "+d).run().catch(()=>{});
      const b=await req.json(),n=String(b.displayName||"").trim().slice(0,60),w=String(b.whatsapp||"").trim(),f=String(b.facebook||"").trim(),g=String(b.gmail||"").trim();
      const old=await env.DB.prepare("SELECT display_name,whatsapp_number,facebook_url,gmail FROM users WHERE id=?").bind(user.id).first();
      if(n&&n.length<2)return json({error:"নাম কমপক্ষে ২ অক্ষরের হতে হবে"},400);
      if(w&&(w.length<8||w.length>20))return json({error:"সঠিক WhatsApp নম্বর দিন"},400);
      if(f&&(!(f.startsWith("https://facebook.com/")||f.startsWith("https://www.facebook.com/")||f.startsWith("https://fb.com/"))||f.length>250))return json({error:"সঠিক Facebook https লিংক দিন"},400);
      if(g&&(!g.toLowerCase().endsWith("@gmail.com")||!g.includes("@")||g.length>254))return json({error:"সঠিক Gmail ঠিকানা দিন"},400);
      if(n&&old?.display_name&&n!==old.display_name)return json({error:"নাম একবার সেভ হলে নিজে পরিবর্তন করা যাবে না"},409);
      if(w||f||g){if(old?.whatsapp_number||old?.facebook_url||old?.gmail)return json({error:"যোগাযোগের তথ্য একবার সেভ হলে আর পরিবর্তন করা যাবে না"},409);if(!w||!f||!g)return json({error:"WhatsApp, Facebook লিংক ও Gmail—তিনটিই পূরণ করুন"},400);await env.DB.prepare("UPDATE users SET whatsapp_number=?,facebook_url=?,gmail=? WHERE id=?").bind(w,f,g,user.id).run();}
      if(n&&!old?.display_name)await env.DB.prepare("UPDATE users SET display_name=? WHERE id=?").bind(n,user.id).run();
      const profile=await env.DB.prepare("SELECT display_name,whatsapp_number,facebook_url FROM users WHERE id=?").bind(user.id).first();const fullGmail=old?.gmail||g;profile.gmail_masked=fullGmail?String(fullGmail).slice(0,3)+"******":"";
      return json({ok:true,profile});
    }
    if (p === "/api/security/password" && user && method === "POST") {
      const b=await req.json(),old=String(b.oldPassword||""),next=String(b.newPassword||"");if(!old||next.length<6||next.length>128)return json({error:"পুরোনো পাসওয়ার্ড ও ৬–১২৮ অক্ষরের নতুন পাসওয়ার্ড দিন"},400);
      const row=await env.DB.prepare("SELECT password_hash,password_salt FROM users WHERE id=?").bind(user.id).first();if(!row||await passHash(old,row.password_salt)!==row.password_hash)return json({error:"পুরোনো পাসওয়ার্ড সঠিক নয়"},401);
      const salt=uid(),ph=await passHash(next,salt);await env.DB.prepare("UPDATE users SET password_hash=?,password_salt=? WHERE id=?").bind(ph,salt,user.id).run();
      const t=(req.headers.get("Authorization")||"").replace(/^Bearer /,"");if(t)await env.DB.prepare("DELETE FROM sessions WHERE user_id=? AND token_hash!=?").bind(user.id,await hash(t)).run();return json({ok:true,message:"লগইন পাসওয়ার্ড পরিবর্তন হয়েছে।"});
    }
    if (p === "/api/security/withdraw-password" && user && method === "POST") {
      for (const [c,d] of [["withdraw_password_hash","TEXT NOT NULL DEFAULT ''"],["withdraw_password_salt","TEXT NOT NULL DEFAULT ''"],["withdraw_password_attempts","INTEGER NOT NULL DEFAULT 0"],["withdraw_password_locked_until","INTEGER NOT NULL DEFAULT 0"]]) await env.DB.prepare("ALTER TABLE users ADD COLUMN "+c+" "+d).run().catch(()=>{});
      const b=await req.json(),old=String(b.oldPassword||""),next=String(b.newPassword||"");if(!/^[0-9]{6,50}$/.test(old)||!/^[0-9]{6,50}$/.test(next))return json({error:"নিম্ন ৬ টি পাসওয়ার্ড দিন"},400);
      const row=await env.DB.prepare("SELECT withdraw_password_hash,withdraw_password_salt,withdraw_password_locked_until FROM users WHERE id=?").bind(user.id).first();if(!row?.withdraw_password_hash)return json({error:"আগে Withdrawal পেজ থেকে একটি উইথড্র পাসওয়ার্ড সেট করুন"},400);
      if(Number(row.withdraw_password_locked_until||0)>Date.now())return json({error:"অনেকবার ভুল হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।"},429);
      if(await passHash(old,String(row.withdraw_password_salt||""))!==String(row.withdraw_password_hash)){await env.DB.prepare("UPDATE users SET withdraw_password_attempts=withdraw_password_attempts+1,withdraw_password_locked_until=CASE WHEN withdraw_password_attempts+1>=5 THEN ? ELSE withdraw_password_locked_until END WHERE id=?").bind(Date.now()+15*60*1000,user.id).run();return json({error:"বর্তমান উইথড্র পাসওয়ার্ড সঠিক নয়"},401);}
      const salt=uid(),ph=await passHash(next,salt);await env.DB.prepare("UPDATE users SET withdraw_password_hash=?,withdraw_password_salt=?,withdraw_password_attempts=0,withdraw_password_locked_until=0 WHERE id=?").bind(ph,salt,user.id).run();return json({ok:true,message:"উইথড্র পাসওয়ার্ড পরিবর্তন হয়েছে।"});
    }

    if (p === "/api/wallet-number" && user && (method === "GET" || method === "POST")) {
      await env.DB.prepare("ALTER TABLE users ADD COLUMN wallet_number TEXT NOT NULL DEFAULT ''").run().catch(() => {});
      if(method === "GET"){
        const row=await env.DB.prepare("SELECT wallet_number FROM users WHERE id=?").bind(user.id).first();
        return json({walletNumber:String(row?.wallet_number||"")});
      }
      const body=await req.json(),walletNumber=String(body.walletNumber||"").trim();
      if(!/^[0-9+ -]{8,20}$/.test(walletNumber))return json({error:"সঠিক ওয়ালেট নম্বর লিখুন"},400);
      const saved=await env.DB.prepare("UPDATE users SET wallet_number=? WHERE id=? AND (wallet_number IS NULL OR wallet_number='')").bind(walletNumber,user.id).run();
      if(!saved.meta?.changes)return json({error:"নম্বর আগে থেকেই সেট করা আছে। পরিবর্তনের জন্য অ্যাডমিনের সাথে যোগাযোগ করুন।"},409);
      return json({ok:true,walletNumber});
    }
    if (p === "/api/withdraw-password/status" && user && method === "GET") {
      await env.DB.prepare("ALTER TABLE users ADD COLUMN withdraw_password_hash TEXT NOT NULL DEFAULT ''").run().catch(() => {});
      await env.DB.prepare("ALTER TABLE users ADD COLUMN withdraw_password_salt TEXT NOT NULL DEFAULT ''").run().catch(() => {});
      await env.DB.prepare("ALTER TABLE users ADD COLUMN withdraw_password_attempts INTEGER NOT NULL DEFAULT 0").run().catch(() => {});
      await env.DB.prepare("ALTER TABLE users ADD COLUMN withdraw_password_locked_until INTEGER NOT NULL DEFAULT 0").run().catch(() => {});
      const row=await env.DB.prepare("SELECT withdraw_password_hash FROM users WHERE id=?").bind(user.id).first();
      return json({passwordSet:!!row?.withdraw_password_hash});
    }
    if (p === "/api/withdraw-password/set" && user && method === "POST") {
      await env.DB.prepare("ALTER TABLE users ADD COLUMN withdraw_password_hash TEXT NOT NULL DEFAULT ''").run().catch(() => {});
      await env.DB.prepare("ALTER TABLE users ADD COLUMN withdraw_password_salt TEXT NOT NULL DEFAULT ''").run().catch(() => {});
      await env.DB.prepare("ALTER TABLE users ADD COLUMN withdraw_password_attempts INTEGER NOT NULL DEFAULT 0").run().catch(() => {});
      await env.DB.prepare("ALTER TABLE users ADD COLUMN withdraw_password_locked_until INTEGER NOT NULL DEFAULT 0").run().catch(() => {});
      const body=await req.json(),password=String(body.password||"");
      if(!/^\d{6,50}$/.test(password))return json({error:"নিম্ন ৬ টি পাসওয়ার্ড দিন"},400);
      const existing=await env.DB.prepare("SELECT withdraw_password_hash FROM users WHERE id=?").bind(user.id).first();
      if(existing?.withdraw_password_hash)return json({error:"উইথড্র পাসওয়ার্ড আগে থেকেই সেট করা আছে।"},409);
      const salt=uid(),passwordHash=await passHash(password,salt);
      await env.DB.prepare("UPDATE users SET withdraw_password_hash=?,withdraw_password_salt=? WHERE id=? AND (withdraw_password_hash IS NULL OR withdraw_password_hash='')").bind(passwordHash,salt,user.id).run();
      const savedCheck=await env.DB.prepare("SELECT withdraw_password_hash FROM users WHERE id=?").bind(user.id).first();
      if(!savedCheck?.withdraw_password_hash)return json({error:"পাসওয়ার্ড সেভ হয়নি। আবার চেষ্টা করুন।"},500);
      return json({ok:true,passwordSet:true});
    }

    if (p === "/api/logout" && method === "POST") {
      const token = (req.headers.get("Authorization") || "")
        .replace(/^Bearer /, "");

      if (token) {
        await env.DB.prepare(`
          DELETE FROM sessions WHERE token_hash=?
        `).bind(await hash(token)).run();
      }

      return json({ ok: true });
    }

    if (p === "/api/slot-display-images" && method === "GET") {
      const rows = await env.DB.prepare("SELECT key,value FROM settings WHERE key LIKE 'slot_display_image_%' OR key IN ('slot_display_hidden','game_name_overrides')").all();
      const images = {};
      let hiddenIds = [];
      for (const row of (rows.results || [])) {
        if (row.key === "slot_display_hidden") {
          try {
            hiddenIds = JSON.parse(String(row.value || "[]"));
          } catch {
            hiddenIds = [];
          }
          continue;
        }
        const id = String(row.key).replace(/^slot_display_image_/, "");
        const urlVal = String(row.value || "").trim();
        if (/^https:\/\//i.test(urlVal)) images[id] = urlVal;
      }
      let nameOverrides = {};
      const nameRow = (rows.results || []).find(r => r.key === "game_name_overrides");
      try {
        nameOverrides = JSON.parse(String(nameRow?.value || "{}"));
      } catch {
        nameOverrides = {};
      }
      return json({
        images,
        hiddenIds: Array.isArray(hiddenIds) ? hiddenIds.filter(x => typeof x === "string") : [],
        nameOverrides
      });
    }

    if (p === "/api/happy-new-year-settings" && method === "GET") {
      const rows = await env.DB.prepare("SELECT key,value FROM settings WHERE key IN ('happy_new_year_title','happy_new_year_message','happy_new_year_enabled')").all();
      const values = Object.fromEntries((rows.results || []).map(row => [row.key, row.value]));
      return json({
        title: String(values.happy_new_year_title || "JOIN 2027").slice(0, 60),
        message: String(values.happy_new_year_message || "নতুন বছরের নতুন স্বপ্ন, নতুন আশা আর আনন্দে ভরে উঠুক আপনার প্রতিটি দিন। TK777 পরিবারের পক্ষ থেকে আপনাকে ও আপনার পরিবারকে জানাই Happy New Year 2027!").slice(0, 1200),
        enabled: values.happy_new_year_enabled !== "0"
      });
    }

    if (p === "/api/announcement-settings" && method === "GET") {
      const rows = await env.DB.prepare("SELECT key,value FROM settings WHERE key IN ('home_announcement_text','home_announcement_enabled')").all();
      const values = Object.fromEntries((rows.results || []).map(row => [row.key, row.value]));
      return json({
        text: String(values.home_announcement_text || "🎉 TK777-এ আপনাকে স্বাগতম! নতুন আপডেট ও আকর্ষণীয় গেম উপভোগ করুন।").slice(0, 300),
        enabled: values.home_announcement_enabled !== "0"
      });
    }

    if (p === "/api/support-settings" && method === "GET") {
      const rows = await env.DB.prepare(
        "SELECT key,value FROM settings WHERE key IN ('support_telegram_username','support_telegram_image_url','payment_image_bkash','payment_image_nagad','payment_image_rocket','demo_payment_image_bkash','demo_payment_image_nagad','demo_payment_image_rocket','withdraw_button_image_bkash','withdraw_button_image_nagad','withdraw_button_image_rocket','display_number','number_bkash','number_nagad','number_rocket','demo_number_bkash','demo_number_nagad','demo_number_rocket','withdraw_ids_bkash','withdraw_ids_nagad','withdraw_ids_rocket','withdraw_demo_ids_bkash','withdraw_demo_ids_nagad','withdraw_demo_ids_rocket','deposit_content','withdraw_content','cashout_notice_settings','deposit_bonus_settings','minimum_withdraw_amount','minimum_withdraw_amount_bkash','minimum_withdraw_amount_nagad','minimum_withdraw_amount_rocket','deposit_page_settings')"
      ).all();
      const values = Object.fromEntries((rows.results || []).map(r => [r.key, r.value]));
      const image = String(values.support_telegram_image_url || "");
      const validImage = key => /^https:\/\//i.test(String(values[key] || "")) ? String(values[key]) : "";
      const displayNumber = /^01[3-9][0-9]{8}$/.test(String(values.display_number || ""))
        ? String(values.display_number)
        : "01790365006";
      const validNumber = (key, fallback) =>
        /^\d{11}$/.test(String(values[key] || "")) ? String(values[key]) : fallback;

      return json({
        telegram_username: String(values.support_telegram_username || ""),
        telegram_image_url: /^https:\/\//i.test(image) ? image : "",
        display_number: displayNumber,
        numbers: {
          bkash: validNumber("number_bkash", "01700000001"),
          nagad: validNumber("number_nagad", "01800000002"),
          rocket: validNumber("number_rocket", "01900000003")
        },
        demo_numbers: {
          bkash: validNumber("demo_number_bkash", "12345678912"),
          nagad: validNumber("demo_number_nagad", "55555555555"),
          rocket: validNumber("demo_number_rocket", "33333333333")
        },
        payment_images: {
          bkash: validImage("payment_image_bkash"),
          nagad: validImage("payment_image_nagad"),
          rocket: validImage("payment_image_rocket")
        },
        demo_payment_images: {
          bkash: validImage("demo_payment_image_bkash"),
          nagad: validImage("demo_payment_image_nagad"),
          rocket: validImage("demo_payment_image_rocket")
        },
        withdraw_button_images: {
          bkash: validImage("withdraw_button_image_bkash"),
          nagad: validImage("withdraw_button_image_nagad"),
          rocket: validImage("withdraw_button_image_rocket")
        },
        withdraw_ids: {
          bkash: parseRefIds(values.withdraw_ids_bkash, "BKASH-01"),
          nagad: parseRefIds(values.withdraw_ids_nagad, "NAGAD-01"),
          rocket: parseRefIds(values.withdraw_ids_rocket, "ROCKET-01")
        },
        withdraw_demo_ids: {
          bkash: parseRefIds(values.withdraw_demo_ids_bkash || values.withdraw_ids_bkash, "DEMO-BKASH-01"),
          nagad: parseRefIds(values.withdraw_demo_ids_nagad || values.withdraw_ids_nagad, "DEMO-NAGAD-01"),
          rocket: parseRefIds(values.withdraw_demo_ids_rocket || values.withdraw_ids_rocket, "DEMO-ROCKET-01")
        },
        deposit_content: parseDepositContent(values.deposit_content),
        cashout_notice: (()=>{try{const x=JSON.parse(String(values.cashout_notice_settings||'{}'));return {enabled:x.enabled!==false,title:String(x.title||'ক্যাশ আউট বন্ধ আছে').slice(0,120),message:String(x.message||'সেন্ড মানি করুন').slice(0,160),duration:Math.max(1,Math.min(60,Number(x.duration)||4.5))};}catch{return {enabled:true,title:'ক্যাশ আউট বন্ধ আছে',message:'সেন্ড মানি করুন',duration:4.5};}})(),
        deposit_page_settings: (()=>{try{const x=JSON.parse(String(values.deposit_page_settings||'{}'));return x&&typeof x==='object'?x:null;}catch{return null;}})(),
        deposit_bonus_settings: (()=>{try{const x=JSON.parse(String(values.deposit_bonus_settings||'{}'));return x&&typeof x==='object'?x:{enabled:false,offers:[]};}catch{return {enabled:false,offers:[]};}})(),
        deposit_bonus_usage: await (async()=>{const usage={};if(user){try{const rows=await env.DB.prepare("SELECT bonus_offer_id,COUNT(*) AS used FROM demo_deposits WHERE user_id=? AND status='accepted' AND bonus_offer_id<>'' GROUP BY bonus_offer_id").bind(user.id).all();for(const row of rows.results||[])usage[row.bonus_offer_id]=Number(row.used||0);}catch(_){}}return usage;})(),
        withdraw_content: parseWithdrawContent(values.withdraw_content),
        minimum_withdraw_amount: Math.max(1,Math.min(10000000,Number(values.minimum_withdraw_amount)||100)),
        withdrawal_limits: {
          bkash: Math.max(1,Math.min(10000000,Number(values.minimum_withdraw_amount_bkash)||Number(values.minimum_withdraw_amount)||100)),
          nagad: Math.max(1,Math.min(10000000,Number(values.minimum_withdraw_amount_nagad)||Number(values.minimum_withdraw_amount)||100)),
          rocket: Math.max(1,Math.min(10000000,Number(values.minimum_withdraw_amount_rocket)||Number(values.minimum_withdraw_amount)||100))
        },
        withdraw_amount_placeholder: String((parseWithdrawContent(values.withdraw_content).fields||{}).amountPlaceholder||'100 ~ 15,000').slice(0,80),
        withdrawal_amount_placeholders: {
          bkash: String((parseWithdrawContent(values.withdraw_content).fields||{}).amountPlaceholderBkash||(parseWithdrawContent(values.withdraw_content).fields||{}).amountPlaceholder||'100 ~ 15,000').slice(0,80),
          nagad: String((parseWithdrawContent(values.withdraw_content).fields||{}).amountPlaceholderNagad||(parseWithdrawContent(values.withdraw_content).fields||{}).amountPlaceholder||'100 ~ 15,000').slice(0,80),
          rocket: String((parseWithdrawContent(values.withdraw_content).fields||{}).amountPlaceholderRocket||(parseWithdrawContent(values.withdraw_content).fields||{}).amountPlaceholder||'100 ~ 15,000').slice(0,80)
        }
      });
    }

    if (p === "/api/promotion-banners" && method === "GET") {
      const rows = await env.DB.prepare("SELECT key,value FROM settings WHERE key LIKE 'promotion_banner_%'").all();
      const banners = (rows.results || [])
        .filter(r => /^promotion_banner_([1-9]|10)$/.test(String(r.key || "")))
        .sort((a,b) => Number(a.key.split("_").pop()) - Number(b.key.split("_").pop()))
        .map(r => String(r.value || "").trim())
        .filter(v => /^https:\/\//i.test(v))
        .slice(0, 10);
      return json({ banners });
    }

    if (p === "/api/home-banners" && method === "GET") {
      const rows = await env.DB.prepare("SELECT key,value FROM settings WHERE key LIKE 'home_banner_%' ORDER BY key").all();
      const banners = (rows.results || [])
        .map(r => String(r.value || "").trim())
        .filter(v => /^https:\/\//i.test(v))
        .slice(0, 5);
      return json({ banners });
    }

    if (p === "/api/categories" && method === "GET") {
      // The Supabase snapshot already has the D1 catalog cleanup applied.
      // Keep this GET endpoint read-only in PostgreSQL mode.
      if (env.DB?.dialect !== "postgres") {
        const legacyCategory = await env.DB.prepare("SELECT 1 AS found FROM categories WHERE id='jili-demo' LIMIT 1").first();
        if (legacyCategory) {
          await env.DB.prepare("UPDATE games SET category_id='slots' WHERE category_id='jili-demo'").run();
          await env.DB.prepare("DELETE FROM categories WHERE id='jili-demo'").run();
        }
      }
      const rows = await env.DB.prepare(`
        SELECT * FROM categories
        WHERE active=1
        ORDER BY sort_order
      `).all();

      return json({ categories: rows.results });
    }

    if (p === "/api/games" && method === "GET") {
      // Ensure TK777 original Gold Man and Ace Joker slots are present in both Supabase and D1 catalogs.
      await env.DB.prepare("INSERT INTO games(id,name,category_id,image_url,game_type,active,sort_order) VALUES('gold-man','Gold Man','slots','/Gold%20Man/348be5d2-6732-4fc4-b29a-aadbc9667576.jpeg','goldman',1,3) ON CONFLICT(id) DO NOTHING").run();
      await env.DB.prepare("INSERT INTO games(id,name,category_id,image_url,game_type,active,sort_order) VALUES('ace-joker','Ace Joker','slots','/ACE%20JOKER/2395621b-6c45-435a-8379-33ec4b06d4c6.jpeg','acejoker',1,4) ON CONFLICT(id) DO NOTHING").run();
      // PostgreSQL already has the verified catalog. On D1, seed only once and only
      // when the catalog is incomplete; this avoids hundreds of repeated writes per GET.
      const catalogSeedState = env.DB?.dialect === "postgres"
        ? { value: "done" }
        : await env.DB.prepare("SELECT value FROM settings WHERE key='game_catalog_seed_v1'").first();
      if (env.DB?.dialect !== "postgres" && catalogSeedState?.value !== "done") {
        const catalogCount = await env.DB.prepare("SELECT COUNT(*) AS count FROM games").first();
        if (Number(catalogCount?.count || 0) < 141) {
      await env.DB.prepare("UPDATE games SET name='Aviator' WHERE id='aviator' AND name='Aviator Free'").run();      await env.DB.prepare("UPDATE games SET active=0 WHERE id='aviator-2'").run();
      await env.DB.prepare(`
        UPDATE games SET sort_order=3
        WHERE id='super-ace' AND sort_order=2
      `).run();

      // Keep the ten games previously displayed immediately after Super Ace hidden.
      // Their round/history records remain intact; Aviator and Super Ace are untouched.
      await env.DB.prepare(
        "UPDATE games SET active=0 WHERE id IN ('gold-mines','plinko','classic-dice','royal-coinflip','european-roulette','blackjack-21','baccarat','diamond-slots','fortune-wheel','royal-keno')"
      ).run();

      const miniGames = [
        ["live-roulette", "Live Roulette", "live", 14],
        ["live-blackjack", "Live Blackjack", "live", 15],
        ["live-baccarat", "Live Baccarat", "live", 16],
        ["evo-crazy-time", "Crazy Time", "live", 17, "evolution-demo"],
        ["evo-funky-time", "Funky Time", "live", 18, "evolution-demo"],
        ["evo-disco-balls", "Disco Balls", "live", 19, "evolution-demo"],
        ["evo-mega-ball", "Mega Ball", "live", 20, "evolution-demo"],
        ["evo-dream-catcher", "Dream Catcher", "live", 21, "evolution-demo"],
        ["evo-lightning-roulette", "Lightning Roulette", "live", 22, "evolution-demo"],
        ["evo-monopoly-live", "MONOPOLY Live", "live", 23, "evolution-demo"],
        ["evo-deal-or-no-deal", "Deal or No Deal Live", "live", 24, "evolution-demo"],
        ["evo-crazy-coin-flip", "Crazy Coin Flip", "live", 25, "evolution-demo"],
        ["evo-xxx-lightning", "XXXtreme Lightning Roulette", "live", 26, "evolution-demo"]
      ];
      for (const [id, name, category, order, gameType] of miniGames) {
        await env.DB.prepare(`
          INSERT OR IGNORE INTO games
          (id,name,category_id,image_url,game_type,sort_order)
          VALUES(?,?,?,'',?,?)
        `).bind(id, name, category, gameType || "minigame", order).run();
      }

      // Official JILI free-demo pages. These remain standalone demos and are grouped under Slot > JILI.
      await env.DB.prepare("UPDATE games SET category_id='slots' WHERE category_id='jili-demo'").run();
      await env.DB.prepare("DELETE FROM categories WHERE id='jili-demo'").run();
      // Official game artwork thumbnails linked from each game's DemoJoy detail page.
      // The game cards already render games.image_url, so no UI redesign is needed.
      const providerDemoArtwork = (providerId, gamePageUrl) => {
        const folders = {
          "pg-soft": "pg-demo",
          "pragmatic": "pp-demo",
          "yellow-bat": "yellowbat-demo",
          "habanero": "habanero-demo",
          "jdb": "jdb-demo",
          "hacksaw": "hacksaw-demo",
          "funky": "funkygames-demo"
        };
        const folder = folders[providerId];
        if (!folder) return "";
        try {
          const parts = new URL(gamePageUrl).pathname.split("/").filter(Boolean);
          const slug = parts[parts.length - 1];
          if (!slug) return "";
          const extension = providerId === "pg-soft" ? "png" : "webp";
          return `https://demojoy.com/${folder}/${slug}.${extension}`;
        } catch {
          return "";
        }
      };
      const jiliDemoArtwork = (gameId) => {
        const slug = gameId === "jili-feng-shen" ? "fengshen" : gameId.replace(/^jili-/, "");
        const webpArtwork = new Set(["jili-jackpot-fishing-2"]);
        const extension = webpArtwork.has(gameId) ? "webp" : "png";
        return `https://demojoy.com/jili-demo/${slug}.${extension}`;
      };

      const jiliDemoGames = [
        ["jili-fortune-gems","Fortune Gems","https://jiligames.com/PlusIntro/109?showGame=true",101],
        ["jili-fortune-gems-2","Fortune Gems 2","https://jiligames.com/PlusIntro/223?showGame=true",102],
        ["jili-fortune-gems-3","Fortune Gems 3","https://jiligames.com/PlusIntro/300?showGame=true",103],
        ["jili-golden-empire","Golden Empire","https://jiligames.com/PlusIntro/103?showGame=true",104],
        ["jili-golden-empire-2","Golden Empire 2","https://jiligames.com/PlusIntro/424?showGame=true",105],
        ["jili-boxing-king","Boxing King","https://jiligames.com/PlusIntro/77?showGame=true",106],
        ["jili-money-coming","Money Coming","https://jiligames.com/PlusIntro/51?showGame=true",107],
        ["jili-money-coming-2","Money Coming 2","https://jiligames.com/PlusIntro/543?showGame=true",108],
        ["jili-chin-shi-huang","Chin Shi Huang","https://jiligames.com/PlusIntro/2?showGame=true",109],
        ["jili-fortune-tree","Fortune Tree","https://jiligames.com/PlusIntro/6?showGame=true",110],
        ["jili-hot-chilli","Hot Chilli","https://jiligames.com/PlusIntro/5?showGame=true",111],
        ["jili-lucky-ball","Lucky Ball","https://jiligames.com/PlusIntro/13?showGame=true",112],
        ["jili-jungle-king","Jungle King","https://jiligames.com/PlusIntro/16?showGame=true",113],
        ["jili-fa-fa-fa","Fa Fa Fa","https://jiligames.com/PlusIntro/21?showGame=true",114],
        ["jili-candy-baby","Candy Baby","https://jiligames.com/PlusIntro/23?showGame=true",115],
        ["jili-happy-taxi","Happy Taxi","https://jiligames.com/PlusIntro/116?showGame=true",116],
        ["jili-agent-ace","Agent Ace","https://jiligames.com/PlusIntro/115?showGame=true",117],
        ["jili-ali-baba","Ali Baba","https://jiligames.com/PlusIntro/110?showGame=true",118],
        ["jili-book-of-gold","Book of Gold","https://jiligames.com/PlusIntro/87?showGame=true",119],
        ["jili-golden-queen","Golden Queen","https://jiligames.com/PlusIntro/58?showGame=true",120],
        ["jili-golden-temple","Golden Temple","https://jiligames.com/PlusIntro/191?showGame=true",121],
        ["jili-devil-fire","Devil Fire","https://jiligames.com/PlusIntro/193?showGame=true",122],
        ["jili-gold-rush","Gold Rush","https://jiligames.com/PlusIntro/137?showGame=true",123],
        ["jili-bonus-hunter","Bonus Hunter","https://jiligames.com/PlusIntro/142?showGame=true",124],
        ["jili-feng-shen","Fengshen","https://jiligames.com/PlusIntro/38?showGame=true",125],
        ["jili-lucky-doggy","Lucky Doggy","https://jiligames.com/PlusIntro/374?showGame=true",126],
        ["jili-bone-fortune","Bone Fortune","https://jiligames.com/PlusIntro/126?showGame=true",127],
        ["jili-lucky-coming","Lucky Coming","https://jiligames.com/PlusIntro/91?showGame=true",128],
        ["jili-super-ace-2","Super Ace 2","https://jiligames.com/PlusIntro/542?showGame=true",129],
        ["jili-fortune-coins-2","Fortune Coins 2","https://jiligames.com/PlusIntro/573?showGame=true",130],
        ["jili-circus-joker-4096","Circus Joker 4096","https://jiligames.com/PlusIntro/518?showGame=true",131],
        ["jili-pirate-queen-2","Pirate Queen 2","https://jiligames.com/PlusIntro/461?showGame=true",132],
        ["jili-3-coin-treasures","3 Coin Treasures","https://jiligames.com/PlusIntro/399?showGame=true",133],
        ["jili-3-coin-treasures-2","3 Coin Treasures 2","https://jiligames.com/PlusIntro/472?showGame=true",134],
        ["jili-jackpot-fishing","Jackpot Fishing","https://jiligames.com/PlusIntro/32?showGame=true",135],
        ["jili-jackpot-fishing-2","Jackpot Fishing 2","https://jiligames.com/PlusIntro/736?showGame=true",136],
        ["jili-crazy-hunter","Crazy Hunter","https://jiligames.com/PlusIntro/92?showGame=true",137],
        ["jili-crazy-hunter-2","Crazy Hunter 2","https://jiligames.com/PlusIntro/420?showGame=true",138],
        ["jili-devil-fire-2","Devil Fire 2","https://jiligames.com/PlusIntro/258?showGame=true",139],
        ["jili-roma-x-10000","ROMA X 10000","https://jiligames.com/PlusIntro/637?showGame=true",140],
        ["jili-fortune-zombie","FORTUNE ZOMBIE","https://jiligames.com/PlusIntro/531?showGame=true",141],
        ["jili-money-pot-deluxe","Money Pot DELUXE","https://jiligames.com/PlusIntro/541?showGame=true",142],
        ["jili-fortune-garuda-500","Fortune Garuda 500","https://jiligames.com/PlusIntro/696?showGame=true",143],
        ["jili-super-ace","Super Ace","https://jiligames.com/PlusIntro/49?showGame=true",144],
        ["jili-super-ace-deluxe","Super Ace Deluxe","https://jiligames.com/PlusIntro/403?showGame=true",145]
      ];
      for (const [id,name,url,order] of jiliDemoGames) {
        const imageUrl = jiliDemoArtwork(id);
        await env.DB.prepare(`
          INSERT INTO games(id,name,category_id,image_url,game_type,html_content,active,sort_order)
          VALUES(?,?, 'slots',?,?, ?,1,?)
          ON CONFLICT(id) DO UPDATE SET name=excluded.name,category_id='slots',image_url=excluded.image_url,
            game_type=excluded.game_type,html_content=excluded.html_content,active=1,sort_order=excluded.sort_order
        `).bind(id,name,imageUrl,"jili-demo",url,order).run();
      }


      // Verified standalone demo pages from DemoJoy for PG Soft and Pragmatic Play.
      // These demos use external virtual credits and do not connect to TK777 wallet or turnover.
      const providerDemoGames = [
        ["pg-eureka-legends","Eureka Legends","pg-soft","https://demojoy.com/en/games/pg-soft/eureka-legends/"],
        ["pg-azteca-legacy","Azteca Legacy","pg-soft","https://demojoy.com/en/games/pg-soft/azteca-legacy/"],
        ["pg-thunder-reckoning","Thunder Reckoning","pg-soft","https://demojoy.com/en/games/pg-soft/thunder-reckon/"],
        ["pg-grimms-bounty","Grimms' Bounty: Princess & the Frog","pg-soft","https://demojoy.com/en/games/pg-soft/princess-frog/"],
        ["pg-lucky-mischief","Lucky Mischief","pg-soft","https://demojoy.com/en/games/pg-soft/lucky-mischief/"],
        ["pg-touchdown-wins","Touchdown Wins","pg-soft","https://demojoy.com/en/games/pg-soft/touchdown-wins/"],
        ["pg-farmstead-fortune","Farmstead Fortune","pg-soft","https://demojoy.com/en/games/pg-soft/farmstead-fort/"],
        ["pg-tornado-rampage","Tornado Rampage","pg-soft","https://demojoy.com/en/games/pg-soft/tornado-rampg/"],
        ["pg-monkeys-wild-party","Monkeys Wild Party","pg-soft","https://demojoy.com/en/games/pg-soft/monkey-wild-pty/"],
        ["pg-zombie-blasters","Zombie Blasters","pg-soft","https://demojoy.com/en/games/pg-soft/zombie-blaster/"],
        ["pp-double-mummys-jewels-1000","Double Mummy's Jewels 1000","pragmatic","https://demojoy.com/en/games/pragmatic-play/double-mummys-jewels-1000/"],
        ["pp-sugar-megarush","Sugar Megarush","pragmatic","https://demojoy.com/en/games/pragmatic-play/sugar-megarush/"],
        ["pp-zeus-vs-hades-pop","Zeus vs Hades POP","pragmatic","https://demojoy.com/en/games/pragmatic-play/zeus-vs-hades-pop/"],
        ["pp-big-bass-christmas-blast-1000","Big Bass Christmas Blast 1000","pragmatic","https://demojoy.com/en/games/pragmatic-play/big-bass-christmas-blast-1000/"],
        ["pp-jewels-of-ra","Jewels of Ra","pragmatic","https://demojoy.com/en/games/pragmatic-play/jewels-of-ra/"],
        ["pp-super-golden-spins","Super Golden Spins","pragmatic","https://demojoy.com/en/games/pragmatic-play/super-golden-spins/"],
        ["pp-chronos-sands-of-eternity","Chronos – Sands of Eternity","pragmatic","https://demojoy.com/en/games/pragmatic-play/chronos-sands-of-eternity/"],
        ["pp-killer-night","Killer Night","pragmatic","https://demojoy.com/en/games/pragmatic-play/killer-night/"],
        ["pp-sweet-loot","Sweet Loot","pragmatic","https://demojoy.com/en/games/pragmatic-play/sweet-loot/"],
        ["pp-rat-royale","Rat Royale","pragmatic","https://demojoy.com/en/games/pragmatic-play/rat-royale/"]
      ];
      for (let n = 0; n < providerDemoGames.length; n++) {
        const [id,name,providerId,url] = providerDemoGames[n];
        const imageUrl = providerDemoArtwork(providerId,url);
        await env.DB.prepare(`
          INSERT INTO games(id,name,category_id,image_url,game_type,html_content,active,sort_order)
          VALUES(?,?, 'slots',?,?, ?,1,?)
          ON CONFLICT(id) DO UPDATE SET name=excluded.name,category_id='slots',image_url=excluded.image_url,
            game_type=excluded.game_type,html_content=excluded.html_content,active=1,sort_order=excluded.sort_order
        `).bind(id,name,imageUrl,"provider-demo",url,200+n).run();
      }


      // Additional verified Yellow Bat, Habanero and JDB demo pages.
      const moreProviderDemoGames = [
        ["yb-dragon-gems-wilds","Dragon Gems Wilds","yellow-bat","https://demojoy.com/en/games/yellowbat/dragon-gems-wilds/"],
        ["yb-super-tiger","Super Tiger","yellow-bat","https://demojoy.com/en/games/yellowbat/super-tiger/"],
        ["yb-dragon-gems-500","Dragon Gems 500","yellow-bat","https://demojoy.com/en/games/yellowbat/dragon-gems-500/"],
        ["yb-calavera-fiesta","Calavera Fiesta","yellow-bat","https://demojoy.com/en/games/yellowbat/calavera-fiesta/"],
        ["yb-happy-dragon","Happy Dragon","yellow-bat","https://demojoy.com/en/games/yellowbat/happy-dragon/"],
        ["yb-sugar-crush-1000","Sugar Crush 1000","yellow-bat","https://demojoy.com/en/games/yellowbat/sugar-crush-1000/"],
        ["yb-sexy-joker-deluxe","Sexy Joker Deluxe","yellow-bat","https://demojoy.com/en/games/yellowbat/sexy-joker-deluxe/"],
        ["yb-goldliner","Goldliner","yellow-bat","https://demojoy.com/en/games/yellowbat/goldliner/"],
        ["yb-sugar-chef","Sugar Chef","yellow-bat","https://demojoy.com/en/games/yellowbat/sugar-chef/"],
        ["yb-tiger-boom","Tiger Boom","yellow-bat","https://demojoy.com/en/games/yellowbat/tiger-boom/"],
        ["hb-cirque-du-habanero","Cirque Du Habanero","habanero","https://demojoy.com/en/games/habanero/cirque-du-habanero/"],
        ["hb-king-frog-feast","King Frog Feast","habanero","https://demojoy.com/en/games/habanero/king-frog-feast/"],
        ["hb-battle-the-beast","Battle The Beast","habanero","https://demojoy.com/en/games/habanero/battle-the-beast/"],
        ["hb-battleship-strike","Battleship Strike","habanero","https://demojoy.com/en/games/habanero/battleship-strike/"],
        ["hb-rhythm-nights","Rhythm Nights","habanero","https://demojoy.com/en/games/habanero/rhythm-nights/"],
        ["hb-galaxy-babies","Galaxy Babies","habanero","https://demojoy.com/en/games/habanero/galaxy-babies/"],
        ["hb-happy-hatchlings","Happy Hatchlings","habanero","https://demojoy.com/en/games/habanero/happy-hatchlings/"],
        ["hb-nuwa-deluxe","Nuwa Deluxe","habanero","https://demojoy.com/en/games/habanero/nuwa-deluxe/"],
        ["hb-steampunk-plinko","Steampunk Plinko","habanero","https://demojoy.com/en/games/habanero/steampunk-plinko/"],
        ["hb-raiden-shogun","Raiden Shogun","habanero","https://demojoy.com/en/games/habanero/raiden-shogun/"],
        ["jdb-cyber-bounty-wild-lock","Cyber Bounty WILD LOCK","jdb","https://demojoy.com/en/games/jdb/cyber-bounty-wild-lock/"],
        ["jdb-cai-shen-fishing-jackpot","Cai Shen Fishing Jackpot","jdb","https://demojoy.com/en/games/jdb/cai-shen-fishing-jackpot/"],
        ["jdb-running-chicken","Running Chicken","jdb","https://demojoy.com/en/games/jdb/running-chicken/"],
        ["jdb-treasure-bowl-x-huge","Treasure Bowl X-Huge","jdb","https://demojoy.com/en/games/jdb/treasure-bowl-x-huge/"],
        ["jdb-voyage-of-blast-raider","Voyage of Blast Raider X-Lock","jdb","https://demojoy.com/en/games/jdb/voyage-of-blast-raider-x-lock/"],
        ["jdb-golden-markhor","The Golden Markhor","jdb","https://demojoy.com/en/games/jdb/the-golden-markhor/"],
        ["jdb-voyage-of-daring-queen","Voyage of Daring Queen X-Lock","jdb","https://demojoy.com/en/games/jdb/voyage-of-daring-queen-x-lock/"],
        ["jdb-voyage-of-cryo-gunner","Voyage of Cryo Gunner X-Lock","jdb","https://demojoy.com/en/games/jdb/voyage-of-cryo-gunner-x-lock/"],
        ["jdb-bastet","Bastet","jdb","https://demojoy.com/en/games/jdb/bastet/"],
        ["jdb-cyber-bounty-4096","Cyber Bounty 4096","jdb","https://demojoy.com/en/games/jdb/cyber-bounty-4096/"]
      ];
      for (let n = 0; n < moreProviderDemoGames.length; n++) {
        const [id,name,providerId,url] = moreProviderDemoGames[n];
        const imageUrl = providerDemoArtwork(providerId,url);
        await env.DB.prepare(`
          INSERT INTO games(id,name,category_id,image_url,game_type,html_content,active,sort_order)
          VALUES(?,?, 'slots',?,?, ?,1,?)
          ON CONFLICT(id) DO UPDATE SET name=excluded.name,category_id='slots',image_url=excluded.image_url,
            game_type=excluded.game_type,html_content=excluded.html_content,active=1,sort_order=excluded.sort_order
        `).bind(id,name,imageUrl,"provider-demo",url,230+n).run();
      }


      // Verified Hacksaw Gaming demo pages.
      const hacksawDemoGames = [
        ["hsw-hellmageddon","Hellmageddon","https://demojoy.com/en/games/hacksaw/hellmageddon/"],
        ["hsw-le-gift-grabber","Le Gift Grabber","https://demojoy.com/en/games/hacksaw/le-gift-grabber/"],
        ["hsw-croco-clover","Croco Clover","https://demojoy.com/en/games/hacksaw/croco-clover/"],
        ["hsw-ghost-vision","Ghost Vision","https://demojoy.com/en/games/hacksaw/ghost-vision/"],
        ["hsw-buried-by-night","Buried by Night","https://demojoy.com/en/games/hacksaw/buried-by-night/"],
        ["hsw-le-clubber","Le Clubber","https://demojoy.com/en/games/hacksaw/le-clubber/"],
        ["hsw-epic-sixsixsix","Epic SixSixSix","https://demojoy.com/en/games/hacksaw/epic-sixsixsix/"],
        ["hsw-coffee-dealer","Coffee Dealer","https://demojoy.com/en/games/hacksaw/coffee-dealer/"],
        ["hsw-the-jade-path","The Jade Path Hold & Win","https://demojoy.com/en/games/hacksaw/the-jade-path-hold-win/"],
        ["hsw-wicked-grin","Wicked Grin","https://demojoy.com/en/games/hacksaw/wicked-grin/"]
      ];
      for (let n = 0; n < hacksawDemoGames.length; n++) {
        const [id,name,url] = hacksawDemoGames[n];
        const imageUrl = providerDemoArtwork("hacksaw",url);
        await env.DB.prepare(`
          INSERT INTO games(id,name,category_id,image_url,game_type,html_content,active,sort_order)
          VALUES(?,?, 'slots',?,?, ?,1,?)
          ON CONFLICT(id) DO UPDATE SET name=excluded.name,category_id='slots',image_url=excluded.image_url,
            game_type=excluded.game_type,html_content=excluded.html_content,active=1,sort_order=excluded.sort_order
        `).bind(id,name,imageUrl,"provider-demo",url,270+n).run();
      }


      // Verified Funky Games demo pages.
      const funkyDemoGames = [
        ["fg-plinko-supernova","Plinko Supernova","https://demojoy.com/en/games/funkygames/plinko-supernova/"],
        ["fg-3-combo-mahjong","3 Combo Mahjong","https://demojoy.com/en/games/funkygames/3-combo-mahjong/"],
        ["fg-777-blazing-4-blitz","777 Blazing 4 Blitz","https://demojoy.com/en/games/funkygames/777-blazing-4-blitz/"],
        ["fg-777-blazing-3-golden","777 Blazing 3 Golden","https://demojoy.com/en/games/funkygames/777-blazing-3-golden/"],
        ["fg-clover-coin-combo","Clover Coin Combo","https://demojoy.com/en/games/funkygames/clover-coin-combo/"],
        ["fg-3-combo-lucky-crackers","3 Combo Lucky Crackers","https://demojoy.com/en/games/funkygames/3-combo-lucky-crackers/"],
        ["fg-3-combo-mega-bass","3 Combo Mega Bass","https://demojoy.com/en/games/funkygames/3-combo-mega-bass/"],
        ["fg-golden-sun-aztec","Golden Sun Aztec","https://demojoy.com/en/games/funkygames/golden-sun-aztec/"],
        ["fg-fortune-tiger-deluxe","Fortune Tiger Deluxe","https://demojoy.com/en/games/funkygames/fortune-tiger-deluxe/"]
      ];
      for (let n = 0; n < funkyDemoGames.length; n++) {
        const [id,name,url] = funkyDemoGames[n];
        const imageUrl = providerDemoArtwork("funky",url);
        await env.DB.prepare(`
          INSERT INTO games(id,name,category_id,image_url,game_type,html_content,active,sort_order)
          VALUES(?,?, 'slots',?,?, ?,1,?)
          ON CONFLICT(id) DO UPDATE SET name=excluded.name,category_id='slots',image_url=excluded.image_url,
            game_type=excluded.game_type,html_content=excluded.html_content,active=1,sort_order=excluded.sort_order
        `).bind(id,name,imageUrl,"provider-demo",url,300+n).run();
      }

        }
        await env.DB.prepare("INSERT INTO settings(key,value) VALUES('game_catalog_seed_v1','done') ON CONFLICT(key) DO UPDATE SET value=excluded.value").run();
      }


      const rows = await env.DB.prepare(`
        SELECT id,name,category_id,image_url,game_type,
               html_content,active,sort_order
        FROM games
        WHERE active=1
        ORDER BY sort_order,id
      `).all();

      const nameRow = await env.DB.prepare("SELECT value FROM settings WHERE key='game_name_overrides'").first();
      let nameOverrides = {};
      try {
        nameOverrides = JSON.parse(String(nameRow?.value || "{}"));
      } catch {
        nameOverrides = {};
      }
      const games = (rows.results || []).map(g => ({
        ...g,
        name: typeof nameOverrides[g.id] === "string" && nameOverrides[g.id].trim()
          ? nameOverrides[g.id].trim().slice(0, 80) : g.name
      }));
      return json({ games });
    }

    if (!user) {
      return json({ error: "লগইন করুন" }, 401);
    }


    /* HISTORY */

    if (p === "/api/history") {
      const rows = await env.DB.prepare(`
        SELECT type,amount,balance_after,note,created_at
        FROM tk_transactions
        WHERE user_id=?
        ORDER BY created_at DESC
        LIMIT 50
      `).bind(user.id).all();

      const rounds = await env.DB.prepare(`
        SELECT game_id,bet_amount,multiplier,payout,created_at
        FROM game_rounds
        WHERE user_id=?
        ORDER BY created_at DESC
        LIMIT 30
      `).bind(user.id).all();

      return json({
        transactions: rows.results,
        rounds: rounds.results
      });
    }

    if (p === "/api/acejoker-state" && method === "GET") {
      if(env.DB.dialect==="postgres")await ensureAceJokerSchema(env);else await ensureSchemaOnce("acejoker",ensureAceJokerSchema,env);
      const state=await env.DB.prepare("SELECT free_spins,bet_amount FROM acejoker_state WHERE user_id=?").bind(user.id).first();
      return json({freeSpins:Number(state?.free_spins||0),betAmount:Number(state?.bet_amount||10)});
    }

    if ((p === "/api/acejoker-play" || p === "/api/acejoker-buy-scatter") && method === "POST") {
      if(env.DB.dialect==="postgres")await ensureAceJokerSchema(env);else await ensureSchemaOnce("acejoker",ensureAceJokerSchema,env);
      const body=await req.json(), gameId=String(body.gameId||""), requestId=String(body.requestId||"").trim();
      if(gameId!=="ace-joker")return json({error:"Ace Joker game ID সঠিক নয়"},400);
      const game=await env.DB.prepare("SELECT id,game_type FROM games WHERE id=? AND active=1").bind(gameId).first();
      if(!game||game.game_type!=="acejoker")return json({error:"Ace Joker গেমটি পাওয়া যায়নি"},404);
      if(!/^[0-9a-f-]{36}$/i.test(requestId))return json({error:"Spin request ID সঠিক নয়"},400);
      const isBuy=p==="/api/acejoker-buy-scatter";
      if(body.demo&&isBuy)return json({error:"ডেমো মোডে Scatter Buy বন্ধ"},400);
      const saved=body.demo?null:await env.DB.prepare("SELECT free_spins,bet_amount FROM acejoker_state WHERE user_id=?").bind(user.id).first();
      if(isBuy&&Number(saved?.free_spins||0)>0)return json({error:"আগের Free Spins শেষ হওয়ার পর Scatter কিনুন"},400);
      if(!isBuy&&Number(saved?.free_spins||0)>0&&!body.freeSpin)return json({error:"আগের Free Spins চালু করুন"},400);
      const isFree=body.demo?Boolean(body.demoUsingFreeSpin):(!isBuy&&Boolean(body.freeSpin)&&Number(saved?.free_spins||0)>0);
      const bet=isFree&&!body.demo?Number(saved.bet_amount):Number(body.betAmount);
      if(!Number.isSafeInteger(bet)||bet<1||bet>1000000)return json({error:"বেট ১ থেকে ১০,০০,০০০ টাকার মধ্যে দিন"},400);
      const stake=isBuy?bet*100:bet;
      if(isBuy&&stake>100000000)return json({error:"Scatter Buy সীমার বাইরে"},400);
      if(!body.demo){
      const staleBefore=new Date(Date.now()-30000).toISOString().slice(0,19).replace("T"," ");
      await env.DB.prepare("DELETE FROM acejoker_requests WHERE user_id=? AND status='processing' AND created_at<?").bind(user.id,staleBefore).run();
      const prior=await env.DB.prepare("SELECT status,response_json FROM acejoker_requests WHERE user_id=? AND request_id=?").bind(user.id,requestId).first();
      if(prior){if(prior.status==="completed"&&prior.response_json){try{return json(JSON.parse(prior.response_json));}catch(_){}}return json({error:"আগের অনুরোধটি প্রক্রিয়াধীন"},409);}
      const lock=await env.DB.prepare("INSERT OR IGNORE INTO acejoker_requests(user_id,request_id,status) VALUES(?,?,'processing')").bind(user.id,requestId).run();
      if(!lock.meta.changes)return json({error:"আগের অনুরোধটি প্রক্রিয়াধীন"},409);
      }
      let debited=false;
      try{
        if(!isFree&&!body.demo){
          const debit=await env.DB.prepare("UPDATE users SET balance=balance-? WHERE id=? AND balance>=?").bind(stake,user.id,stake).run();
          if(!debit.meta.changes){await env.DB.prepare("DELETE FROM acejoker_requests WHERE user_id=? AND request_id=?").bind(user.id,requestId).run();return json({error:isBuy?"Scatter কিনতে পর্যাপ্ত ব্যালেন্স নেই":"পর্যাপ্ত ব্যালেন্স নেই"},400);}
          debited=true;
        }
        const ids=["s1","s2","s3","s4","s5","s6","s7","s8","s9","gold_s1","gold_s2","gold_s3","gold_s4","gold_s5","gold_s6","gold_s7","gold_s8","gold_s9","scatter"];
        const weights=[7,8,9,10,11,12,13,14,15,...Array(9).fill(0.22),0.12],totalWeight=weights.reduce((a,b)=>a+b,0);
        const pick=col=>{const canBeGolden=col>=1&&col<=3;const allowed=canBeGolden?ids:ids.filter(id=>!id.startsWith("gold_"));const localWeights=canBeGolden?weights:weights.filter((_,i)=>i<9||i===18);let n=rand()*localWeights.reduce((a,b)=>a+b,0);for(let i=0;i<allowed.length;i++){n-=localWeights[i];if(n<=0)return allowed[i];}return "s9";};
        const pay={s1:{3:.50,4:1.50,5:2.50},s2:{3:.40,4:1.20,5:2.00},s3:{3:.30,4:.90,5:1.50},s4:{3:.20,4:.60,5:1.00},s5:{3:.10,4:.30,5:.50},s6:{3:.10,4:.30,5:.50},s7:{3:.10,4:.30,5:.50},s8:{3:.05,4:.15,5:.25},s9:{3:.05,4:.15,5:.25}};
        const makeGrid=()=>Array.from({length:20},(_,ix)=>pick(ix%5));
        const winsFor=grid=>{
          const all=[];
          for(const symbol of Object.keys(pay)){
            let ways=1,cols=[];
            for(let c=0;c<5;c++){const cells=[];for(let r=0;r<4;r++){const ix=r*5+c;if(grid[ix]===symbol||grid[ix]==="wild"||grid[ix]===("gold_"+symbol))cells.push(ix);}if(!cells.length)break;ways*=cells.length;cols.push(cells);}
            if(cols.length>=3)all.push({symbol,ways,reels:cols.length,cells:cols.flat(),rate:pay[symbol][cols.length]||0});
          }
          return {groups:all,cells:[...new Set(all.flatMap(x=>x.cells))]};
        };
        let grid=makeGrid(),initialGrid=[...grid],scatterCount=grid.filter(x=>x==="scatter").length;
        let cascadeCount=0,totalWin=0,frames=[];
        if(isBuy){grid=Array.from({length:20},(_,i)=>Math.floor(i/5)===0&&i%5<3?"scatter":pick(i%5));initialGrid=[...grid];scatterCount=3;}
        for(let step=0;step<12;step++){
          const found=winsFor(grid);if(!found.groups.length)break;
          const mult=Math.min(64,2**(step+1));
          const baseAmount=found.groups.reduce((sum,x)=>sum+x.rate*x.ways*bet,0);
          const amount=Math.floor(baseAmount*mult);
          totalWin+=amount;cascadeCount++;
          frames.push({type:"win",grid:[...grid],cells:found.cells,multiplier:mult,winAmount:amount});
          // Like Super Ace: only golden cards in a winning group transform into Wild.
          // The transformed Wild remains on the board for the next cascade.
          const goldenCells=[...new Set(found.groups.flatMap(group=>group.cells))].filter(ix=>String(grid[ix]||"").startsWith("gold_"));
          const afterGolden=[...grid];
          if(goldenCells.length){for(const ix of goldenCells)afterGolden[ix]="wild";frames.push({type:"golden",grid:[...afterGolden],cells:goldenCells});}
          const removedCells=found.cells.filter(ix=>!goldenCells.includes(ix));
          frames.push({type:"remove",cells:removedCells});
          const removed=new Set(removedCells),next=Array(20).fill(null),refill=[],moved=[];
          for(let c=0;c<5;c++){
            const survivors=[];for(let r=3;r>=0;r--){const ix=r*5+c;if(!removed.has(ix))survivors.push({id:afterGolden[ix],oldIx:ix});}
            const empty=4-survivors.length;for(let r=0;r<empty;r++)refill.push(r*5+c);
            survivors.forEach((v,i)=>{const nextIx=(4-survivors.length+i)*5+c;next[nextIx]=v.id;if(nextIx!==v.oldIx)moved.push(nextIx);});
          }
          frames.push({type:"drop",grid:[...next],cells:moved});
          for(const ix of refill)next[ix]=pick(ix%5);
          grid=next;frames.push({type:"refill",grid:[...grid],cells:refill});
          scatterCount=Math.max(scatterCount,grid.filter(x=>x==="scatter").length);
        }
        const award=isBuy?10:(scatterCount>=3?(scatterCount>=5?15:scatterCount===4?12:10):0);
        const scatterPayout=isBuy?0:(scatterCount>=3?Math.floor(bet*(scatterCount>=5?10:scatterCount===4?5:2)):0);
        const payout=totalWin+scatterPayout;
        const freeSpins=(body.demo?Math.max(0,Number(body.demoFreeSpins||0)-(isFree?1:0)):(isFree?Math.max(0,Number(saved?.free_spins||0)-1):Number(saved?.free_spins||0)))+award;
        if(body.demo){const demoBalance=Number(body.demoBalance);if(!Number.isFinite(demoBalance)||demoBalance<0||(!isFree&&demoBalance<stake))return json({error:"ডেমো ব্যালেন্স পর্যাপ্ত নয়"},400);return json({ok:true,initialGrid,grid,frames,cascadeCount,scatterCount,freeSpinAward:award,freeSpins,payout,balance:Math.max(0,demoBalance-(isFree?0:stake)+payout),stake:isFree?0:stake,demo:true});}
        if(isBuy)await env.DB.prepare("INSERT INTO acejoker_state(user_id,free_spins,bet_amount) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET free_spins=excluded.free_spins,bet_amount=excluded.bet_amount").bind(user.id,freeSpins,bet).run();
        else await env.DB.prepare("INSERT INTO acejoker_state(user_id,free_spins,bet_amount) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET free_spins=excluded.free_spins,bet_amount=excluded.bet_amount").bind(user.id,freeSpins,bet).run();
        if(payout>0)await env.DB.prepare("UPDATE users SET balance=balance+? WHERE id=?").bind(payout,user.id).run();
        const bal=await env.DB.prepare("SELECT balance FROM users WHERE id=?").bind(user.id).first();
        const entries=[];
        if(!isFree&&!isBuy)entries.push(env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) VALUES(?,?,?,?,?,?)").bind(uid(),user.id,"game",-stake,Number(bal.balance)-payout,"Ace Joker বেট"));
        if(isBuy)entries.push(env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) VALUES(?,?,?,?,?,?)").bind(uid(),user.id,"game",-stake,Number(bal.balance)-payout,"Ace Joker Scatter Buy"));
        if(payout>0)entries.push(env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) VALUES(?,?,?,?,?,?)").bind(uid(),user.id,"win",payout,bal.balance,"Ace Joker জয়"));
        entries.push(env.DB.prepare("INSERT INTO game_rounds(id,user_id,game_id,game_type,bet_amount,multiplier,payout) VALUES(?,?,?,?,?,?,?)").bind(uid(),user.id,gameId,"acejoker",isFree?0:stake,Number((payout/Math.max(1,stake)).toFixed(2)),payout));
        await env.DB.batch(entries);
        const responseData={ok:true,initialGrid,grid,frames,cascadeCount,scatterCount,freeSpinAward:award,freeSpins,payout,balance:Number(bal.balance),stake:isFree?0:stake};
        await env.DB.prepare("UPDATE acejoker_requests SET status='completed',response_json=? WHERE user_id=? AND request_id=?").bind(JSON.stringify(responseData),user.id,requestId).run();
        return json(responseData);
      }catch(error){
        if(debited)await env.DB.prepare("UPDATE users SET balance=balance+? WHERE id=?").bind(stake,user.id).run().catch(()=>{});
        await env.DB.prepare("DELETE FROM acejoker_requests WHERE user_id=? AND request_id=?").bind(user.id,requestId).run().catch(()=>{});
        throw error;
      }
    }

    if (p === "/api/goldman-state" && method === "GET") {
      if(env.DB.dialect==="postgres")await ensureGoldManSchema(env);else await ensureSchemaOnce("goldman",ensureGoldManSchema,env);
      const state=await env.DB.prepare("SELECT free_spins,bet_amount FROM goldman_state WHERE user_id=?").bind(user.id).first();
      return json({freeSpins:Number(state?.free_spins||0),betAmount:Number(state?.bet_amount||10)});
    }

    if (p === "/api/goldman-play" && method === "POST") {
      if(env.DB.dialect==="postgres")await ensureGoldManSchema(env);else await ensureSchemaOnce("goldman",ensureGoldManSchema,env);
      const body=await req.json();
      const gameId=String(body.gameId||"");
      if(gameId!=="gold-man")return json({error:"Gold Man game ID সঠিক নয়"},400);
      const game=await env.DB.prepare("SELECT id,name,game_type FROM games WHERE id=? AND active=1").bind(gameId).first();
      if(!game||game.game_type!=="goldman")return json({error:"Gold Man গেমটি পাওয়া যায়নি"},404);
      const requestId=String(body.requestId||"").trim();
      if(!/^[0-9a-f-]{36}$/i.test(requestId))return json({error:"Spin request ID সঠিক নয়"},400);
      const saved=body.demo?null:await env.DB.prepare("SELECT free_spins,bet_amount FROM goldman_state WHERE user_id=?").bind(user.id).first();
      const isFreeSpin=body.demo?Boolean(body.demoUsingFreeSpin):(Boolean(body.freeSpin)&&Number(saved?.free_spins||0)>0);
      const bet=isFreeSpin&&!body.demo?Number(saved.bet_amount):Number(body.betAmount);
      if(!Number.isSafeInteger(bet)||bet<1||bet>1000000)return json({error:"বেট ১ থেকে ১০,০০,০০০ টাকার মধ্যে দিন"},400);
      const stake=bet,roundId=uid();
      const pickSymbol=()=>{let n=rand()*goldmanSymbols.reduce((sum,x)=>sum+x.weight,0);for(const item of goldmanSymbols){n-=item.weight;if(n<=0)return item.id;}return "chest";};
      const paytable=goldmanPaytable;
      const findWays=board=>{
        const groups=[],all=[];
        for(const target of Object.keys(paytable)){
          const reels=[];
          for(let col=0;col<5;col++){
            const cells=[];
            for(let row=0;row<3;row++){const ix=row*5+col;if(board[ix]===target||board[ix]==="wild")cells.push(ix);}
            reels.push(cells);
          }
          let ways=1,reelCount=0;
          for(const cells of reels){if(!cells.length)break;ways*=cells.length;reelCount++;}
          if(reelCount>=3){const cells=reels.slice(0,reelCount).flat();groups.push({symbol:target,reels:reelCount,ways,cells,rate:paytable[target][reelCount]||0});all.push(...cells);}
        }
        return {groups,wins:[...new Set(all)]};
      };
      const gameSettingRows=await env.DB.prepare("SELECT value FROM settings WHERE key='superace_win_rate_pct'").all();
      const configuredWinRate=Number(gameSettingRows.results?.[0]?.value??30);
      const winRate=Number.isFinite(configuredWinRate)?Math.max(0,Math.min(100,configuredWinRate)):30;
      const allowWin=rand()<(winRate/100);
      const makeGrid=()=>Array.from({length:15},pickSymbol);
      let grid=makeGrid();
      for(let attempt=0;attempt<500;attempt++){
        if((findWays(grid).groups.length>0)===allowWin)break;
        grid=makeGrid();
      }
      if((findWays(grid).groups.length>0)!==allowWin){
        const columnSymbols=["chest","coin","orange","blue","clover"];
        grid=Array.from({length:15},(_,ix)=>{
          const row=Math.floor(ix/5),col=ix%5;
          return allowWin&&row===0&&col<3?"chest":columnSymbols[col];
        });
      }
      let cascadeCount=0,totalWin=0,scatterCount=grid.filter(x=>x==="scatter").length,freeSpinAward=0;
      let maxCascadeX=0,scatterPayout=0;
      const frames=[],comboSteps=[1,2,3,5,10];
      for(let step=0;step<20;step++){
        const found=findWays(grid);
        if(!found.groups.length)break;
        const cascadeX=comboSteps[Math.min(cascadeCount+1,4)];
        maxCascadeX=Math.max(maxCascadeX,cascadeX);
        const winAmount=Math.floor(found.groups.reduce((sum,x)=>sum+x.rate*x.ways*stake*cascadeX,0));
        totalWin+=winAmount;
        frames.push({type:"win",grid:[...grid],wins:found.wins,cascadeX,winAmount,totalWin});
        cascadeCount++;
        frames.push({type:"remove",grid:[...grid],cells:found.wins,nextCascadeX:comboSteps[Math.min(cascadeCount+1,4)]});
        const removed=new Set(found.wins),compacted=Array(15).fill(null),moved=[],refillCells=[];
        for(let col=0;col<5;col++){
          const survivors=[];
          for(let row=2;row>=0;row--){const oldIx=row*5+col;if(!removed.has(oldIx))survivors.push({id:grid[oldIx],oldIx});}
          const emptyCount=3-survivors.length;
          for(let row=0;row<emptyCount;row++)refillCells.push(row*5+col);
          survivors.forEach((item,index)=>{const newRow=2-(survivors.length-1-index),newIx=newRow*5+col;compacted[newIx]=item.id;if(newIx!==item.oldIx)moved.push(newIx);});
        }
        frames.push({type:"drop",grid:[...compacted],cells:moved,nextCascadeX:comboSteps[Math.min(cascadeCount+1,4)]});
        const refilled=[...compacted];
        for(const ix of refillCells)refilled[ix]=pickSymbol();
        grid=refilled;
        scatterCount=Math.max(scatterCount,grid.filter(x=>x==="scatter").length);
        frames.push({type:"refill",grid:[...grid],cells:refillCells,nextCascadeX:comboSteps[Math.min(cascadeCount+1,4)]});
      }
      if(scatterCount>=3){scatterPayout=Math.floor(stake*(scatterCount===3?2:scatterCount===4?5:10));freeSpinAward=scatterCount===3?10:scatterCount===4?12:15;}
      const payout=Math.max(0,Math.floor(totalWin+scatterPayout));
      const multiplier=Number((payout/stake).toFixed(2));
      let freeSpins=body.demo?Math.max(0,Number(body.demoFreeSpins||0)-(isFreeSpin?1:0)):isFreeSpin?Math.max(0,Number(saved.free_spins)-1):Number(saved?.free_spins||0);
      freeSpins+=freeSpinAward;
      if(body.demo){const demoBalance=Number(body.demoBalance);if(!Number.isFinite(demoBalance)||demoBalance<0||(!isFreeSpin&&demoBalance<stake))return json({error:"ডেমো ব্যালেন্স পর্যাপ্ত নয়"},400);return json({ok:true,grid,finalGrid:grid,frames,cascadeCount,maxCascadeX,scatterCount,scatterPayout,freeSpinAward,freeSpins,freeSpin:isFreeSpin,payout,balance:Math.max(0,demoBalance-(isFreeSpin?0:stake)+payout),stake:isFreeSpin?0:stake,roundId:null,demo:true});}
      const staleBefore=new Date(Date.now()-20000).toISOString().slice(0,19).replace("T"," ");
      await env.DB.prepare("DELETE FROM goldman_requests WHERE user_id=? AND status='processing' AND created_at<?").bind(user.id,staleBefore).run();
      const prior=await env.DB.prepare("SELECT status,response_json FROM goldman_requests WHERE user_id=? AND request_id=?").bind(user.id,requestId).first();
      if(prior){if(prior.status==="completed"&&prior.response_json){try{return json(JSON.parse(prior.response_json));}catch(_){}}return json({error:"এই Spin এখনো প্রক্রিয়াধীন। একটু অপেক্ষা করুন।"},409);}
      const lock=await env.DB.prepare("INSERT OR IGNORE INTO goldman_requests(user_id,request_id,status) VALUES(?,?,'processing')").bind(user.id,requestId).run();
      if(!lock.meta.changes){const same=await env.DB.prepare("SELECT status,response_json FROM goldman_requests WHERE user_id=? AND request_id=?").bind(user.id,requestId).first();if(same?.status==="completed"&&same.response_json){try{return json(JSON.parse(same.response_json));}catch(_){}}return json({error:"আগের Spin এখনো প্রক্রিয়াধীন। একটু অপেক্ষা করুন।"},409);}
      let debited=false;
      try{
        if(!isFreeSpin){
          const debit=await env.DB.prepare("UPDATE users SET balance=balance-? WHERE id=? AND balance>=?").bind(stake,user.id,stake).run();
          if(!debit.meta.changes){await env.DB.prepare("DELETE FROM goldman_requests WHERE user_id=? AND request_id=?").bind(user.id,requestId).run();return json({error:"পর্যাপ্ত ব্যালেন্স নেই"},400);}
          debited=true;
        }
        await env.DB.prepare("INSERT INTO goldman_state(user_id,free_spins,bet_amount) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET free_spins=excluded.free_spins,bet_amount=excluded.bet_amount").bind(user.id,freeSpins,bet).run();
        if(payout>0)await env.DB.prepare("UPDATE users SET balance=balance+? WHERE id=?").bind(payout,user.id).run();
        const bal=await env.DB.prepare("SELECT balance FROM users WHERE id=?").bind(user.id).first();
        const entries=[];
        if(!isFreeSpin)entries.push(env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) VALUES(?,?,?,?,?,?)").bind(uid(),user.id,"game",-stake,Number(bal.balance)-payout,"Gold Man বেট"));
        if(payout>0)entries.push(env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) VALUES(?,?,?,?,?,?)").bind(uid(),user.id,"win",payout,bal.balance,"Gold Man জয়"));
        entries.push(env.DB.prepare("INSERT INTO game_rounds(id,user_id,game_id,game_type,bet_amount,multiplier,payout) VALUES(?,?,?,?,?,?,?)").bind(roundId,user.id,gameId,"goldman",isFreeSpin?0:stake,multiplier,payout));
        await env.DB.batch(entries);
        const responseData={ok:true,grid,finalGrid:grid,frames,cascadeCount,maxCascadeX,scatterCount,scatterPayout,freeSpinAward,freeSpins,freeSpin:isFreeSpin,payout,balance:Number(bal.balance),stake:isFreeSpin?0:stake,roundId};
        await env.DB.prepare("UPDATE goldman_requests SET status='completed',response_json=? WHERE user_id=? AND request_id=?").bind(JSON.stringify(responseData),user.id,requestId).run();
        return json(responseData);
      }catch(error){
        if(debited)await env.DB.prepare("UPDATE users SET balance=balance+? WHERE id=?").bind(stake,user.id).run().catch(()=>{});
        await env.DB.prepare("DELETE FROM goldman_requests WHERE user_id=? AND request_id=?").bind(user.id,requestId).run().catch(()=>{});
        throw error;
      }
    }

    if (p === "/api/superace-state" && method === "GET") {
      if(env.DB.dialect==="postgres")await ensureSuperAceSchema(env);else await ensureSchemaOnce("superace", ensureSuperAceSchema, env);
      const state = await env.DB.prepare("SELECT free_spins,bet_amount,bet_multiplier FROM superace_state WHERE user_id=?").bind(user.id).first();
      const imageRows = await env.DB.prepare("SELECT key,value FROM settings WHERE key LIKE 'superace_card_image_%'").all();
      const cardImages = Object.fromEntries(imageRows.results.map(row => [row.key.slice("superace_card_image_".length), row.value]));
      return json({freeSpins:Number(state?.free_spins||0),betAmount:Number(state?.bet_amount||50),betMultiplier:Number(state?.bet_multiplier||1),cardImages});
    }

    if (p === "/api/superace-abandon" && method === "POST") {
      if(env.DB.dialect==="postgres")await ensureSuperAceSchema(env);else await ensureSchemaOnce("superace", ensureSuperAceSchema, env);
      const state=await env.DB.prepare("SELECT free_spins,free_spin_pending_win,free_spin_refund FROM superace_state WHERE user_id=?").bind(user.id).first();
      if(!state||Number(state.free_spins||0)<=0)return json({ok:true,settled:0});
      const spins=Number(state.free_spins||0),pending=Number(state.free_spin_pending_win||0),refund=Number(state.free_spin_refund||0),amount=pending+refund;
      const results=await env.DB.batch([
        env.DB.prepare("UPDATE users SET balance=balance+? WHERE id=? AND EXISTS(SELECT 1 FROM superace_state WHERE user_id=? AND free_spins=? AND free_spin_pending_win=? AND free_spin_refund=?)").bind(amount,user.id,user.id,spins,pending,refund),
        env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) SELECT ?,?,?,?,(SELECT balance FROM users WHERE id=?),'Super Ace Free Spin exit settlement' WHERE EXISTS(SELECT 1 FROM superace_state WHERE user_id=? AND free_spins=? AND free_spin_pending_win=? AND free_spin_refund=?) AND ?>0").bind(uid(),user.id,"win",amount,user.id,user.id,spins,pending,refund,amount),
        env.DB.prepare("UPDATE superace_state SET free_spins=0,free_spin_pending_win=0,free_spin_refund=0 WHERE user_id=? AND free_spins=? AND free_spin_pending_win=? AND free_spin_refund=?").bind(user.id,spins,pending,refund)
      ]);
      return json({ok:true,settled:results[0]?.meta?.changes?amount:0});
    }

    /* SUPER ACE: Buy Bonus charges 42x the selected stake and awards the three-scatter entry board. */
    if (p === "/api/superace-buy-bonus" && method === "POST") {
      const body=await req.json();
      const gameId=String(body.gameId||"");
      const requestId=String(body.requestId||"").trim();
      const bet=Number(body.betAmount);
      if(!/^[0-9a-f-]{36}$/i.test(requestId))return json({error:"Buy Bonus request ID সঠিক নয়"},400);
      if(!Number.isSafeInteger(bet)||bet<1||bet>500)return json({error:"Buy Bonus-এর বেট ১ থেকে ৫০০ টাকার মধ্যে দিন"},400);
      const price=bet*42;
      const game=await env.DB.prepare("SELECT * FROM games WHERE id=? AND active=1").bind(gameId).first();
      if(!game||game.game_type!=="superace")return json({error:"এই গেমের ধরন সঠিক নয়"},404);
      if(env.DB.dialect==="postgres")await ensureSuperAceSchema(env);else await ensureSchemaOnce("superace",ensureSuperAceSchema,env);
      const saved=await env.DB.prepare("SELECT free_spins FROM superace_state WHERE user_id=?").bind(user.id).first();
      if(Number(saved?.free_spins||0)>0)return json({error:"আগের Free Spin শেষ হওয়ার পর Buy Bonus কিনুন"},400);
      const prior=await env.DB.prepare("SELECT status,response_json FROM superace_requests WHERE user_id=? AND request_id=?").bind(user.id,requestId).first();
      if(prior){
        if(prior.status==="completed"&&prior.response_json){try{return json(JSON.parse(prior.response_json));}catch(_){}}
        return json({error:"Buy Bonus প্রক্রিয়াধীন। একটু অপেক্ষা করুন।"},409);
      }
      const lock=await env.DB.prepare("INSERT OR IGNORE INTO superace_requests(user_id,request_id,status) VALUES(?,?,'processing')").bind(user.id,requestId).run();
      if(!lock.meta.changes)return json({error:"আগের অনুরোধটি এখনো প্রক্রিয়াধীন। একটু অপেক্ষা করুন।"},409);
      let debited=false;
      try{
        const debit=await env.DB.prepare("UPDATE users SET balance=balance-? WHERE id=? AND balance>=?").bind(price,user.id,price).run();
        if(!debit.meta.changes){
          await env.DB.prepare("DELETE FROM superace_requests WHERE user_id=? AND request_id=?").bind(user.id,requestId).run();
          return json({error:"Buy Bonus কেনার জন্য পর্যাপ্ত ব্যালেন্স নেই"},400);
        }
        debited=true;
        const cards=["ace","king","queen","jack","spade","heart","diamond","club"];
        const grid=Array.from({length:20},()=>cards[Math.floor(rand()*cards.length)]);
        const positions=Array.from({length:20},(_,i)=>i);
        for(let i=positions.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[positions[i],positions[j]]=[positions[j],positions[i]];}
        for(const ix of positions.slice(0,3))grid[ix]="scatter";
        const balanceAfter=Number((await env.DB.prepare("SELECT balance FROM users WHERE id=?").bind(user.id).first())?.balance||0);
        const responseData={ok:true,betAmount:bet,price,balance:balanceAfter,freeSpins:10,grid};
        await env.DB.batch([
          env.DB.prepare("INSERT INTO superace_state(user_id,free_spins,bet_amount,bet_multiplier,free_spin_pending_win,free_spin_refund) VALUES(?,?,?,?,0,0) ON CONFLICT(user_id) DO UPDATE SET free_spins=excluded.free_spins,bet_amount=excluded.bet_amount,bet_multiplier=1,free_spin_pending_win=0,free_spin_refund=0").bind(user.id,10,bet,1),
          env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) VALUES(?,?,?,?,?,?)").bind(uid(),user.id,"game",-price,balanceAfter,game.name+" Buy Bonus (42x)"),
          env.DB.prepare("UPDATE superace_requests SET status='completed',response_json=? WHERE user_id=? AND request_id=?").bind(JSON.stringify(responseData),user.id,requestId)
        ]);
        return json(responseData);
      }catch(error){
        if(debited)await env.DB.prepare("UPDATE users SET balance=balance+? WHERE id=?").bind(price,user.id).run().catch(()=>{});
        await env.DB.prepare("DELETE FROM superace_requests WHERE user_id=? AND request_id=?").bind(user.id,requestId).run().catch(()=>{});
        throw error;
      }
    }

    /* SUPER ACE: 5x4 ways game with Golden Card -> persistent Golden Joker cascades */
    if (p === "/api/play" && method === "POST") {
      const body = await req.json();
      const gameId = String(body.gameId || "");
      const [game] = await Promise.all([
        env.DB.prepare("SELECT * FROM games WHERE id=? AND active=1").bind(gameId).first(),
        ensureSchemaOnce("superace", ensureSuperAceSchema, env)
      ]);
      if (!game || game.game_type !== "superace") return json({ error: "এই গেমের ধরন সঠিক নয়" }, 404);
      const saved = body.demo ? null : await env.DB.prepare("SELECT * FROM superace_state WHERE user_id=?").bind(user.id).first();
      const isFreeSpin = body.demo ? Boolean(body.demoUsingFreeSpin) : (Boolean(body.freeSpin) && Number(saved?.free_spins || 0) > 0);
      const bet = isFreeSpin && !body.demo ? Number(saved.bet_amount) : Number(body.betAmount);
      const betMultiplier = isFreeSpin && !body.demo ? Number(saved.bet_multiplier) : Number(body.betMultiplier || 1);
      if (!Number.isSafeInteger(bet) || bet < 1 || ![1,2,3,5].includes(betMultiplier) || bet * betMultiplier > 1000000) return json({ error: "বেট ১ থেকে ১০,০০,০০০ ক্রেডিটের মধ্যে দিন" }, 400);
      const cards=[{id:"ace"},{id:"king"},{id:"queen"},{id:"jack"},{id:"spade"},{id:"heart"},{id:"diamond"},{id:"club"},{id:"scatter"}];
      // Super Ace standard paytable: payout multiplier by matching reels (3/4/5).
      const cardPaytable={
        ace:{3:0.50,4:1.50,5:2.50},
        king:{3:0.40,4:1.20,5:2.00},
        queen:{3:0.30,4:0.90,5:1.50},
        jack:{3:0.20,4:0.60,5:1.00},
        spade:{3:0.10,4:0.30,5:0.50},
        heart:{3:0.10,4:0.30,5:0.50},
        diamond:{3:0.05,4:0.15,5:0.25},
        club:{3:0.05,4:0.15,5:0.25}
      };
      const gameSettingRows=await env.DB.prepare("SELECT key,value FROM settings WHERE key='superace_win_rate_pct' OR key LIKE 'superace_pay_%'").all();
      const gameSettings=Object.fromEntries(gameSettingRows.results.map(row=>[row.key,row.value]));
      for(const symbol of Object.keys(cardPaytable)){
        for(const reels of [3,4,5]){
          const raw=gameSettings["superace_pay_"+symbol+"_"+reels];
          if(raw!==undefined){const amount=Number(raw);if(Number.isFinite(amount)&&amount>=0&&amount<=1000)cardPaytable[symbol][reels]=amount;}
        }
      }
      const configuredWinRate=Number(gameSettings.superace_win_rate_pct??30);
      const winRate=Number.isFinite(configuredWinRate)?Math.max(0,Math.min(100,configuredWinRate)):30;
      // Ordinary wild cards never drop. A winning yellow K creates a temporary wild.
      const weights=[.7,.8,.9,1,1.15,1.15,1.15,1.15,0];
      const pickBaseCard=()=>{const total=weights.reduce((x,y)=>x+y,0);let v=rand()*total;for(let i=0;i<cards.length;i++){v-=weights[i];if(v<=0)return cards[i].id;}return "ace";};
      // All eight distinct golden cards can appear only on the middle three reels (columns 2-4).
      const goldIds={ace:"goldenAce",king:"goldenCard",queen:"goldenQueen",jack:"goldenJack",spade:"goldenSpade",heart:"goldenHeart",diamond:"goldenDiamond",club:"goldenClub"};
      const goldPool=Object.values(goldIds);
      let scatterPickCount=0;
      const pickCard=col=>{
        if(scatterPickCount<3){
          const scatterChance=scatterPickCount===0?.035:scatterPickCount===1?.01:.0005;
          if(rand()<scatterChance){scatterPickCount++;return "scatter";}
        }
        if(col>=1&&col<=3&&rand()<.13)return goldPool[Math.floor(rand()*goldPool.length)];
        return pickBaseCard();
      };
      const findWins=grid=>{
        const groups=[],all=[];
        for(const symbol of cards.filter(c=>c.id!=="scatter")){
          const reels=[];
          for(let col=0;col<5;col++){
            const cells=[];
            for(let row=0;row<4;row++){
              const ix=row*5+col,card=grid[ix];
              const goldenBase=card==="goldenCard"?"king":String(card||"").startsWith("golden")?String(card).slice(6).toLowerCase():null;
              if(card===symbol.id||card==="wild"||goldenBase===symbol.id)cells.push(ix);
            }
            reels.push(cells);
          }
          let ways=1,reelCount=0;
          for(const cells of reels){if(!cells.length)break;ways*=cells.length;reelCount++;}
          if(reelCount>=3){const cells=reels.slice(0,reelCount).flat();groups.push({id:symbol.id,cells,ways,reels:reelCount,rate:symbol.rate});all.push(...cells);}
        }
        return {groups,wins:[...new Set(all)]};
      };
      const stake=bet*betMultiplier,roundId=uid();
      // Admin-controlled server-side probability for a winning starting board.
      // The remaining rounds are generated without a starting match.
      const allowWin=rand()<(winRate/100);
      const makeBoard=()=>{
        scatterPickCount=0;
        const board=Array.from({length:20},(_,ix)=>pickBaseCard());
        const roll=rand();
        const targetScatters=roll<.75?0:roll<.95?1:roll<.995?2:3;
        const positions=Array.from({length:20},(_,ix)=>ix);
        for(let i=positions.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[positions[i],positions[j]]=[positions[j],positions[i]];}
        for(let i=0;i<targetScatters;i++)board[positions[i]]="scatter";
        scatterPickCount=targetScatters;
        return board;
      };
      let grid=makeBoard();
      for(let attempt=0;attempt<500;attempt++){
        const hasWin=findWins(grid).groups.length>0;
        if(hasWin===allowWin)break;
        grid=makeBoard();
      }
      // Guarantee the configured 0% and 100% endpoints even if random retries are exhausted.
      if((findWins(grid).groups.length>0)!==allowWin){
        grid=Array.from({length:20},(_,ix)=>{
          const col=ix%5;
          return allowWin?(col<3?"ace":col===3?"king":"queen"):["ace","king","queen","jack","spade"][col];
        });
      }
      let cascadeX=1,totalWin=0,cascadeCount=0;
      let scatterCount=grid.filter(x=>x==="scatter").length;
      let scatterTriggered=scatterCount>=3;
      const trackScatters=board=>{const count=board.filter(x=>x==="scatter").length;if(count>scatterCount)scatterCount=count;if(count>=3)scatterTriggered=true;};
      let maxCascadeX=0;
      const frames=[];
      const comboSteps=[1,2,3,5,10];
      // Two scatters on the first row: send an anticipation animation before any next cards fall.
      if(grid.slice(0,5).filter(x=>x==="scatter").length===2){
        frames.push({type:"anticipation",grid:[...grid],row:1});
      }
      for(let step=0;step<20;step++){
        const found=findWins(grid),hit=new Set(found.wins);
        if(!found.groups.length)break;
        cascadeX=comboSteps[Math.min(cascadeCount+1,4)]*(isFreeSpin?2:1);
        maxCascadeX=Math.max(maxCascadeX,cascadeX);
        let cascadeWin=0;
        for(const g of found.groups)cascadeWin+=(cardPaytable[g.id]?.[g.reels]||0)*g.ways*stake*cascadeX;
        totalWin+=cascadeWin;
        frames.push({type:"win",grid:[...grid],wins:found.wins,cascadeX,winAmount:cascadeWin,totalWin});
        cascadeCount++;
        const nextCascadeX=comboSteps[Math.min(cascadeCount+1,4)]*(isFreeSpin?2:1);
        // Only golden cards that are part of a winning group become wild, in their exact cells.
        const goldenCells=[...new Set(found.groups.flatMap(group=>group.cells))].filter(ix=>String(grid[ix]||"").startsWith("golden"));
        const nextAfterGolden=[...grid];
        if(goldenCells.length){
          for(const ix of goldenCells)nextAfterGolden[ix]="wild";
          frames.push({type:"golden",grid:[...nextAfterGolden],cells:goldenCells,cascadeX});
        }
        // Converted wilds remain for the next cascade; when they help form a win,
        // they are included in found.wins and removed with that winning group.
        const removed=found.wins.filter(ix=>!goldenCells.includes(ix));
        frames.push({type:"remove",grid:[...nextAfterGolden],cells:removed,nextCascadeX});
        const removedSet=new Set(removed);
        const compacted=Array(20).fill(null),moved=[],moves=[],refillCells=[];
        // Each reel compacts independently: survivors fall to the bottom; fresh cards enter from above.
        for(let col=0;col<5;col++){
          const survivors=[];
          for(let row=3;row>=0;row--){
            const oldIx=row*5+col;
            if(!removedSet.has(oldIx)){
              const newRow=3-survivors.length,newIx=newRow*5+col;
              survivors.push({id:nextAfterGolden[oldIx],oldIx,newIx});
            }
          }
          const emptyCount=4-survivors.length;
          for(let row=0;row<emptyCount;row++)refillCells.push(row*5+col);
          for(const item of survivors){
            compacted[item.newIx]=item.id;
            if(item.oldIx!==item.newIx){moved.push(item.newIx);moves.push({from:item.oldIx,to:item.newIx});}
          }
        }
        frames.push({type:"drop",grid:[...compacted],cells:moved,moves,nextCascadeX});
        const refilled=[...compacted];
        for(const ix of refillCells)refilled[ix]=pickCard(ix%5);
        grid=refilled;
        trackScatters(grid);
        frames.push({type:"refill",grid:[...grid],cells:refillCells,nextCascadeX});
      }
      const payout=Math.max(0,Math.floor(totalWin)),multiplier=Number((payout/stake).toFixed(2));
      const freeSpinAward=scatterTriggered?(isFreeSpin?5:10):0;
      let freeSpins=body.demo?Math.max(0,Number(body.demoFreeSpins||0)-(isFreeSpin?1:0)):isFreeSpin?Math.max(0,Number(saved.free_spins)-1):Number(saved?.free_spins||0);
      freeSpins+=freeSpinAward;
      let pendingFreeSpinWin=isFreeSpin?Number(saved?.free_spin_pending_win||0):0;
      let freeSpinRefund=isFreeSpin?Number(saved?.free_spin_refund||0):0;
      if(!isFreeSpin&&freeSpins>0)freeSpinRefund=stake;
      if(isFreeSpin)pendingFreeSpinWin+=payout;
      const payoutToBalance=isFreeSpin?(freeSpins<=0?pendingFreeSpinWin:0):payout;
      if(freeSpins<=0){pendingFreeSpinWin=0;freeSpinRefund=0;}
      if(body.demo){const demoBalance=Number(body.demoBalance);if(!Number.isFinite(demoBalance)||demoBalance<0||(!isFreeSpin&&demoBalance<stake))return json({error:"ডেমো ব্যালেন্স পর্যাপ্ত নয়"},400);return json({multiplier,payout,balance:Math.max(0,demoBalance-(isFreeSpin?0:stake)+payout),roundId:null,stake:isFreeSpin?0:stake,cascadeCount,maxCascadeX,frames,finalGrid:grid,freeSpins,freeSpin:isFreeSpin,scatterCount,freeSpinAward,demo:true});}
      const requestId=String(body.requestId||"").trim();
      if(!/^[0-9a-f-]{36}$/i.test(requestId))return json({error:"Spin request ID সঠিক নয়"},400);
      // Recover a processing lock left behind by a terminated Worker request.
      // Spin calculation is complete before the lock is created, so two minutes is a safe expiry window.
      const staleBefore=new Date(Date.now()-20000).toISOString().slice(0,19).replace("T"," ");
      await env.DB.prepare("DELETE FROM superace_requests WHERE user_id=? AND status='processing' AND created_at<?").bind(user.id,staleBefore).run();
      const prior=await env.DB.prepare("SELECT status,response_json FROM superace_requests WHERE user_id=? AND request_id=?").bind(user.id,requestId).first();
      if(prior){
        if(prior.status==="completed"&&prior.response_json){let cached;try{cached=JSON.parse(prior.response_json)}catch(_){cached=null;}if(cached)return json(cached);}
        return json({error:"এই Spin-এর ফলাফল প্রক্রিয়াধীন। একই Spin আবার পাঠানো হয়েছে; একটু অপেক্ষা করুন।"},409);
      }
      const lock=await env.DB.prepare("INSERT OR IGNORE INTO superace_requests(user_id,request_id,status) VALUES(?,?,'processing')").bind(user.id,requestId).run();
      if(!lock.meta.changes){
        const same=await env.DB.prepare("SELECT status,response_json FROM superace_requests WHERE user_id=? AND request_id=?").bind(user.id,requestId).first();
        if(same?.status==="completed"&&same.response_json){try{return json(JSON.parse(same.response_json));}catch(_){}}
        return json({error:"আগের Spin এখনো প্রক্রিয়াধীন। একটু অপেক্ষা করুন।"},409);
      }
      try{
        if(!isFreeSpin){
          const debit=await env.DB.prepare("UPDATE users SET balance=balance-? WHERE id=? AND balance>=?").bind(stake,user.id,stake).run();
          if(!debit.meta.changes){
            await env.DB.prepare("DELETE FROM superace_requests WHERE user_id=? AND request_id=?").bind(user.id,requestId).run();
            return json({error:"পর্যাপ্ত ব্যালেন্স নেই"},400);
          }
        }
        await env.DB.prepare("INSERT INTO superace_state(user_id,free_spins,bet_amount,bet_multiplier,free_spin_pending_win,free_spin_refund) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET free_spins=excluded.free_spins,bet_amount=excluded.bet_amount,bet_multiplier=excluded.bet_multiplier,free_spin_pending_win=excluded.free_spin_pending_win,free_spin_refund=excluded.free_spin_refund").bind(user.id,freeSpins,bet,betMultiplier,pendingFreeSpinWin,freeSpinRefund).run();
        if(payoutToBalance)await env.DB.prepare("UPDATE users SET balance=balance+? WHERE id=?").bind(payoutToBalance,user.id).run();
        const bal=await env.DB.prepare("SELECT balance FROM users WHERE id=?").bind(user.id).first(),entries=[];
        await ensureSchemaOnce('rebate', ensureRebateSchema, env);
        if(!isFreeSpin)entries.push(env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) VALUES(?,?,?,?,?,?)").bind(uid(),user.id,"game",-stake,bal.balance-payout,game.name+" বেট"));
        if(payoutToBalance)entries.push(env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) VALUES(?,?,?,?,?,?)").bind(uid(),user.id,"win",payoutToBalance,bal.balance,game.name+" জয়"));
        entries.push(env.DB.prepare("INSERT INTO game_rounds(id,user_id,game_id,game_type,bet_amount,multiplier,payout) VALUES(?,?,?,?,?,?,?)").bind(roundId,user.id,gameId,"superace",isFreeSpin?0:stake,multiplier,payout));
        await env.DB.batch(entries);
        const responseData={multiplier,payout,balance:bal.balance,roundId,stake:isFreeSpin?0:stake,cascadeCount,maxCascadeX,frames,finalGrid:grid,freeSpins,freeSpin:isFreeSpin,scatterCount,freeSpinAward};
        await env.DB.prepare("UPDATE superace_requests SET status='completed',response_json=? WHERE user_id=? AND request_id=?").bind(JSON.stringify(responseData),user.id,requestId).run();
        return json(responseData);
      }catch(error){
        if(!isFreeSpin)await env.DB.prepare("UPDATE users SET balance=balance+? WHERE id=?").bind(stake-payout,user.id).run();
        await env.DB.prepare("DELETE FROM superace_requests WHERE user_id=? AND request_id=?").bind(user.id,requestId).run();
        throw error;
      }
    }

    /* MINI GAMES */
    if (p === "/api/mini-play" && method === "POST") {
      const body = await req.json();
      const gameId = String(body.gameId || "");
      const bet = Number(body.betAmount);
      const choice = String(body.choice || "");
      if (!Number.isSafeInteger(bet) || bet < 1 || bet > 1000000) {
        return json({ error: "১ থেকে ১০,০০,০০০ কয়েনের মধ্যে বেট দিন" }, 400);
      }
      const game = await env.DB.prepare(
        "SELECT id,name,game_type FROM games WHERE id=? AND active=1"
      ).bind(gameId).first();
      if (!game || game.game_type !== "minigame") {
        return json({ error: "গেমটি পাওয়া যায়নি" }, 404);
      }

      let multiplier = 0, result = "", detail = "";
      const pick = arr => arr[Math.floor(rand() * arr.length)];
      if (gameId === "gold-mines") {
        const mine = 1 + Math.floor(rand() * 5);
        const selected = Number(choice);
        if (!Number.isInteger(selected) || selected < 1 || selected > 5) return json({ error: "১ থেকে ৫-এর একটি ঘর বাছুন" }, 400);
        multiplier = selected === mine ? 0 : 1.8;
        result = selected === mine ? "💣 মাইন! বেট হারিয়েছেন" : "💎 নিরাপদ ঘর! জয়";
        detail = "আপনার ঘর: " + selected + " · মাইন: " + mine;
      } else if (gameId === "plinko") {
        multiplier = pick([0, 0, 0.5, 0.5, 1, 1, 1.5, 2, 3, 5]);
        result = multiplier > 0 ? "বলটি জিতেছে!" : "বলটি শূন্য ঘরে পড়েছে";
        detail = "মাল্টিপ্লায়ার " + multiplier + "x";
      } else if (gameId === "classic-dice") {
        if (!["high", "low"].includes(choice)) return json({ error: "High অথবা Low বাছুন" }, 400);
        const roll = 1 + Math.floor(rand() * 6);
        multiplier = (choice === "high" ? roll >= 4 : roll <= 3) ? 1.9 : 0;
        result = "ডাইস: " + roll + " · " + (multiplier ? "আপনি জিতেছেন" : "আপনি হেরেছেন");
        detail = choice === "high" ? "High (৪–৬)" : "Low (১–৩)";
      } else if (gameId === "royal-coinflip") {
        if (!["heads", "tails"].includes(choice)) return json({ error: "Heads অথবা Tails বাছুন" }, 400);
        const side = pick(["heads", "tails"]);
        multiplier = choice === side ? 1.9 : 0;
        result = side === "heads" ? "🪙 HEADS" : "🪙 TAILS";
        detail = multiplier ? "সঠিক অনুমান!" : "ভুল অনুমান";
      } else if (gameId === "european-roulette") {
        if (!["red", "black", "green"].includes(choice)) return json({ error: "Roulette-এর রং বাছুন" }, 400);
        const n = Math.floor(rand() * 37);
        const red = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
        const color = n === 0 ? "green" : red.has(n) ? "red" : "black";
        multiplier = choice === color ? (color === "green" ? 14 : 1.9) : 0;
        result = "বল পড়েছে " + n + " · " + color.toUpperCase();
        detail = "আপনার পছন্দ: " + choice.toUpperCase();
      } else if (gameId === "blackjack-21") {
        const total = 4 + Math.floor(rand() * 18);
        multiplier = total >= 18 ? 1.8 : 0;
        result = "আপনার কার্ডের মোট: " + total;
        detail = total >= 18 ? "২১-এর কাছাকাছি! জয়" : "১৮-এর কম · হার";
      } else if (gameId === "baccarat") {
        if (!["player", "banker", "tie"].includes(choice)) return json({ error: "Player, Banker অথবা Tie বাছুন" }, 400);
        const outcome = pick(["player", "banker", "player", "banker", "tie"]);
        multiplier = choice === outcome ? (outcome === "tie" ? 8 : 1.95) : 0;
        result = "ফলাফল: " + outcome.toUpperCase();
        detail = "আপনার পছন্দ: " + choice.toUpperCase();
      } else if (gameId === "diamond-slots") {
        const symbols = ["💎", "7️⃣", "🔔", "🍀", "👑"];
        const reels = [pick(symbols), pick(symbols), pick(symbols)];
        const counts = Object.fromEntries(reels.map(x => [x, (reels.filter(y => y === x).length)]));
        const max = Math.max(...Object.values(counts));
        multiplier = max === 3 ? 5 : max === 2 ? 1.5 : 0;
        result = reels.join("  ");
        detail = max === 3 ? "জ্যাকপট!" : max === 2 ? "দুটি মিলেছে!" : "মিল পাওয়া যায়নি";
      } else if (gameId === "fortune-wheel") {
        multiplier = pick([0, 0, 0.5, 1, 1, 1.5, 2, 3, 5, 10]);
        result = "চাকা থেমেছে " + multiplier + "x-এ";
        detail = multiplier > 0 ? "আপনার পেআউট তৈরি হয়েছে" : "এইবার জয় হয়নি";
      } else if (gameId === "royal-keno") {
        const selected = Number(choice);
        if (!Number.isInteger(selected) || selected < 1 || selected > 10) return json({ error: "১ থেকে ১০-এর মধ্যে একটি নম্বর বাছুন" }, 400);
        const drawn = 1 + Math.floor(rand() * 10);
        multiplier = selected === drawn ? 8 : 0;
        result = "ড্র নম্বর: " + drawn;
        detail = selected === drawn ? "নম্বর মিলেছে!" : "নম্বর মেলেনি";
      } else if (gameId === "live-roulette") {
        if (!["red", "black", "green"].includes(choice)) return json({ error: "রং বাছুন" }, 400);
        const n = Math.floor(rand() * 37);
        const red = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
        const color = n === 0 ? "green" : red.has(n) ? "red" : "black";
        multiplier = choice === color ? (color === "green" ? 14 : 1.9) : 0;
        result = "ডিলারের রুলেট থেমেছে " + n + " · " + color.toUpperCase();
        detail = "লাইভ টেবিল · আপনার পছন্দ " + choice.toUpperCase();
      } else if (gameId === "live-blackjack") {
        const player = 15 + Math.floor(rand() * 7);
        const dealer = 15 + Math.floor(rand() * 7);
        multiplier = player <= 21 && (dealer > 21 || player > dealer) ? 1.9 : player === dealer ? 1 : 0;
        result = "PLAYER " + player + " · DEALER " + dealer;
        detail = "ডিলারের কার্ড খোলা হয়েছে · " + (multiplier === 1.9 ? "আপনি জিতেছেন" : multiplier === 1 ? "টাই" : "ডিলার জিতেছেন");
      } else if (gameId === "live-baccarat") {
        if (!["player", "banker", "tie"].includes(choice)) return json({ error: "Player, Banker অথবা Tie বাছুন" }, 400);
        const outcome = pick(["player", "banker", "player", "banker", "tie"]);
        multiplier = choice === outcome ? (outcome === "tie" ? 8 : 1.95) : 0;
        result = "ডিলারের ফলাফল: " + outcome.toUpperCase();
        detail = "লাইভ টেবিল · আপনার পছন্দ " + choice.toUpperCase();
      } else {
        return json({ error: "এই গেমটি সমর্থিত নয়" }, 400);
      }

      const payout = Math.floor(bet * multiplier);
      const debit = await env.DB.prepare(
        "UPDATE users SET balance=balance-? WHERE id=? AND balance>=?"
      ).bind(bet, user.id, bet).run();
      if (!debit.meta.changes) return json({ error: "পর্যাপ্ত Coin নেই" }, 400);

      try {
        if (payout) await env.DB.prepare(
          "UPDATE users SET balance=balance+? WHERE id=?"
        ).bind(payout, user.id).run();
        const bal = await env.DB.prepare("SELECT balance FROM users WHERE id=?").bind(user.id).first();
        const roundId = uid();
        await ensureSchemaOnce('rebate', ensureRebateSchema, env);
        await env.DB.batch([
          env.DB.prepare("INSERT INTO game_rounds(id,user_id,game_id,game_type,bet_amount,multiplier,payout) VALUES(?,?,?,?,?,?,?)")
            .bind(roundId, user.id, gameId, "minigame", bet, multiplier, payout),
          env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) VALUES(?,?,?,?,?,?)")
            .bind(uid(), user.id, "game", -bet, bal.balance - payout, game.name + " বেট"),
          ...(payout ? [env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) VALUES(?,?,?,?,?,?)")
            .bind(uid(), user.id, "win", payout, bal.balance, game.name + " জয়")] : [])
        ]);
        return json({ ok: true, multiplier, payout, balance: bal.balance, result, detail, roundId });
      } catch (e) {
        await env.DB.prepare("UPDATE users SET balance=balance+? WHERE id=?").bind(bet - payout, user.id).run();
        throw e;
      }
    }

    /* CRASH: GLOBAL STATE */

    if (p === "/api/crash/state" && method === "POST") {
      const { gameId } = await req.json();

      const game = await env.DB.prepare(`
        SELECT id FROM games
        WHERE id=? AND active=1 AND game_type='aviator'
      `).bind(gameId).first();

      if (!game) {
        return json({ error: "Crash গেম পাওয়া যায়নি" }, 404);
      }

      return json(await crashState(env, gameId));
    }

    /* CRASH: LIVE BETS, MY BETS AND TOP */
    if (p === "/api/crash/feed" && method === "POST") {
      if (!user) return json({ error: "লগইন করুন" }, 401);
      const body = await req.json();
      const gameId = String(body.gameId || "");
      const mode = String(body.mode || "all");
      const sessionId = String(body.sessionId || "");
      if (!gameId || !["all","my","top"].includes(mode)) return json({ error: "সঠিক Feed অনুরোধ দিন" }, 400);
      if (mode === "all") {
        if (!sessionId) return json({ bets: [], total: 0 });
        const latest = await env.DB.prepare(
          "SELECT id FROM crash_sessions WHERE game_id=? ORDER BY created_at DESC LIMIT 1"
        ).bind(gameId).first();
        if (!latest || latest.id !== sessionId) return json({ bets: [], total: 0 });
        const rows = await env.DB.prepare(`
          WITH ranked_bets AS (
            SELECT cr.id,u.username,cr.bet_amount,cr.status,cr.cashout_multiplier,cr.payout,cr.created_at,
              ROW_NUMBER() OVER (PARTITION BY cr.user_id ORDER BY cr.bet_amount DESC,cr.created_at DESC) AS user_rank
            FROM crash_rounds cr
            JOIN users u ON u.id=cr.user_id
            WHERE cr.game_id=? AND cr.session_id=?
          )
          SELECT id,username,bet_amount,status,cashout_multiplier,payout,created_at
          FROM ranked_bets
          WHERE user_rank=1
          ORDER BY bet_amount DESC,created_at ASC
          LIMIT 50
        `).bind(gameId,sessionId).all();
        return json({ bets: rows.results || [], total: (rows.results || []).length });
      }
      if (mode === "my") {
        const rows = await env.DB.prepare(`
          SELECT id,bet_amount,status,cashout_multiplier,payout,created_at
          FROM crash_rounds WHERE user_id=? AND game_id=?
          ORDER BY created_at DESC LIMIT 50
        `).bind(user.id,gameId).all();
        return json({ bets: rows.results || [] });
      }
      const period = String(body.period || "day");
      const bangladeshNow = new Date(Date.now()+6*60*60*1000);
      if (period === "year") { bangladeshNow.setUTCMonth(0,1); bangladeshNow.setUTCHours(0,0,0,0); }
      else if (period === "month") { bangladeshNow.setUTCDate(1); bangladeshNow.setUTCHours(0,0,0,0); }
      else bangladeshNow.setUTCHours(0,0,0,0);
      const since = new Date(bangladeshNow.getTime()-6*60*60*1000).toISOString().slice(0,19).replace("T"," ");
      const [wins,biggest,multipliers] = await Promise.all([
        env.DB.prepare(`
          SELECT cr.id,u.username,cr.bet_amount,cr.status,cr.cashout_multiplier,cr.payout,cr.created_at
          FROM crash_rounds cr JOIN users u ON u.id=cr.user_id
          WHERE cr.game_id=? AND cr.status='cashed_out' AND cr.payout>0
            AND cr.created_at>=?
          ORDER BY cr.payout DESC LIMIT 20
        `).bind(gameId,since).all(),
        env.DB.prepare(`
          SELECT cr.id,u.username,cr.bet_amount,cr.status,cr.cashout_multiplier,cr.payout,cr.created_at
          FROM crash_rounds cr JOIN users u ON u.id=cr.user_id
          WHERE cr.game_id=? AND cr.status='cashed_out' AND cr.payout>0
            AND cr.created_at>=?
          ORDER BY cr.bet_amount DESC LIMIT 20
        `).bind(gameId,since).all(),
        env.DB.prepare(`
          SELECT cr.id,u.username,cr.bet_amount,cr.status,cr.cashout_multiplier,cr.payout,cr.created_at
          FROM crash_rounds cr JOIN users u ON u.id=cr.user_id
          WHERE cr.game_id=? AND cr.status='cashed_out' AND cr.cashout_multiplier>0
            AND cr.created_at>=?
          ORDER BY cr.cashout_multiplier DESC LIMIT 20
        `).bind(gameId,since).all()
      ]);
      return json({ topHugeWins: wins.results || [], topBiggestWins: biggest.results || [], topMultipliers: multipliers.results || [] });
    }

    /* CRASH: PLACE BET */

    if (p === "/api/crash/start" && method === "POST") {
      const { gameId, betAmount } = await req.json();
      const bet = Number(betAmount);

      if (!Number.isSafeInteger(bet) || bet < 1 || bet > 1000000) {
        return json({
          error: "বেট ১ থেকে ১০,০০,০০০ ক্রেডিটের মধ্যে দিন"
        }, 400);
      }

      const session = await env.DB.prepare(`
        SELECT cs.*,g.name AS game_name
        FROM crash_sessions cs
        JOIN games g ON g.id=cs.game_id
        WHERE cs.game_id=? AND cs.status='active'
          AND g.active=1 AND g.game_type='aviator'
        ORDER BY cs.created_at DESC
        LIMIT 1
      `).bind(gameId).first();

      if (!session) {
        return json({ error: "Crash গেম বা রাউন্ড পাওয়া যায়নি" }, 404);
      }
      const now = Date.now();
      if (now >= Number(session.start_ms)) {
        return json({
          error: "বেট করার সময় শেষ, পরের রাউন্ডে চেষ্টা করুন"
        }, 409);
      }

      const current = Math.exp(
        Math.max(0, now - Number(session.start_ms)) / 12000
      );

      if (current >= Number(session.crash_multiplier)) {
        return json({
          error: "রাউন্ড শেষ হয়ে গেছে, পরের রাউন্ডে চেষ্টা করুন"
        }, 409);
      }

      const debit = await env.DB.prepare(`
        UPDATE users SET balance=balance-?
        WHERE id=? AND balance>=?
      `).bind(bet, user.id, bet).run();

      if (!debit.meta.changes) {
        return json({ error: "পর্যাপ্ত ক্রেডিট নেই" }, 400);
      }

      const roundId = uid();

      try {
        const ins = await env.DB.prepare(`
          INSERT INTO crash_rounds
          (id,user_id,game_id,bet_amount,crash_multiplier,
           start_ms,status,session_id)
          SELECT ?,?,?,?,?,?,'active',?
          WHERE EXISTS (
            SELECT 1 FROM crash_sessions
            WHERE id=? AND status='active'
              AND start_ms>? AND crash_multiplier>?
          )
        `).bind(
          roundId, user.id, gameId, bet, session.crash_multiplier,
          session.start_ms, session.id, session.id, Date.now(), current
        ).run();

        if (!ins.meta.changes) {
          throw new Error("বেট করার সময় শেষ, আবার চেষ্টা করুন");
        }

        const bal = await env.DB.prepare(
          "SELECT balance FROM users WHERE id=?"
        ).bind(user.id).first();

        await env.DB.prepare(`
          INSERT INTO tk_transactions
          (id,user_id,type,amount,balance_after,note)
          VALUES(?,?,?,?,?,?)
        `).bind(
          uid(), user.id, "game", -bet, bal.balance, session.game_name + " বেট"
        ).run();

        return json({
          roundId,
          sessionId: session.id,
          balance: bal.balance
        });
      } catch (e) {
        await env.DB.prepare(
          "UPDATE users SET balance=balance+? WHERE id=?"
        ).bind(bet, user.id).run();
        throw e;
      }
    }

    /* CRASH: CANCEL BET DURING COUNTDOWN */
    if (p === "/api/crash/cancel" && method === "POST") {
      const { roundId } = await req.json();
      if (!roundId) return json({ error: "roundId প্রয়োজন" }, 400);

      const round = await env.DB.prepare(`
        SELECT * FROM crash_rounds
        WHERE id=? AND user_id=? AND status='active'
      `).bind(roundId, user.id).first();

      if (!round) return json({ error: "বাতিল করার মতো সক্রিয় বেট নেই" }, 404);

      const session = await env.DB.prepare(`
        SELECT * FROM crash_sessions
        WHERE id=? AND status='active'
      `).bind(round.session_id).first();

      if (!session || Date.now() >= Number(session.start_ms)) {
        return json({ error: "কাউন্টডাউন শেষ, এখন বেট বাতিল করা যাবে না" }, 409);
      }

      const cancelled = await env.DB.prepare(`
        UPDATE crash_rounds SET status='cancelled', payout=0
        WHERE id=? AND user_id=? AND status='active'
          AND EXISTS (
            SELECT 1 FROM crash_sessions
            WHERE id=crash_rounds.session_id AND status='active' AND start_ms>?
          )
      `).bind(roundId, user.id, Date.now()).run();

      if (!cancelled.meta.changes) {
        return json({ error: "কাউন্টডাউন শেষ, বেট বাতিল করা যায়নি" }, 409);
      }

      await env.DB.prepare(`
        UPDATE users SET balance=balance+? WHERE id=?
      `).bind(Number(round.bet_amount), user.id).run();

      const bal = await env.DB.prepare(`
        SELECT balance FROM users WHERE id=?
      `).bind(user.id).first();

      await env.DB.prepare(`
        INSERT INTO tk_transactions
        (id,user_id,type,amount,balance_after,note)
        VALUES(?,?,?,?,?,?)
      `).bind(
        uid(), user.id, "refund", Number(round.bet_amount),
        bal.balance, "Aviator বেট বাতিলের রিফান্ড"
      ).run();

      return json({ ok: true, balance: bal.balance });
    }

    /* CRASH: UPDATE BET STATUS */

    if (p === "/api/crash/tick" && method === "POST") {
      const { roundId, gameId } = await req.json();

      if (!roundId) {
        if (!gameId) {
          return json({ error: "gameId প্রয়োজন" }, 400);
        }

        return json(await crashState(env, gameId));
      }

      const round = await env.DB.prepare(`
        SELECT *
        FROM crash_rounds
        WHERE id=? AND user_id=?
      `).bind(roundId, user.id).first();

      if (!round) {
        return json({ error: "রাউন্ড পাওয়া যায়নি" }, 404);
      }

      // A bet-status check must not rebuild the full global game state.
      if (round.session_id) {
        const session = await env.DB.prepare(
          "SELECT * FROM crash_sessions WHERE id=?"
        ).bind(round.session_id).first();

        if (session && session.status === "active") {
          await finishCrashSession(env, session);
        }
      }

      const latest = await env.DB.prepare(`
        SELECT status,payout,cashout_multiplier
        FROM crash_rounds WHERE id=?
      `).bind(roundId).first();

      const bal = latest.status === "active" ? null : await env.DB.prepare(`
        SELECT balance FROM users WHERE id=?
      `).bind(user.id).first();

      return json({
        betStatus: latest.status,
        payout: latest.payout || 0,
        multiplier: latest.cashout_multiplier || round.crash_multiplier,
        ...(bal ? { balance: bal.balance } : {}),
        roundId
      });
    }

    /* CRASH: CASH OUT */

    if (p === "/api/crash/cashout" && method === "POST") {
      const { roundId, clickedAt } = await req.json();
      const receivedAt = Date.now();
      // Accept a recent click timestamp only within a short bounded window.
      // This compensates for ordinary request transit time without trusting
      // arbitrary client timestamps or allowing future cash-outs.
      const suppliedClickAt = Number(clickedAt);
      const effectiveClickAt = Number.isFinite(suppliedClickAt)
        && suppliedClickAt <= receivedAt + 100
        && suppliedClickAt >= receivedAt - 1200
        ? Math.min(suppliedClickAt, receivedAt)
        : receivedAt;

      const round = await env.DB.prepare(`
        SELECT *
        FROM crash_rounds
        WHERE id=? AND user_id=?
      `).bind(roundId, user.id).first();

      if (!round) {
        return json({ error: "রাউন্ড পাওয়া যায়নি" }, 404);
      }

      const session = round.session_id
        ? await env.DB.prepare(`
            SELECT * FROM crash_sessions WHERE id=?
          `).bind(round.session_id).first()
        : null;

      if (!session || session.status !== "active") {
        if (session) {
          await finishCrashSession(env, session);
        }

        const f = await env.DB.prepare(`
          SELECT * FROM crash_rounds WHERE id=?
        `).bind(roundId).first();

        const b = await env.DB.prepare(`
          SELECT balance FROM users WHERE id=?
        `).bind(user.id).first();

        return json({
          status: f.status,
          multiplier: f.cashout_multiplier || round.crash_multiplier,
          payout: f.payout || 0,
          balance: b.balance
        });
      }

      if (Date.now() < Number(session.start_ms)) {
        return json({
          error: "প্লেন এখনো উড়তে শুরু করেনি"
        }, 409);
      }

      const current = Number(
        Math.exp(
          Math.max(0, effectiveClickAt - Number(session.start_ms)) / 12000
        ).toFixed(2)
      );

      if (current >= Number(session.crash_multiplier)) {
        await finishCrashSession(env, session);

        const f = await env.DB.prepare(`
          SELECT * FROM crash_rounds WHERE id=?
        `).bind(roundId).first();

        const b = await env.DB.prepare(`
          SELECT balance FROM users WHERE id=?
        `).bind(user.id).first();

        return json({
          status: f.status,
          multiplier: session.crash_multiplier,
          payout: 0,
          balance: b.balance
        });
      }

      const payout = Math.round(Number(round.bet_amount) * current * 100) / 100;

      // Ensure the rebate trigger exists before recording a cashed-out Aviator round.
      await ensureSchemaOnce('rebate', ensureRebateSchema, env);
      await env.DB.batch([
        // Use the same transaction-scoped lock as crash settlement to prevent a cash-out/settlement deadlock.
        ...(env.DB.dialect === "postgres"
          ? [env.DB.prepare("SELECT pg_advisory_xact_lock(777, hashtext(?))").bind("tk777-crash:" + session.id)]
          : []),
        env.DB.prepare(`
          UPDATE crash_rounds
          SET status='cashed_out',
              cashout_multiplier=?,
              payout=?
          WHERE id=?
            AND user_id=?
            AND status='active'
            AND EXISTS (
              SELECT 1 FROM crash_sessions
              WHERE id=? AND status='active'
                AND crash_multiplier>?
            )
        `).bind(
          current, payout, roundId, user.id,
          session.id, current
        ),

        env.DB.prepare(`
          UPDATE users
          SET balance=balance+?
          WHERE id=?
            AND EXISTS (
              SELECT 1 FROM crash_rounds
              WHERE id=? AND status='cashed_out' AND settled=0
            )
        `).bind(payout, user.id, roundId),

        env.DB.prepare(`
          INSERT INTO tk_transactions
          (id,user_id,type,amount,balance_after,note)
          SELECT ?,?,'win',?,balance,?
          FROM users
          WHERE id=?
            AND EXISTS (
              SELECT 1 FROM crash_rounds
              WHERE id=? AND status='cashed_out' AND settled=0
            )
        `).bind(
          uid(), user.id, payout,
          "Crash গেমে Cash Out",
          user.id, roundId
        ),

        env.DB.prepare(`
          INSERT OR IGNORE INTO game_rounds
          (id,user_id,game_id,game_type,bet_amount,multiplier,payout)
          SELECT id,user_id,game_id,'aviator',
                 bet_amount,cashout_multiplier,payout
          FROM crash_rounds
          WHERE id=? AND status='cashed_out' AND settled=0
        `).bind(roundId),

        env.DB.prepare(`
          UPDATE crash_rounds
          SET settled=1
          WHERE id=? AND status='cashed_out' AND settled=0
        `).bind(roundId)
      ]);

      const f = await env.DB.prepare(`
        SELECT * FROM crash_rounds WHERE id=?
      `).bind(roundId).first();

      const b = await env.DB.prepare(`
        SELECT balance FROM users WHERE id=?
      `).bind(user.id).first();

      return json({
        status: f.status,
        multiplier: f.cashout_multiplier || f.crash_multiplier,
        payout: f.payout || 0,
        balance: b.balance
      });
    }

    /* ADMIN AVIATOR ROUND CONTROL */

    if (p === "/api/admin/aviator-control" && method === "GET") {
      if (!await admin()) {
        return json({ error: "Admin access প্রয়োজন" }, 403);
      }

      const game = await env.DB.prepare(`
        SELECT id FROM games
        WHERE id='aviator' AND active=1 AND game_type='aviator'
        LIMIT 1
      `).first();

      if (!game) return json({ error: "Aviator game পাওয়া যায়নি" }, 404);

      const state = await crashState(env, game.id);
      const current = await env.DB.prepare(`
        SELECT crash_multiplier,status,start_ms
        FROM crash_sessions WHERE id=?
      `).bind(state.sessionId).first();

      let next = await env.DB.prepare(`
        SELECT value FROM settings WHERE key='aviator_next_crash_multiplier'
      `).first();

      if (!next || !Number.isFinite(Number(next.value)) || Number(next.value) < 1.01 || Number(next.value) > 10000) {
        const value = Number((1.05 + Math.pow(rand(), 2.2) * 8.95).toFixed(2));
        await env.DB.prepare(`
          INSERT INTO settings(key,value)
          VALUES('aviator_next_crash_multiplier',?)
          ON CONFLICT(key) DO UPDATE SET value=excluded.value
        `).bind(String(value)).run();
        next = { value: String(value) };
      }

      return json({
        currentRound: current ? {
          crashMultiplier: Number(current.crash_multiplier),
          status: state.status,
          multiplier: Number(state.multiplier || 1),
          startMs: Number(current.start_ms)
        } : null,
        nextCrashMultiplier: Number(next.value)
      });
    }

    if (p === "/api/admin/aviator-control" && method === "POST") {
      if (!await admin()) {
        return json({ error: "Admin access প্রয়োজন" }, 403);
      }

      const { multiplier } = await req.json();
      const value = Number(multiplier);

      if (!Number.isFinite(value) || value < 1.01 || value > 10000) {
        return json({ error: "Multiplier 1.01x থেকে 10000.00x-এর মধ্যে দিন" }, 400);
      }

      const normalized = Number(value.toFixed(2));
      await env.DB.prepare(`
        INSERT INTO settings(key,value)
        VALUES('aviator_next_crash_multiplier',?)
        ON CONFLICT(key) DO UPDATE SET value=excluded.value
      `).bind(String(normalized)).run();

      return json({ ok: true, nextCrashMultiplier: normalized });
    }

    if (p === "/api/admin/vip-settings" && method === "GET") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      const row=await env.DB.prepare("SELECT value FROM settings WHERE key='vip_tiers'").first();
      const defaults=[{level:1,name:"Silver",deposit:50000,turnover:0},{level:2,name:"Gold",deposit:150000,turnover:0},{level:3,name:"Platinum",deposit:500000,turnover:0},{level:4,name:"Diamond",deposit:2000000,turnover:0}];
      let tiers=defaults;try{const parsed=JSON.parse(String(row?.value||""));if(Array.isArray(parsed)&&parsed.length===4)tiers=parsed;}catch{}
      return json({tiers});
    }
    if (p === "/api/admin/vip-settings" && method === "POST") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      const body=await req.json(),tiers=body.tiers;
      if(!Array.isArray(tiers)||tiers.length!==4)return json({error:"চারটি VIP লেভেলের তথ্য দিন"},400);
      const names=["Silver","Gold","Platinum","Diamond"],clean=[];
      for(let i=0;i<4;i++){const item=tiers[i],deposit=Number(item?.deposit),turnover=Number(item?.turnover);
        if(!Number.isSafeInteger(deposit)||deposit<1||deposit>1000000000||!Number.isSafeInteger(turnover)||turnover<1||turnover>10000000000)return json({error:"প্রতিটি VIP লেভেলের Deposit ও Turnover সঠিক পূর্ণসংখ্যা হতে হবে"},400);
        clean.push({level:i+1,name:names[i],deposit,turnover});}
      for(let i=1;i<clean.length;i++)if(clean[i].deposit<=clean[i-1].deposit||clean[i].turnover<=clean[i-1].turnover)return json({error:"উচ্চ VIP লেভেলের Deposit ও Turnover আগের লেভেলের চেয়ে বেশি হতে হবে"},400);
      await env.DB.prepare("INSERT INTO settings(key,value) VALUES('vip_tiers',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify(clean)).run();
      return json({ok:true,tiers:clean});
    }

    if (p === "/api/presence/heartbeat" && method === "POST") {
      const user = await currentUser(req, env);
      if (!user) return json({error:"লগইন করুন"},401);
      if (String(user.role || "").toLowerCase() !== "admin") {
        await env.DB.prepare("CREATE TABLE IF NOT EXISTS tk777_user_presence (user_id TEXT PRIMARY KEY,last_seen_at BIGINT NOT NULL)").run();
        await env.DB.prepare("INSERT INTO tk777_user_presence(user_id,last_seen_at) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET last_seen_at=excluded.last_seen_at").bind(String(user.id),Date.now()).run();
      }
      return json({ok:true});
    }

    if (p === "/api/admin/online-users" && method === "GET") {
      if (!await requireAdmin(req,env)) return json({error:"Admin access প্রয়োজন"},403);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS tk777_user_presence (user_id TEXT PRIMARY KEY,last_seen_at BIGINT NOT NULL)").run();
      const cutoff=Date.now()-90000;
      const [total,onlineCount,online]=await Promise.all([
        env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE role IS NULL OR LOWER(role)<>'admin'").first(),
        env.DB.prepare("SELECT COUNT(*) AS n FROM users u INNER JOIN tk777_user_presence p ON p.user_id=CAST(u.id AS TEXT) WHERE (u.role IS NULL OR LOWER(u.role)<>'admin') AND p.last_seen_at>=?").bind(cutoff).first(),
        env.DB.prepare("SELECT u.id,u.username,u.email,p.last_seen_at FROM users u INNER JOIN tk777_user_presence p ON p.user_id=CAST(u.id AS TEXT) WHERE (u.role IS NULL OR LOWER(u.role)<>'admin') AND p.last_seen_at>=? ORDER BY p.last_seen_at DESC LIMIT 200").bind(cutoff).all()
      ]);
      return json({totalUsers:Number(total?.n||0),onlineUsers:online.results||[],onlineCount:Number(onlineCount?.n||0)});
    }

    /* ADMIN OVERVIEW */

    if (p === "/api/admin/overview") {
      if (!await admin()) {
        return json({ error: "Admin access প্রয়োজন" }, 403);
      }

      const [u, g, c, t] = await Promise.all([
        env.DB.prepare("SELECT COUNT(*) n FROM users").first(),
        env.DB.prepare("SELECT COUNT(*) n FROM games").first(),
        env.DB.prepare("SELECT COUNT(*) n FROM categories").first(),
        env.DB.prepare("SELECT COUNT(*) n FROM game_rounds").first()
      ]);

      return json({
        users: u.n,
        games: g.n,
        categories: c.n,
        rounds: t.n
      });
    }

    /* ADMIN USERS */

    if (p === "/api/admin/users") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      await env.DB.prepare("ALTER TABLE users ADD COLUMN wallet_number TEXT NOT NULL DEFAULT ''").run().catch(() => {});
      await env.DB.prepare("ALTER TABLE users ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0").run().catch(()=>{});
      await env.DB.prepare("ALTER TABLE users ADD COLUMN suspension_message TEXT NOT NULL DEFAULT ''").run().catch(()=>{});
      const q = String(url.searchParams.get("q") || "").trim().slice(0, 40);
      const rows = q
        ? await env.DB.prepare("SELECT id,username,email,balance,role,created_at,wallet_number,COALESCE(suspended,0) AS suspended,COALESCE(suspension_message,'') AS suspension_message FROM users WHERE username LIKE ? OR email LIKE ? ORDER BY created_at DESC LIMIT 100").bind("%" + q + "%", "%" + q + "%").all()
        : await env.DB.prepare("SELECT id,username,email,balance,role,created_at,wallet_number,COALESCE(suspended,0) AS suspended,COALESCE(suspension_message,'') AS suspension_message FROM users ORDER BY created_at DESC LIMIT 100").all();
      return json({ users: rows.results || [] });
    }

    if(p==="/api/admin/user-suspension"&&method==="POST"){
      if(!await admin())return json({error:"Admin access প্রয়োজন"},403);
      await env.DB.prepare("ALTER TABLE users ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0").run().catch(()=>{});
      await env.DB.prepare("ALTER TABLE users ADD COLUMN suspension_message TEXT NOT NULL DEFAULT ''").run().catch(()=>{});
      const b=await req.json(),userId=String(b.userId||"").trim(),suspended=b.suspended===true,message=String(b.message||"").trim().slice(0,500);
      if(!userId)return json({error:"ইউজার নির্বাচন করুন"},400);
      const target=await env.DB.prepare("SELECT id,role FROM users WHERE id=?").bind(userId).first();
      if(!target)return json({error:"ইউজার পাওয়া যায়নি"},404);
      if(target.role==="admin")return json({error:"অ্যাডমিন অ্যাকাউন্ট Suspend করা যাবে না"},400);
      if(suspended&&!message)return json({error:"Suspend করার কারণ লিখুন"},400);
      await env.DB.prepare("UPDATE users SET suspended=?,suspension_message=? WHERE id=?").bind(suspended?1:0,suspended?message:"",userId).run();
      if(suspended)await env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(userId).run();
      return json({ok:true,suspended,message:suspended?message:""});
    }

    if (p.startsWith("/api/admin/users/") && method === "GET") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      const userId = decodeURIComponent(p.slice("/api/admin/users/".length));
      await env.DB.prepare("ALTER TABLE users ADD COLUMN wallet_number TEXT NOT NULL DEFAULT ''").run().catch(() => {});
      for (const [c,d] of [["display_name","TEXT NOT NULL DEFAULT ''"],["whatsapp_number","TEXT NOT NULL DEFAULT ''"],["facebook_url","TEXT NOT NULL DEFAULT ''"],["gmail","TEXT NOT NULL DEFAULT ''"]]) await env.DB.prepare("ALTER TABLE users ADD COLUMN "+c+" "+d).run().catch(()=>{});
      await env.DB.prepare("ALTER TABLE users ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0").run().catch(()=>{}); await env.DB.prepare("ALTER TABLE users ADD COLUMN suspension_message TEXT NOT NULL DEFAULT ''").run().catch(()=>{});
      const target = await env.DB.prepare("SELECT id,username,display_name,email,whatsapp_number,facebook_url,gmail,balance,role,created_at,wallet_number,suspended,suspension_message FROM users WHERE id=?").bind(userId).first();
      if (!target) return json({ error: "ইউজার পাওয়া যায়নি" }, 404);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS bank_accounts (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,slot INTEGER NOT NULL,method TEXT NOT NULL,number TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,slot))").run();
      const walletRows=await env.DB.prepare("SELECT id,method,number,slot,created_at FROM bank_accounts WHERE user_id=? ORDER BY slot ASC").bind(userId).all();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS demo_deposits (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,method TEXT NOT NULL,amount INTEGER NOT NULL,demo_reference TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS demo_withdrawals (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,method TEXT NOT NULL,amount INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,reviewed_at TEXT,reviewed_by TEXT)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS coin_requests (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,amount INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,reviewed_at TEXT,reviewed_by TEXT)").run();
      await ensureWithdrawalNumberSchema(env);
      const [transactions, rounds, crashRounds, deposits, withdrawals, coinRequests] = await Promise.all([
        env.DB.prepare("SELECT id,type,amount,balance_after,note,created_at FROM tk_transactions WHERE user_id=? ORDER BY created_at DESC LIMIT 100").bind(userId).all(),
        env.DB.prepare("SELECT id,game_id,game_type,bet_amount,multiplier,payout,created_at FROM game_rounds WHERE user_id=? ORDER BY created_at DESC LIMIT 100").bind(userId).all(),
        env.DB.prepare("SELECT id,game_id,bet_amount,crash_multiplier,status,cashout_multiplier,payout,created_at FROM crash_rounds WHERE user_id=? ORDER BY created_at DESC LIMIT 100").bind(userId).all(),
        env.DB.prepare("SELECT id,method,amount,demo_reference,status,created_at FROM demo_deposits WHERE user_id=? ORDER BY created_at DESC LIMIT 50").bind(userId).all(),
        env.DB.prepare("SELECT id,method,amount,withdrawal_number,status,created_at,reviewed_at FROM demo_withdrawals WHERE user_id=? ORDER BY created_at DESC LIMIT 50").bind(userId).all(),
        env.DB.prepare("SELECT id,amount,status,created_at,reviewed_at FROM coin_requests WHERE user_id=? ORDER BY created_at DESC LIMIT 50").bind(userId).all()
      ]);
      return json({
        user: target,
        walletAccounts: walletRows.results || [],
        documents: {
          transactions: transactions.results || [],
          gameRounds: rounds.results || [],
          crashRounds: crashRounds.results || [],
          demoDeposits: deposits.results || [],
          demoWithdrawals: withdrawals.results || [],
          coinRequests: coinRequests.results || []
        }
      });
    }

    if (p === "/api/admin/user-bank-account" && method === "POST") {
      if(!await admin())return json({error:"Admin access প্রয়োজন"},403);
      const body=await req.json(),id=String(body.id||""),userId=String(body.userId||""),number=String(body.number||"").replace(/\\D/g,"");
      if(!id||!userId||!/^01[3-9]\\d{8}$/.test(number))return json({error:"সঠিক ১১ সংখ্যার বাংলাদেশি নম্বর দিন"},400);
      const account=await env.DB.prepare("SELECT id,user_id FROM bank_accounts WHERE id=? AND user_id=?").bind(id,userId).first();
      if(!account)return json({error:"ওয়ালেট নম্বরটি পাওয়া যায়নি"},404);
      const duplicate=await env.DB.prepare("SELECT id FROM bank_accounts WHERE number=? AND method=(SELECT method FROM bank_accounts WHERE id=?) AND id<>? LIMIT 1").bind(number,id,id).first();
      if(duplicate)return json({error:"এই নম্বরটি একই পেমেন্ট পদ্ধতিতে আগে থেকেই যুক্ত আছে"},409);
      await env.DB.prepare("UPDATE bank_accounts SET number=? WHERE id=? AND user_id=?").bind(number,id,userId).run();
      return json({ok:true,number});
    }

    if (p === "/api/admin/user-wallet-number" && method === "POST") {
      if(!await admin())return json({error:"Admin access প্রয়োজন"},403);
      await env.DB.prepare("ALTER TABLE users ADD COLUMN wallet_number TEXT NOT NULL DEFAULT ''").run().catch(() => {});
      const body=await req.json(),userId=String(body.userId||""),walletNumber=String(body.walletNumber||"").trim();
      if(!userId||!/^[0-9+ -]{8,20}$/.test(walletNumber))return json({error:"সঠিক ইউজার ও ওয়ালেট নম্বর দিন"},400);
      const result=await env.DB.prepare("UPDATE users SET wallet_number=? WHERE id=?").bind(walletNumber,userId).run();
      if(!result.meta?.changes)return json({error:"ইউজার পাওয়া যায়নি"},404);
      return json({ok:true,walletNumber});
    }
    if (p === "/api/admin/reset-all-user-balances" && method === "POST") {
      const adminUser = await admin();
      if (!adminUser) return json({ error: "Admin access প্রয়োজন" }, 403);
      const body = await req.json();
      if (body.confirmText !== "RESET_ALL_USER_BALANCES") {
        return json({ error: "নিশ্চিতকরণ সঠিক নয়" }, 400);
      }
      const result = await env.DB.prepare(
        "UPDATE users SET balance=0 WHERE COALESCE(LOWER(role),'user') <> 'admin' AND balance <> 0"
      ).run();
      return json({ ok: true, updatedUsers: Number(result.meta?.changes || 0) });
    }

    if (p === "/api/admin/user-balance-set" && method === "POST") {
      const adminUser = await admin();
      if (!adminUser) return json({ error: "Admin access প্রয়োজন" }, 403);
      const body = await req.json();
      const userId = String(body.userId || "");
      const nextBalance = Number(body.balance);
      if (!userId || !Number.isSafeInteger(nextBalance) || nextBalance < 0 || nextBalance > 1000000000) {
        return json({ error: "০ থেকে ১০০ কোটি পর্যন্ত সঠিক পূর্ণসংখ্যা দিন" }, 400);
      }
      const current = await env.DB.prepare("SELECT balance FROM users WHERE id=?").bind(userId).first();
      if (!current) return json({ error: "ইউজার পাওয়া যায়নি" }, 404);
      const delta = nextBalance - Number(current.balance);
      const updated = await env.DB.prepare("UPDATE users SET balance=? WHERE id=? AND balance=?").bind(nextBalance, userId, current.balance).run();
      if (!updated.meta?.changes) return json({ error: "ব্যালেন্স অন্য অনুরোধে পরিবর্তিত হয়েছে। আবার চেষ্টা করুন।" }, 409);
      const note=String(body.note||"Admin directly set coin balance").slice(0,160),txId=uid();
      await env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) VALUES(?,?,?,?,?,?)").bind(txId,userId,"admin_balance_set",delta,nextBalance,note).run();
      await createInternalMessage(env,userId,"অ্যাডমিন ব্যালেন্স আপডেট",(delta>=0?"+":"")+delta+" টাকা ব্যালেন্স পরিবর্তন হয়েছে। কারণ: "+note,"balance","transaction-"+txId);
      return json({ok:true,balance:nextBalance,previousBalance:Number(current.balance)});
    }

    /* ADMIN BALANCE */

    if (p === "/api/admin/balance" && method === "POST") {
      if (!await admin()) {
        return json({ error: "Admin access প্রয়োজন" }, 403);
      }

      const { userId, amount, note } = await req.json();
      const n = Math.floor(Number(amount));

      if (
        !Number.isSafeInteger(n) ||
        n === 0 ||
        Math.abs(n) > 10000000
      ) {
        return json({ error: "সঠিক পরিমাণ দিন" }, 400);
      }

      const res = await env.DB.prepare(`
        UPDATE users
        SET balance=balance+?
        WHERE id=? AND balance+?>=0
      `).bind(n, userId, n).run();

      if (!res.meta.changes) {
        return json({
          error: "ইউজার পাওয়া যায়নি অথবা ব্যালেন্স অপর্যাপ্ত"
        }, 400);
      }

      const u = await env.DB.prepare(`
        SELECT balance FROM users WHERE id=?
      `).bind(userId).first();

      const reason=String(note||"Admin credit adjustment").slice(0,160),txId=uid();
      await env.DB.prepare(`
        INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) VALUES(?,?,?,?,?,?)
      `).bind(txId,userId,"admin_adjustment",n,u.balance,reason).run();
      await createInternalMessage(env,userId,"অ্যাডমিন ব্যালেন্স আপডেট",(n>=0?"+":"")+n+" টাকা ব্যালেন্স পরিবর্তন হয়েছে। কারণ: "+reason,"balance","transaction-"+txId);
      return json({ok:true,balance:u.balance});
    }

    if (p === "/api/admin/user-password-reset" && method === "POST") {
      const adminUser = await admin();
      if (!adminUser) return json({ error: "Admin access প্রয়োজন" }, 403);
      const body = await req.json();
      const userId = String(body.userId || "");
      const newPassword = String(body.newPassword || "");
      if (!userId || newPassword.length < 6 || newPassword.length > 128) {
        return json({ error: "নতুন পাসওয়ার্ড কমপক্ষে ৬ এবং সর্বোচ্চ ১২৮ অক্ষরের হতে হবে" }, 400);
      }
      const target = await env.DB.prepare("SELECT id FROM users WHERE id=? AND role!='admin'").bind(userId).first();
      if (!target) return json({ error: "ইউজার পাওয়া যায়নি অথবা এই অ্যাকাউন্ট রিসেট করা যাবে না" }, 404);
      const salt = uid();
      const passwordHash = await passHash(newPassword, salt);
      const updated = await env.DB.prepare("UPDATE users SET password_hash=?,password_salt=? WHERE id=? AND role!='admin'").bind(passwordHash, salt, userId).run();
      if (!updated.meta?.changes) return json({ error: "পাসওয়ার্ড পরিবর্তন করা যায়নি" }, 500);
      await env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(userId).run();
      return json({ ok: true, message: "পাসওয়ার্ড রিসেট হয়েছে; পুরোনো সব লগইন সেশন বন্ধ করা হয়েছে" });
    }

    /* ADMIN CATEGORIES */

    if (p === "/api/admin/categories" && method === "GET") {
      if (!await admin()) {
        return json({ error: "Admin access প্রয়োজন" }, 403);
      }

      const rows = await env.DB.prepare(`
        SELECT * FROM categories ORDER BY sort_order
      `).all();

      return json({ categories: rows.results });
    }

    if (p === "/api/admin/categories" && method === "POST") {
      if (!await admin()) {
        return json({ error: "Admin access প্রয়োজন" }, 403);
      }

      const { id, name, image_url, sort_order } = await req.json();

      if (!name) {
        return json({ error: "ক্যাটাগরির নাম দিন" }, 400);
      }

      await env.DB.prepare(`
        INSERT INTO categories(id,name,image_url,sort_order)
        VALUES(?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET
          name=excluded.name,
          image_url=excluded.image_url,
          sort_order=excluded.sort_order,
          active=1
      `).bind(
        id || uid(),
        String(name).slice(0, 80),
        String(image_url || "").slice(0, 1000),
        Number(sort_order) || 0
      ).run();

      return json({ ok: true });
    }

    if (p.startsWith("/api/admin/categories/") && method === "DELETE") {
      if (!await admin()) {        return json({ error: "Admin access প্রয়োজন" }, 403);
      }

      await env.DB.prepare(`
        UPDATE categories SET active=0 WHERE id=?
      `).bind(p.split("/").pop()).run();

      return json({ ok: true });
    }

    /* ADMIN GAMES */

    if (p === "/api/admin/games" && method === "GET") {
      if (!await admin()) {
        return json({ error: "Admin access প্রয়োজন" }, 403);
      }

      await env.DB.prepare("UPDATE games SET name='Aviator' WHERE id='aviator' AND name='Aviator Free'").run();
      const rows = await env.DB.prepare(`
        SELECT * FROM games ORDER BY sort_order
      `).all();

      return json({ games: rows.results });
    }

    if (p === "/api/admin/games" && method === "POST") {
      if (!await admin()) {
        return json({ error: "Admin access প্রয়োজন" }, 403);
      }

      const {
        id, name, category_id, image_url,
        game_type, html_content, sort_order
      } = await req.json();

      if (!name || !/^[a-z0-9_-]{1,40}$/i.test(String(game_type || ""))) {
        return json({ error: "গেমের নাম ও ধরন দিন" }, 400);
      }

      const html = String(html_content || "");

      if (html.length > 500000) {
        return json({
          error: "HTML ফাইল ৫০০ KB-এর বেশি হতে পারবে না"
        }, 400);
      }

      await env.DB.prepare(`
        INSERT INTO games
        (id,name,category_id,image_url,game_type,html_content,sort_order)
        VALUES(?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET
          name=excluded.name,
          category_id=excluded.category_id,
          image_url=excluded.image_url,
          game_type=excluded.game_type,
          html_content=excluded.html_content,
          sort_order=excluded.sort_order,
          active=1
      `).bind(
        id || uid(),
        String(name).slice(0, 80),
        category_id || null,
        String(image_url || "").slice(0, 1000),
        game_type,
        html,
        Number(sort_order) || 0
      ).run();

      return json({ ok: true });
    }

    if (p === "/api/admin/game-image" && method === "POST") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      const { id, image_url } = await req.json();
      const gameId = String(id || "").trim();
      const imageUrl = String(image_url || "").trim();
      if (!gameId || gameId.length > 80) return json({ error: "সঠিক Game ID দিন" }, 400);
      if (imageUrl.length > 1000 || (imageUrl && !/^https:\/\//i.test(imageUrl))) {
        return json({ error: "Image URL অবশ্যই HTTPS হতে হবে এবং ১০০০ অক্ষরের মধ্যে রাখতে হবে" }, 400);
      }
      const result = await env.DB.prepare("UPDATE games SET image_url=? WHERE id=?").bind(imageUrl, gameId).run();
      if (!result.meta?.changes) return json({ error: "গেম পাওয়া যায়নি" }, 404);
      return json({ ok: true });
    }

    if (p === "/api/admin/game-name" && method === "POST") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      const { id, name } = await req.json();
      const gameId = String(id || "").trim();
      const gameName = String(name || "").trim().slice(0, 80);
      if (!gameId || !gameName) return json({ error: "গেমের ID ও নতুন নাম দিন" }, 400);
      const row = await env.DB.prepare("SELECT id FROM games WHERE id=?").bind(gameId).first();
      if (row) {
        await env.DB.prepare("UPDATE games SET name=? WHERE id=?").bind(gameName, gameId).run();
      } else if (gameId.startsWith("slot-display-")) {
        const current = await env.DB.prepare("SELECT value FROM settings WHERE key='game_name_overrides'").first();
        let overrides = {};
        try {
          overrides = JSON.parse(String(current?.value || "{}"));
        } catch {
          overrides = {};
        }
        overrides[gameId] = gameName;
        await env.DB.prepare("INSERT INTO settings(key,value) VALUES('game_name_overrides',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
          .bind(JSON.stringify(overrides).slice(0, 10000)).run();
      } else {
        return json({ error: "গেম পাওয়া যায়নি" }, 404);
      }
      return json({ ok: true, name: gameName });
    }

    if (p.startsWith("/api/admin/games/") && method === "DELETE") {
      if (!await admin()) {
        return json({ error: "Admin access প্রয়োজন" }, 403);
      }

      await env.DB.prepare(`
        UPDATE games SET active=0 WHERE id=?
      `).bind(p.split("/").pop()).run();

      return json({ ok: true });
    }

    if (p === "/api/admin/demo-deposits" && method === "GET") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS demo_deposits (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,method TEXT NOT NULL,amount INTEGER NOT NULL,demo_reference TEXT NOT NULL,deposit_serial TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
      try { await env.DB.prepare("ALTER TABLE demo_deposits ADD COLUMN deposit_serial TEXT NOT NULL DEFAULT ''").run(); } catch (_) {}
      try { await env.DB.prepare("ALTER TABLE demo_deposits ADD COLUMN payment_channel TEXT NOT NULL DEFAULT ''").run(); } catch (_) {}
      for (const col of ["received_amount REAL NOT NULL DEFAULT 0","handling_fee REAL NOT NULL DEFAULT 0","bonus_amount REAL NOT NULL DEFAULT 0","received_time TEXT","promotions TEXT NOT NULL DEFAULT ''","remarks TEXT NOT NULL DEFAULT ''","wallet_number TEXT NOT NULL DEFAULT ''","bonus_offer_id TEXT NOT NULL DEFAULT ''"]) { try { await env.DB.prepare("ALTER TABLE demo_deposits ADD COLUMN "+col).run(); } catch (_) {} }
      const rows = await env.DB.prepare("SELECT d.id,d.method,d.amount,d.deposit_serial,d.demo_reference,d.payment_channel,d.wallet_number,d.bonus_offer_id,d.status,d.created_at,d.received_amount,d.handling_fee,d.bonus_amount,d.received_time,d.promotions,d.remarks,u.username,u.email,u.balance FROM demo_deposits d JOIN users u ON u.id=d.user_id ORDER BY d.created_at DESC LIMIT 200").all();
      return json({ requests: rows.results || [] });
    }

    if (p === "/api/admin/demo-deposits/review" && method === "POST") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      const body = await req.json();
      const status = String(body.status || "");
      const id = String(body.id || "");
      const receivedAmount = Number(body.received_amount);
      if (!["accepted", "cancelled"].includes(status) || !id) return json({ error: "সঠিক সিদ্ধান্ত দিন" }, 400);
      if (status === "accepted" && (!Number.isFinite(receivedAmount) || receivedAmount < 0 || receivedAmount > 1000000000)) return json({ error: "সঠিক Received Amount দিন" }, 400);
      for (const col of ["received_amount REAL NOT NULL DEFAULT 0","handling_fee REAL NOT NULL DEFAULT 0","bonus_amount REAL NOT NULL DEFAULT 0","received_time TEXT","promotions TEXT NOT NULL DEFAULT ''","remarks TEXT NOT NULL DEFAULT ''","wallet_number TEXT NOT NULL DEFAULT ''","bonus_offer_id TEXT NOT NULL DEFAULT ''"]) { try { await env.DB.prepare("ALTER TABLE demo_deposits ADD COLUMN "+col).run(); } catch (_) {} }
      if (status === "cancelled") {
        const result = await env.DB.prepare("UPDATE demo_deposits SET status='cancelled' WHERE id=? AND status='pending'").bind(id).run();
        if (!result.meta?.changes) return json({ error: "Request পাওয়া যায়নি অথবা আগেই সিদ্ধান্ত নেওয়া হয়েছে" }, 404);
        return json({ ok: true, status });
      }
      const pending = await env.DB.prepare("SELECT d.user_id,d.amount,d.bonus_offer_id,u.balance FROM demo_deposits d JOIN users u ON u.id=d.user_id WHERE d.id=? AND d.status='pending'").bind(id).first();
      if (!pending) return json({ error: "Request পাওয়া যায়নি অথবা আগেই সিদ্ধান্ত নেওয়া হয়েছে" }, 404);
      const bonusAmount = Math.round(Math.max(0,Number(body.bonus_amount)||0)*100)/100;
      const bonusTitle = String(body.bonus_title||"").trim().slice(0,120);
      const requestedBonusOfferId = (Object.prototype.hasOwnProperty.call(body,"bonus_offer_id")?String(body.bonus_offer_id||""):String(pending.bonus_offer_id||"")).slice(0,80);
      const bonusOfferId = bonusAmount>0?requestedBonusOfferId:"";
      const bonusTurnoverMultiplier = Math.max(0,Math.min(1000,Number(body.bonus_turnover_multiplier)||0));
      if (bonusAmount>1000000000 || (bonusAmount>0 && !bonusTitle)) return json({error:"বোনাসের নাম ও সঠিক পরিমাণ দিন"},400);
      await ensureSchemaOnce("rebate", ensureRebateSchema, env);
      // Mature old bets before closing the old event window. Pre-deposit bets
      // cannot be used to satisfy turnover created by this newly approved deposit.
      await applyMaturedDepositTurnover(env,pending.user_id);
      const turnoverTarget=Math.round((receivedAmount+bonusAmount*bonusTurnoverMultiplier)*100)/100;
      const txId = uid();
      const bonusTxId = uid();
      const results = await env.DB.batch([
        env.DB.prepare("UPDATE demo_deposits SET status='accepted',received_amount=?,handling_fee=0,bonus_amount=?,received_time=CURRENT_TIMESTAMP,promotions=?,bonus_offer_id=?,remarks='' WHERE id=? AND status='pending' AND (?='' OR NOT EXISTS (SELECT 1 FROM demo_deposits used WHERE used.user_id=demo_deposits.user_id AND used.bonus_offer_id=? AND used.status='accepted' AND used.id<>?))").bind(receivedAmount,bonusAmount,bonusTitle,bonusOfferId,id,bonusOfferId,bonusOfferId,id),
        env.DB.prepare("UPDATE users SET balance=balance+? WHERE id=? AND changes()=1").bind(receivedAmount+bonusAmount,pending.user_id),
        env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) SELECT ?,id,'deposit',?,balance-?,'Admin approved deposit request' FROM users WHERE id=? AND changes()=1").bind(txId,receivedAmount,bonusAmount,pending.user_id),
        env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) SELECT ?,id,'deposit_bonus',?,balance,'Deposit bonus: ' || ? FROM users WHERE id=? AND CAST(? AS NUMERIC)>0").bind(bonusTxId,bonusAmount,bonusTitle,pending.user_id,bonusAmount),
        env.DB.prepare("UPDATE deposit_turnover_events SET status='expired' WHERE user_id=? AND status='pending' AND EXISTS (SELECT 1 FROM tk_transactions WHERE id=?)").bind(pending.user_id,txId),
        env.DB.prepare("INSERT INTO deposit_turnovers(user_id,required_total,completed_total) SELECT ?,?,0 WHERE EXISTS (SELECT 1 FROM tk_transactions WHERE id=?) ON CONFLICT(user_id) DO UPDATE SET completed_total=CASE WHEN CAST(? AS REAL)<=1 THEN deposit_turnovers.required_total ELSE deposit_turnovers.completed_total END,required_total=deposit_turnovers.required_total+excluded.required_total,updated_at=CURRENT_TIMESTAMP").bind(pending.user_id,turnoverTarget,txId,Number(pending.balance||0))
      ]);
      if (!results[0]?.meta?.changes) return json({ error: "Request পাওয়া যায়নি অথবা আগেই সিদ্ধান্ত নেওয়া হয়েছে" }, 404);
      if (!results[1]?.meta?.changes || !results[2]?.meta?.changes) return json({ error: "ব্যালেন্স যোগ করা যায়নি; Admin লগ পরীক্ষা করুন" }, 500);
      await createInternalMessage(env, pending.user_id, "ডিপোজিট সফল হয়েছে", receivedAmount+" টাকা ডিপোজিট এবং "+bonusAmount+" টাকা বোনাস আপনার ব্যালেন্সে যোগ হয়েছে।", "deposit", "deposit-approved-"+id);
      return json({ ok: true, status, credited: true, bonus:bonusAmount });
    }

    if (p.startsWith("/api/admin/demo-deposits/") && method === "DELETE") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      const id = decodeURIComponent(p.split("/").pop());
      await env.DB.prepare("DELETE FROM demo_deposits WHERE id=?").bind(id).run();
      return json({ ok: true });
    }

    if (p === "/api/admin/withdraw-requests" && method === "GET") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS demo_withdrawals (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,method TEXT NOT NULL,amount INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,reviewed_at TEXT,reviewed_by TEXT)").run();
      try {
        await env.DB.prepare("ALTER TABLE demo_withdrawals ADD COLUMN coin_reserved INTEGER NOT NULL DEFAULT 0").run();
      } catch (e) {}
      try {
        await env.DB.prepare("ALTER TABLE demo_withdrawals ADD COLUMN wallet_number TEXT NOT NULL DEFAULT ''").run();
      } catch (e) {}
      try {
        await env.DB.prepare("ALTER TABLE demo_withdrawals ADD COLUMN reject_reason TEXT NOT NULL DEFAULT ''").run();
      } catch (e) {}
      await ensureWithdrawalNumberSchema(env);
      const rows = await env.DB.prepare("SELECT d.id,d.method,d.amount,d.wallet_number,d.withdrawal_number,d.status,d.reject_reason,d.created_at,u.username,u.email,u.balance FROM demo_withdrawals d JOIN users u ON u.id=d.user_id ORDER BY d.created_at DESC LIMIT 200").all();
      return json({ requests: rows.results || [] });
    }

    if (p === "/api/admin/withdraw-requests/review" && method === "POST") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      const body = await req.json();
      const status = String(body.status || "");
      const id = String(body.id || "");
      const remark = String(body.remark || "").trim().slice(0,500);
      const turnoverAmount = Number(body.turnoverAmount || 0);
      if (!["approved", "rejected"].includes(status)) return json({ error: "সঠিক সিদ্ধান্ত দিন" }, 400);
      if (status === "rejected" && (!Number.isSafeInteger(turnoverAmount) || turnoverAmount < 0 || turnoverAmount > 1000000000)) return json({ error: "Turnover সঠিক পূর্ণসংখ্যা হতে হবে" }, 400);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS demo_withdrawals (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,method TEXT NOT NULL,amount INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,reviewed_at TEXT,reviewed_by TEXT)").run();
      try { await env.DB.prepare("ALTER TABLE demo_withdrawals ADD COLUMN reject_reason TEXT NOT NULL DEFAULT ''").run(); } catch (e) {}
      const request = await env.DB.prepare("SELECT * FROM demo_withdrawals WHERE id=? AND status='pending'").bind(id).first();
      if (!request) return json({ error: "Request পাওয়া যায়নি অথবা আগেই সিদ্ধান্ত নেওয়া হয়েছে" }, 404);
      const updated = await env.DB.prepare("UPDATE demo_withdrawals SET status=?,reject_reason=?,reviewed_at=CURRENT_TIMESTAMP,reviewed_by=? WHERE id=? AND status='pending'").bind(status,status==="rejected"?remark:"",user.id,id).run();
      if (!updated.meta?.changes) return json({ error: "Request ইতিমধ্যে Review হয়েছে" }, 409);
      if(status==="approved")await createInternalMessage(env,request.user_id,"উইথড্র সফল হয়েছে",Number(request.amount)+" টাকা Withdraw Successful.","withdrawal","withdraw-approved-"+request.id);
      if (status === "rejected" && Number(request.coin_reserved) === 1) {
        const refunded = await env.DB.prepare("UPDATE users SET balance=balance+? WHERE id=?").bind(request.amount, request.user_id).run();
        if (!refunded.meta?.changes) return json({ error: "কয়েন ফেরত দেওয়া যায়নি; Admin লগ পরীক্ষা করুন" }, 500);
        const u = await env.DB.prepare("SELECT balance FROM users WHERE id=?").bind(request.user_id).first(),txId=uid();
        await env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) VALUES(?,?,?,?,?,?)").bind(txId,request.user_id,"withdrawal_refund",request.amount,u.balance,"Coin refunded after withdrawal rejection").run();
      }
      if(status==="rejected" && turnoverAmount>0){
        await ensureSchemaOnce("rebate",ensureRebateSchema,env);
        await env.DB.prepare("INSERT INTO deposit_turnovers(user_id,required_total,completed_total) VALUES(?,?,0) ON CONFLICT(user_id) DO UPDATE SET required_total=deposit_turnovers.required_total+excluded.required_total,updated_at=CURRENT_TIMESTAMP").bind(request.user_id,turnoverAmount).run();
      }
      if(status==="rejected"){
        const message="আপনার "+Number(request.amount)+" টাকা Withdraw Request বাতিল হয়েছে।"+(remark?" কারণ: "+remark:"")+(Number(request.coin_reserved)===1?" কয়েন ব্যালেন্সে ফেরত দেওয়া হয়েছে।":"")+(turnoverAmount>0?" অতিরিক্ত Turnover শর্ত: "+turnoverAmount+" টাকা যোগ করা হয়েছে।":"");
        await createInternalMessage(env,request.user_id,"উইথড্র রিকোয়েস্ট বাতিল",message,"withdrawal","withdraw-rejected-"+request.id);
      }
      return json({ok:true,status,remark,turnoverAmount});
    }

    if (p === "/api/admin/coin-requests" && method === "GET") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS coin_requests (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,amount INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,reviewed_at TEXT,reviewed_by TEXT)").run();
      const q = String(url.searchParams.get("q") || "").trim();
      const rows = q
        ? await env.DB.prepare("SELECT cr.id,cr.user_id,cr.amount,cr.status,cr.created_at,u.username,u.email FROM coin_requests cr JOIN users u ON u.id=cr.user_id WHERE u.username LIKE ? OR u.email LIKE ? ORDER BY cr.created_at DESC LIMIT 200").bind("%" + q + "%", "%" + q + "%").all()
        : await env.DB.prepare("SELECT cr.id,cr.user_id,cr.amount,cr.status,cr.created_at,u.username,u.email FROM coin_requests cr JOIN users u ON u.id=cr.user_id ORDER BY cr.created_at DESC LIMIT 200").all();
      return json({ requests: rows.results || [] });
    }

    if (p === "/api/admin/coin-requests/review" && method === "POST") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      const body = await req.json();
      const status = String(body.status || "");
      if (!["approved", "rejected"].includes(status)) return json({ error: "সঠিক সিদ্ধান্ত দিন" }, 400);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS coin_requests (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,amount INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,reviewed_at TEXT,reviewed_by TEXT)").run();
      const cr = await env.DB.prepare("SELECT * FROM coin_requests WHERE id=? AND status='pending'").bind(String(body.id || "")).first();
      if (!cr) return json({ error: "Request পাওয়া যায়নি অথবা আগেই Review হয়েছে" }, 404);
      if(status==="approved"){
        const txId=uid();
        await env.DB.batch([
          env.DB.prepare("UPDATE users SET balance=balance+? WHERE id=?").bind(cr.amount,cr.user_id),
          env.DB.prepare("INSERT INTO tk_transactions(id,user_id,type,amount,balance_after,note) SELECT ?,id,'coin_bonus',?,balance,'Admin approved coin request' FROM users WHERE id=?").bind(txId,cr.amount,cr.user_id)
        ]);
        await createInternalMessage(env,cr.user_id,"অ্যাডমিন বোনাস দিয়েছেন",Number(cr.amount)+" টাকা বোনাস যোগ হয়েছে। কারণ: অ্যাডমিন আপনার Coin Request অনুমোদন করেছেন।","bonus","transaction-"+txId);
      }
      await env.DB.prepare("UPDATE coin_requests SET status=?,reviewed_at=CURRENT_TIMESTAMP,reviewed_by=? WHERE id=? AND status='pending'").bind(status,user.id,cr.id).run();
      return json({ok:true});
    }

    if (p === "/api/admin/superace-control" && method === "POST") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      const body = await req.json();
      const winRate = Number(body.winRate);
      if (!Number.isFinite(winRate) || winRate < 0 || winRate > 100) return json({ error: "Win Rate ০ থেকে ১০০ শতাংশের মধ্যে দিন" }, 400);
      const imageKeys = ["ace","king","queen","jack","spade","heart","diamond","club","wild","scatter","goldenJoker"];
      const paySymbols = ["ace","king","queen","jack","spade","heart","diamond","club"];
      if (!body.images || typeof body.images !== "object" || !body.paytable || typeof body.paytable !== "object") return json({ error: "Super Ace settings সঠিক নয়" }, 400);
      const statements = [];
      for (const imageKey of imageKeys) {
        const value = String(body.images[imageKey] ?? "").trim();
        if (value.length > 1000 || (value && !/^https:\/\//i.test(value))) return json({ error: imageKey + " ছবির জন্য সঠিক HTTPS URL দিন" }, 400);
        statements.push(env.DB.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind("superace_card_image_" + imageKey, value));
      }
      for (const symbol of paySymbols) {
        if (!body.paytable[symbol] || typeof body.paytable[symbol] !== "object") return json({ error: symbol + " paytable সঠিক নয়" }, 400);
        for (const reels of [3,4,5]) {
          const amount = Number(body.paytable[symbol][reels]);
          if (!Number.isFinite(amount) || amount < 0 || amount > 1000) return json({ error: symbol + " " + reels + " কার্ডের multiplier ০ থেকে ১০০০-এর মধ্যে দিন" }, 400);
          statements.push(env.DB.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind("superace_pay_" + symbol + "_" + reels, amount.toFixed(2)));
        }
      }
      statements.push(env.DB.prepare("INSERT INTO settings(key,value) VALUES('superace_win_rate_pct',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(winRate)));
      await env.DB.batch(statements);
      return json({ ok: true, winRate, savedImages: imageKeys.length, savedPaytable: paySymbols.length * 3 });
    }

    /* ADMIN SETTINGS */

    if (p === "/api/admin/withdrawal-settings" && method === "POST") {
      if (!await admin()) return json({ error: "Admin access প্রয়োজন" }, 403);
      const body = await req.json();
      const kinds = ["bkash", "nagad", "rocket"];
      if (!body.demoIds || !body.limits || !body.placeholders || typeof body.popupText !== "string") {
        return json({ error: "Withdrawal Settings-এর তথ্য অসম্পূর্ণ" }, 400);
      }
      const statements = [];
      for (const kind of kinds) {
        const ids = body.demoIds[kind];
        if (!Array.isArray(ids) || ids.length > 10 || ids.some(x => typeof x !== "string" || !/^DEMO-[A-Z0-9-]{1,24}$/.test(x)) || new Set(ids).size !== ids.length) {
          return json({ error: kind.toUpperCase() + " Demo Code সঠিক নয়" }, 400);
        }
        const limit = Number(body.limits[kind]);
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > 10000000) {
          return json({ error: kind.toUpperCase() + " Withdrawal Limit সঠিক নয়" }, 400);
        }
        const placeholder = String(body.placeholders[kind] || "").trim();
        if (!placeholder || placeholder.length > 80) {
          return json({ error: kind.toUpperCase() + " Amount Placeholder ১–৮০ অক্ষরের মধ্যে দিন" }, 400);
        }
        statements.push(env.DB.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind("withdraw_demo_ids_" + kind, JSON.stringify(ids)));
        statements.push(env.DB.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind("minimum_withdraw_amount_" + kind, String(limit)));
      }
      const popupText = body.popupText.trim();
      if (!popupText || popupText.length > 180) return json({ error: "Refresh Popup-এর লেখা ১–১৮০ অক্ষরের মধ্যে দিন" }, 400);
      const existing = await env.DB.prepare("SELECT value FROM settings WHERE key='withdraw_content'").first();
      let content = { fields: {} };
      try { content = JSON.parse(String(existing?.value || "{}")); } catch {}
      if (!content || typeof content !== "object" || !content.fields || typeof content.fields !== "object") content = { fields: {} };
      content.fields = { ...content.fields, refreshPopupText: popupText };
      for (const kind of kinds) {
        const cap = kind.charAt(0).toUpperCase() + kind.slice(1);
        content.fields["amountPlaceholder" + cap] = String(body.placeholders[kind]).trim();
      }
      statements.push(env.DB.prepare("INSERT INTO settings(key,value) VALUES('minimum_withdraw_amount',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(Math.min(...kinds.map(k => Number(body.limits[k]))))));
      statements.push(env.DB.prepare("INSERT INTO settings(key,value) VALUES('withdraw_content',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify(content)));
      await env.DB.batch(statements);
      return json({ ok: true });
    }

    if (p === "/api/admin/settings" && method === "GET") {
      if (!await admin()) {
        return json({ error: "Admin access প্রয়োজন" }, 403);
      }

      const rows = await env.DB.prepare(`
        SELECT * FROM settings
      `).all();

      return json({ settings: rows.results });
    }

    if (p === "/api/admin/settings" && method === "POST") {
      if (!await admin()) {
        return json({ error: "Admin access প্রয়োজন" }, 403);
      }

      const { key, value } = await req.json();

      if (key === "display_number" && !/^01[3-9][0-9]{8}$/.test(String(value || ""))) {
        return json({ error: "সঠিক ১১ সংখ্যার নম্বর দিন" }, 400);
      }

      if (key === "minimum_withdraw_amount" && (!Number.isSafeInteger(Number(value)) || Number(value) < 1 || Number(value) > 10000000)) {
        return json({ error: "সর্বনিম্ন Withdrawal Amount ১ থেকে ১,০০,০০,০০০-এর মধ্যে পূর্ণসংখ্যা হতে হবে" }, 400);
      }

      if (key === "withdraw_content") {
        try {
          const parsed = JSON.parse(String(value || "{}"));
          if (!parsed || typeof parsed !== "object" || !parsed.fields || typeof parsed.fields !== "object") throw new Error();
          for (const v of Object.values(parsed.fields)) {
            if (typeof v !== "string" || v.length > 300) throw new Error();
          }
          const required = [
            "pageTitle", "safetyNote", "methodTitle", "methodBkash", "methodNagad", "methodRocket",
            "amountLabel", "amountPlaceholder", "balanceLabel", "coinSuffix", "submitButton",
            "historyTitle", "loadingText", "emptyHistory", "recordTitle", "emptyRecord", "backButton",
            "chooseMethodError", "amountError", "balanceError", "successMessage",
            "statusPending", "statusApproved", "statusRejected", "historyCoinSuffix"
          ];
          if (required.some(k => typeof parsed.fields[k] !== "string")) throw new Error();
        } catch {
          return json({ error: "Withdrawal text data সঠিক নয়।" }, 400);
        }
      }

      if (key === "deposit_content") {
        try {
          const parsed = JSON.parse(String(value || "{}"));
          if (!parsed || typeof parsed !== "object" || !parsed.fields || typeof parsed.fields !== "object" || !Array.isArray(parsed.categories) || parsed.categories.length > 12) throw new Error();
          for (const v of Object.values(parsed.fields)) {
            if (typeof v !== "string" || v.length > 300) throw new Error();
          }
          for (const c of parsed.categories) {
            if (!c || typeof c.title !== "string" || c.title.length > 80 || typeof c.text !== "string" || c.text.length > 300) throw new Error();
          }
          const required = [
            "pageTitle", "numberLabel", "copyButton", "numberNotice", "paymentTitle",
            "amountLabel", "amountPlaceholder", "referenceLabel", "referencePlaceholder", "referenceHint",
            "submitButton", "historyTitle", "loadingText", "backButton", "chooseMethodError",
            "amountError", "referenceError", "successMessage", "emptyHistory",
            "statusPending", "statusAccepted", "statusCancelled", "currencyPrefix",
            "methodBkash", "methodNagad", "methodRocket", "copiedButton", "copySuccess",
            "preset100", "preset200", "preset300", "preset500", "preset1000"
          ];
          if (required.some(k => typeof parsed.fields[k] !== "string")) throw new Error();
        } catch {
          return json({ error: "Deposit text data সঠিক নয়।" }, 400);
        }
      }

      if (["withdraw_ids_bkash", "withdraw_ids_nagad", "withdraw_ids_rocket"].includes(key)) {
        try {
          const ids = JSON.parse(String(value || "[]"));
          if (!Array.isArray(ids) || ids.length > 10 || ids.some(x => !/^[A-Z0-9_-]{2,32}$/.test(String(x))) || new Set(ids).size !== ids.length) {
            throw new Error();
          }
        } catch {
          return json({ error: "সঠিক কোড দিন (সর্বোচ্চ ১০টি)" }, 400);
        }
      }

      if (["number_bkash", "number_nagad", "number_rocket"].includes(key) && !/^\d{11}$/.test(String(value || ""))) {
        return json({ error: "নম্বর অবশ্যই ১১ সংখ্যার হতে হবে" }, 400);
      }

      if (!key || String(key).length > 80) {
        return json({ error: "Key প্রয়োজন" }, 400);
      }

      if (key === "deposit_bonus_settings") {
        try {
          const parsed = JSON.parse(String(value || "{}"));
          if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.offers) || parsed.offers.length > 30) throw new Error();
          const ids = new Set();
          for (const offer of parsed.offers) {
            if (!offer || typeof offer.id !== "string" || !/^[A-Za-z0-9_-]{1,80}$/.test(offer.id) || ids.has(offer.id) || typeof offer.title !== "string" || offer.title.length > 120 || typeof offer.description !== "string" || offer.description.length > 300) throw new Error();
            ids.add(offer.id);
            for (const k of ["percent","fixedAmount","minDeposit","maxDeposit","minBonus","maxBonus","turnoverMultiplier","maxClaimsPerUser"]) if (!Number.isFinite(Number(offer[k]||0)) || Number(offer[k]||0)<0 || Number(offer[k]||0)>1000000000) throw new Error();
          }
        } catch { return json({error:"Deposit Bonus Settings সঠিক নয়"},400); }
      }

      const maxSettingLength = ["deposit_content", "withdraw_content"].includes(key) ? 16000 : key === "deposit_page_settings" ? 24000 : key === "deposit_bonus_settings" ? 12000 : 1000;
      if (String(value).length > maxSettingLength) {
        return json({ error: "Setting text limit অতিক্রম করেছে" }, 400);
      }

      await env.DB.prepare(`
        INSERT INTO settings(key,value)
        VALUES(?,?)
        ON CONFLICT(key) DO UPDATE SET value=excluded.value
      `).bind(key, String(value)).run();

      return json({ ok: true });
    }

    return json({ error: "API route পাওয়া যায়নি" }, 404);
  }

  const assetResponse = await env.ASSETS.fetch(req);

  // Cache only versioned core assets; never cache HTML or API responses.
  // The short TTL keeps repeat visits fast without making future updates stale for long.
  if (
    method === "GET" &&
    assetResponse.ok &&
    (p === "/app.js" || p === "/style.css") &&
    url.searchParams.has("v")
  ) {
    const headers = new Headers(assetResponse.headers);
    headers.set("Cache-Control", "public, max-age=60, s-maxage=60");
    return new Response(assetResponse.body, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers
    });
  }

  return assetResponse;
}

async function loginUser(id, env, extra = {}, req = null) {
  await env.DB.prepare("ALTER TABLE users ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0").run().catch(()=>{});
  await env.DB.prepare("ALTER TABLE users ADD COLUMN suspension_message TEXT NOT NULL DEFAULT ''").run().catch(()=>{});
  const account=await env.DB.prepare("SELECT role,suspended,suspension_message FROM users WHERE id=?").bind(id).first();
  if(account&&account.role!=="admin"&&Number(account.suspended)===1)return json({error:"আপনার অ্যাকাউন্টটি Suspend করা হয়েছে। কারণ: "+String(account.suspension_message||"অ্যাডমিনের সাথে যোগাযোগ করুন।"),suspensionMessage:String(account.suspension_message||"অ্যাডমিনের সাথে যোগাযোগ করুন।")},403);
  await env.DB.prepare("ALTER TABLE users ADD COLUMN last_login_at TEXT NOT NULL DEFAULT ''").run().catch(()=>{});
  await env.DB.prepare("ALTER TABLE users ADD COLUMN last_login_device TEXT NOT NULL DEFAULT ''").run().catch(()=>{});
  const ua=String(req?.headers?.get("User-Agent")||"");
  let device="অজানা ডিভাইস";
  if(/iPhone/i.test(ua)) device="iPhone";
  else if(/iPad/i.test(ua)) device="iPad";
  else if(/Android/i.test(ua)){
    const model=ua.match(/Android[^;)]*;\s*([^;)]+?)(?:\s+Build\/|[;)])/i)?.[1]?.trim();
    device=model&&!/^(wv|k|mobile|linux)$/i.test(model)?"Android ফোন ("+model+")":"Android ফোন";
  } else if(/Windows NT/i.test(ua)) device="Windows কম্পিউটার";
  else if(/Macintosh|Mac OS X/i.test(ua)) device="Mac";
  else if(/Linux/i.test(ua)) device="Linux কম্পিউটার";
  await env.DB.prepare("UPDATE users SET last_login_at=?,last_login_device=? WHERE id=?").bind(new Date().toISOString(),device,id).run();

  const token = b64(crypto.getRandomValues(new Uint8Array(32)));

  await env.DB.prepare(`
    INSERT INTO sessions(token_hash,user_id,expires_at)
    VALUES(?,?,?)
  `).bind(
    await hash(token),
    id,
    Date.now() + 30 * 24 * 60 * 60 * 1000
  ).run();

  const user = await env.DB.prepare(`
    SELECT id,username,email,role,balance
    FROM users WHERE id=?
  `).bind(id).first();

  return json({ token, user, ...extra });
}

export default {
  async fetch(req, env, ctx) {
    let pgClient = null;
    try {
      const pathname = new URL(req.url).pathname;
      let requestEnv = env;

      // Selects the configured primary database; the production mode is switched only after data reconciliation.
      if (pathname.startsWith("/api/") && env?.DATABASE_MODE === "supabase") {
        if (!env?.HYPERDRIVE?.connectionString) {
          throw new Error("DATABASE_MODE is supabase but the HYPERDRIVE binding is missing.");
        }
        pgClient = new Client({ connectionString: env.HYPERDRIVE.connectionString });
        await pgClient.connect();
        requestEnv = { ...env, DB: createD1Compat(pgClient) };
      }

      return await route(req, requestEnv);
    } catch (err) {
      console.error("TK777 Worker exception", {
        message: err?.message,
        stack: err?.stack,
        path: new URL(req.url).pathname
      });

      return json({
        error: "সার্ভারে সাময়িক সমস্যা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।"
      }, 500);
    } finally {
      if (pgClient) {
        try { await pgClient.end(); }
        catch (closeError) { console.error("TK777 PostgreSQL connection close failed", closeError?.message); }
      }
    }
  }
};
/* Supabase approval fix: cast the existing balance comparison to REAL for fractional BDT balances. */
