var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// deployed-worker.js
var __defProp2 = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __name2 = /* @__PURE__ */ __name((target, value) => __defProp2(target, "name", { value, configurable: true }), "__name");
var __esm = /* @__PURE__ */ __name((fn, res, err) => /* @__PURE__ */ __name(function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
}, "__init"), "__esm");
var __export = /* @__PURE__ */ __name((target, all) => {
  for (var name in all)
    __defProp2(target, name, { get: all[name], enumerable: true });
}, "__export");
var points_expiry_exports = {};
__export(points_expiry_exports, {
  applyExpiry: /* @__PURE__ */ __name(() => applyExpiry, "applyExpiry"),
  expiryConfig: /* @__PURE__ */ __name(() => expiryConfig, "expiryConfig"),
  planExpiry: /* @__PURE__ */ __name(() => planExpiry, "planExpiry")
});
async function expiryConfig(env) {
  let cfg = { enabled: false, months: 12, noticeDays: 30 };
  try {
    const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
    const site = row && row.value ? JSON.parse(row.value) : null;
    const c = site && site.settings && site.settings.pointsExpiry;
    if (c && typeof c === "object") cfg = { ...cfg, ...c };
  } catch {
  }
  const months = Math.max(1, Math.min(60, Number(cfg.months) || 12)), notice = Math.max(0, Math.min(120, Number(cfg.noticeDays) || 30));
  return { enabled: !!cfg.enabled, months, noticeDays: notice };
}
__name(expiryConfig, "expiryConfig");
async function planExpiry(env, customerId, cfg) {
  const rows = (await env.DB.prepare("SELECT id,delta,created_at FROM full_points_ledger WHERE customer_id=? ORDER BY created_at ASC, id ASC").bind(customerId).all()).results || [];
  const now = Date.now(), earns = [];
  let spent = 0;
  for (const r of rows) {
    const d = Number(r.delta) || 0;
    if (d > 0) {
      const t = Date.parse(String(r.created_at).replace(" ", "T") + "Z");
      earns.push({ id: r.id, delta: d, t: Number.isFinite(t) ? t : now });
    } else if (d < 0) spent += -d;
  }
  let remaining = spent;
  const plan = [];
  let overdue = 0;
  for (const e of earns) {
    let d = e.delta;
    if (remaining > 0) {
      const use = Math.min(remaining, d);
      remaining -= use;
      d -= use;
    }
    if (d <= 0) continue;
    const exp = e.t + cfg.months * 30 * MS_DAY;
    if (exp <= now) {
      overdue += d;
      plan.push({ earnId: e.id, points: d, expiredAt: new Date(exp).toISOString() });
    }
  }
  return { overdue, plan };
}
__name(planExpiry, "planExpiry");
async function applyExpiry(env, customerId) {
  const cfg = await expiryConfig(env);
  const { overdue, plan } = await planExpiry(env, customerId, cfg);
  if (!cfg.enabled) return { applied: false, reason: "disabled", overdue, plan };
  let written = 0, total = 0;
  for (const p of plan) {
    const idem = "expiry:" + customerId + ":" + p.earnId;
    const r = await env.DB.prepare("INSERT OR IGNORE INTO full_points_ledger(customer_id,delta,reason,ref,actor,idem) VALUES (?,?,?,?,?,?)").bind(customerId, -p.points, "expiry", String(p.earnId), "system", idem).run();
    if (r.meta && r.meta.changes) {
      written++;
      total += p.points;
    }
  }
  if (written) await env.DB.prepare("UPDATE full_customers SET points=MAX(0,points-?) WHERE id=?").bind(total, customerId).run();
  return { applied: written > 0, written, deducted: total, overdue, plan };
}
__name(applyExpiry, "applyExpiry");
var MS_DAY;
var init_points_expiry = __esm({
  "src/points-expiry.js"() {
    MS_DAY = 24 * 3600 * 1e3;
    __name2(expiryConfig, "expiryConfig");
    __name2(planExpiry, "planExpiry");
    __name2(applyExpiry, "applyExpiry");
  }
});
var login_devices_exports = {};
__export(login_devices_exports, {
  ensureTables: /* @__PURE__ */ __name(() => ensureTables, "ensureTables"),
  recordLogin: /* @__PURE__ */ __name(() => recordLogin, "recordLogin")
});
async function ensureTables(env) {
  if (ready) return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS full_login_devices(customer_id TEXT,device_hash TEXT,ua TEXT,first_ip TEXT,last_ip TEXT,first_seen TEXT,last_seen TEXT,PRIMARY KEY(customer_id,device_hash))").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS full_login_alerts(id INTEGER PRIMARY KEY AUTOINCREMENT,customer_id TEXT,scope TEXT,device_hash TEXT,ua TEXT,ip_masked TEXT,kind TEXT,created_at TEXT)").run();
  ready = true;
}
__name(ensureTables, "ensureTables");
async function sha256hex2(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(sha256hex2, "sha256hex2");
function maskIp(ip) {
  return ip ? String(ip).replace(/\.\d+$/, ".*").replace(/:[0-9a-f]+$/i, ":*") : "";
}
__name(maskIp, "maskIp");
async function recordLogin(env, request, accountId, scope) {
  if (!accountId) return { newDevice: false };
  try {
    await ensureTables(env);
    const ua = String(request.headers.get("user-agent") || "").slice(0, 180);
    const ip = String(request.headers.get("CF-Connecting-IP") || "");
    const hash = await sha256hex2("ua:" + ua);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const seen = await env.DB.prepare("SELECT device_hash,last_ip FROM full_login_devices WHERE customer_id=? AND device_hash=?").bind(accountId, hash).first();
    if (seen) {
      await env.DB.prepare("UPDATE full_login_devices SET last_seen=?,last_ip=? WHERE customer_id=? AND device_hash=?").bind(now, ip, accountId, hash).run();
      return { newDevice: false, newNetwork: String(seen.last_ip || "") !== ip };
    }
    await env.DB.prepare("INSERT INTO full_login_devices(customer_id,device_hash,ua,first_ip,last_ip,first_seen,last_seen) VALUES (?,?,?,?,?,?,?)").bind(accountId, hash, ua, ip, ip, now, now).run();
    await env.DB.prepare("INSERT INTO full_login_alerts(customer_id,scope,device_hash,ua,ip_masked,kind,created_at) VALUES (?,?,?,?,?,?,?)").bind(accountId, scope || "customer", hash, ua, maskIp(ip), "new_browser", now).run();
    return { newDevice: true };
  } catch (e) {
    return { newDevice: false, error: String(e && e.message || e).slice(0, 80) };
  }
}
__name(recordLogin, "recordLogin");
var ready;
var init_login_devices = __esm({
  "src/login-devices.js"() {
    ready = false;
    __name2(ensureTables, "ensureTables");
    __name2(sha256hex2, "sha256hex");
    __name2(maskIp, "maskIp");
    __name2(recordLogin, "recordLogin");
  }
});
var out = /* @__PURE__ */ __name2((d, s = 200) => Response.json(d, { status: s, headers: { "cache-control": "no-store" } }), "out");
async function handleReviews(request, env, who) {
  const u = new URL(request.url);
  if (!u.pathname.startsWith("/api/b/reviews")) return null;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS full_verified_reviews(customer_id TEXT,product_id TEXT,rating INTEGER,note TEXT,display_name TEXT,kind TEXT,created_at TEXT DEFAULT (datetime('now')),PRIMARY KEY(customer_id,product_id))").run();
  if (request.method === "GET") {
    const id2 = String(u.searchParams.get("product") || "");
    if (!/^[\w-]{1,100}$/.test(id2)) return out({ ok: false, error: "product" }, 400);
    const rows2 = (await env.DB.prepare("SELECT rating,note,display_name,kind,created_at FROM full_verified_reviews WHERE product_id=? ORDER BY created_at DESC LIMIT 100").bind(id2).all()).results || [];
    return out({ ok: true, reviews: rows2 });
  }
  if (request.method !== "POST") return out({ ok: false }, 405);
  if (who?.role !== "customer") return out({ ok: false, error: "auth_required" }, 401);
  const text = await request.text();
  if (text.length > 4e3) return out({ ok: false, error: "too_large" }, 413);
  let b;
  try {
    b = JSON.parse(text);
  } catch {
    return out({ ok: false }, 400);
  }
  const id = String(b.productId || ""), rating = Number(b.rating), note = String(b.note || "").trim().slice(0, 300);
  if (!/^[\w-]{1,100}$/.test(id) || !Number.isInteger(rating) || rating < 1 || rating > 5 || /[<>]/.test(note)) return out({ ok: false, error: "review_fields" }, 400);
  const rows = (await env.DB.prepare("SELECT status,payload FROM full_orders WHERE customer_id=? AND status IN ('\u062A\u0645 \u0627\u0644\u062A\u0633\u0644\u064A\u0645','\u0645\u0643\u062A\u0645\u0644') ORDER BY id DESC LIMIT 500").bind(who.customerId).all()).results || [];
  let kind = null;
  for (const row of rows) {
    let o;
    try {
      o = JSON.parse(row.payload);
    } catch {
      continue;
    }
    const i = o.items?.find((x) => String(x.id) === id);
    if (i) {
      if (i.type === "\u0627\u0633\u062A\u0639\u0627\u0631\u0629") {
        if (o.rentalClosed) kind = "borrowed";
      } else kind = "purchased";
    }
    if (kind) break;
  }
  if (!kind) return out({ ok: false, error: "completed_order_required" }, 403);
  const c = await env.DB.prepare("SELECT display_name,username,blocked FROM full_customers WHERE id=?").bind(who.customerId).first();
  if (!c || c.blocked) return out({ ok: false }, 403);
  await env.DB.prepare("INSERT INTO full_verified_reviews(customer_id,product_id,rating,note,display_name,kind) VALUES (?,?,?,?,?,?) ON CONFLICT(customer_id,product_id) DO UPDATE SET rating=excluded.rating,note=excluded.note,display_name=excluded.display_name,kind=excluded.kind,created_at=datetime('now')").bind(who.customerId, id, rating, note, c.display_name || c.username || "\u0642\u0627\u0631\u0626", kind).run();
  return out({ ok: true });
}
__name(handleReviews, "handleReviews");
__name2(handleReviews, "handleReviews");
var MAX_BODY = 1e3;
var MAX_KEY = 120;
function json(data, status = 200) {
  return Response.json(data, { status, headers: { "cache-control": "no-store" } });
}
__name(json, "json");
__name2(json, "json");
function clean(v) {
  return String(v == null ? "" : v).trim();
}
__name(clean, "clean");
__name2(clean, "clean");
function sectionsJson(value) {
  const list = Array.isArray(value) ? value : [];
  const clean_ = list.map((v) => String(v == null ? "" : v).trim()).filter(Boolean);
  const unique = [...new Set(clean_)].slice(0, 12);
  return unique.length ? JSON.stringify(unique) : null;
}
__name(sectionsJson, "sectionsJson");
__name2(sectionsJson, "sectionsJson");
function parseSections(raw) {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map(String) : [];
  } catch (_) {
    return [];
  }
}
__name(parseSections, "parseSections");
__name2(parseSections, "parseSections");
function isStaff(identity) {
  if (!identity) return false;
  if (identity.role === "owner") return true;
  if (identity.role !== "employee") return false;
  const e = identity.employee || {};
  return e.accessMode === "full" || Array.isArray(e.permissions) && e.permissions.includes("themesPanel") || Array.isArray(e.permissions) && e.permissions.includes("inbox");
}
__name(isStaff, "isStaff");
__name2(isStaff, "isStaff");
function staffName(identity) {
  if (!identity) return "\u0627\u0644\u0625\u062F\u0627\u0631\u0629";
  if (identity.role === "owner") return "\u0627\u0644\u0625\u062F\u0627\u0631\u0629";
  return identity.employee && (identity.employee.name || identity.employee.username) || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629";
}
__name(staffName, "staffName");
__name2(staffName, "staffName");
async function ensureSchema(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS chat_threads (thread_key TEXT PRIMARY KEY, kind TEXT, subject TEXT, owner_customer_id TEXT, owner_username TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS chat_messages (id TEXT PRIMARY KEY, thread_key TEXT NOT NULL, sender_role TEXT NOT NULL, sender_id TEXT, sender_name TEXT, body TEXT NOT NULL, created_at TEXT NOT NULL, read_at TEXT)").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_chat_messages_thread ON chat_messages(thread_key, created_at)").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS chat_thread_members (thread_key TEXT NOT NULL, customer_id TEXT NOT NULL, added_at TEXT NOT NULL, PRIMARY KEY (thread_key, customer_id))").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS chat_thread_reads (thread_key TEXT NOT NULL, reader_id TEXT NOT NULL, last_read_at TEXT NOT NULL, PRIMARY KEY (thread_key, reader_id))").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS swap_offers (id TEXT PRIMARY KEY, owner_customer_id TEXT NOT NULL, counterpart_customer_id TEXT NOT NULL, thread_key TEXT, book_title TEXT, wanted_title TEXT, note TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_swap_offers_pair ON swap_offers(owner_customer_id, counterpart_customer_id, status)").run();
  try {
    await env.DB.prepare("ALTER TABLE swap_offers ADD COLUMN sections TEXT").run();
  } catch (_) {
  }
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS sale_offers (thread_key TEXT PRIMARY KEY, customer_id TEXT NOT NULL, points_asked INTEGER, points_offer INTEGER, status TEXT NOT NULL, note TEXT, updated_at TEXT NOT NULL)").run();
}
__name(ensureSchema, "ensureSchema");
__name2(ensureSchema, "ensureSchema");
async function members(env, threadKey) {
  const r = await env.DB.prepare("SELECT customer_id FROM chat_thread_members WHERE thread_key=?").bind(threadKey).all();
  return (r.results || []).map((x) => String(x.customer_id));
}
__name(members, "members");
__name2(members, "members");
async function canAccess(env, identity, thread) {
  if (!identity || !thread) return false;
  if (isStaff(identity)) return true;
  const cid = String(identity.customerId || "");
  if (!cid) return false;
  if (String(thread.owner_customer_id || "") === cid) return true;
  return (await members(env, thread.thread_key)).includes(cid);
}
__name(canAccess, "canAccess");
__name2(canAccess, "canAccess");
async function addMembers(env, threadKey, list, now, ownerId) {
  if (!Array.isArray(list) || !list.length) return null;
  for (const raw of list.slice(0, 6)) {
    const who = clean(raw).toLowerCase();
    if (!who) continue;
    let row = await env.DB.prepare("SELECT id FROM full_customers WHERE id=?").bind(who).first();
    if (!row) row = await env.DB.prepare("SELECT id FROM full_customers WHERE username=?").bind(who).first();
    if (!row) continue;
    const other = String(row.id);
    if (ownerId && other !== ownerId) {
      const offer = await env.DB.prepare("SELECT id FROM swap_offers WHERE status='open' AND ((owner_customer_id=? AND counterpart_customer_id=?) OR (owner_customer_id=? AND counterpart_customer_id=?))").bind(ownerId, other, other, ownerId).first();
      if (!offer) continue;
    }
    await env.DB.prepare("INSERT OR IGNORE INTO chat_thread_members (thread_key,customer_id,added_at) VALUES (?,?,?)").bind(threadKey, other, now).run();
    return other;
  }
  return null;
}
__name(addMembers, "addMembers");
__name2(addMembers, "addMembers");
async function markRead(env, threadKey, readerId, now) {
  if (!readerId) return;
  await env.DB.prepare("INSERT INTO chat_thread_reads (thread_key,reader_id,last_read_at) VALUES (?,?,?) ON CONFLICT(thread_key,reader_id) DO UPDATE SET last_read_at=excluded.last_read_at").bind(threadKey, readerId, now).run();
}
__name(markRead, "markRead");
__name2(markRead, "markRead");
async function handleChat(request, env, identity) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (!identity) return json({ ok: false, error: "unauthorized" }, 401);
  const staff = isStaff(identity);
  const customerId = identity.role === "customer" ? String(identity.customerId) : "";
  await ensureSchema(env);
  if (path === "/api/b/chat/send" && request.method === "POST") {
    const text = await request.text();
    if (text.length > 2e4) return json({ ok: false, error: "too_large" }, 413);
    let body2;
    try {
      body2 = JSON.parse(text);
    } catch {
      return json({ ok: false, error: "bad_request" }, 400);
    }
    const threadKey = clean(body2.threadKey);
    const message = clean(body2.body);
    if (!threadKey || threadKey.length > MAX_KEY) return json({ ok: false, error: "thread_key" }, 400);
    if (!message || message.length > MAX_BODY) return json({ ok: false, error: "message" }, 400);
    let thread = await env.DB.prepare("SELECT * FROM chat_threads WHERE thread_key=?").bind(threadKey).first();
    const now = (/* @__PURE__ */ new Date()).toISOString();
    if (!thread) {
      if (staff) {
        let ownerId = clean(body2.ownerCustomerId);
        const ownerName = clean(body2.ownerUsername);
        if (!ownerId && ownerName) {
          const ownerRow = await env.DB.prepare("SELECT id FROM full_customers WHERE username=?").bind(ownerName.toLowerCase()).first();
          if (ownerRow) ownerId = String(ownerRow.id);
        }
        await env.DB.prepare("INSERT INTO chat_threads (thread_key,kind,subject,owner_customer_id,owner_username,created_at,updated_at) VALUES (?,?,?,?,?,?,?)").bind(threadKey, clean(body2.kind) || "service", clean(body2.subject), ownerId, ownerName, now, now).run();
      } else {
        await env.DB.prepare("INSERT INTO chat_threads (thread_key,kind,subject,owner_customer_id,owner_username,created_at,updated_at) VALUES (?,?,?,?,?,?,?)").bind(threadKey, clean(body2.kind) || "service", clean(body2.subject), customerId, clean(body2.ownerUsername), now, now).run();
      }
      thread = await env.DB.prepare("SELECT * FROM chat_threads WHERE thread_key=?").bind(threadKey).first();
      await addMembers(env, threadKey, body2.members, now, staff ? "" : customerId);
    } else if (!await canAccess(env, identity, thread)) {
      return json({ ok: false, error: "forbidden" }, 403);
    } else if (staff && body2.members) {
      await addMembers(env, threadKey, body2.members, now, "");
    }
    const id = "msg-" + Date.now() + "-" + Math.random().toString(36).slice(2, 9);
    const role = staff ? "admin" : "customer";
    const senderId = staff ? "staff" : customerId;
    const senderName = staff ? staffName(identity) : clean(body2.senderName) || "\u0642\u0627\u0631\u0626";
    await env.DB.prepare("INSERT INTO chat_messages (id,thread_key,sender_role,sender_id,sender_name,body,created_at,read_at) VALUES (?,?,?,?,?,?,?,NULL)").bind(id, threadKey, role, senderId, senderName, message, now).run();
    await env.DB.prepare("UPDATE chat_threads SET updated_at=? WHERE thread_key=?").bind(now, threadKey).run();
    if (customerId) await markRead(env, threadKey, customerId, now);
    return json({ ok: true, message: { id, threadKey, role, senderName, body: message, createdAt: now } });
  }
  if (path === "/api/b/chat/thread" && request.method === "GET") {
    const threadKey = clean(url.searchParams.get("key"));
    if (!threadKey) return json({ ok: false, error: "thread_key" }, 400);
    const thread = await env.DB.prepare("SELECT * FROM chat_threads WHERE thread_key=?").bind(threadKey).first();
    if (!thread) return json({ ok: true, thread: null, messages: [] });
    if (!await canAccess(env, identity, thread)) return json({ ok: false, error: "forbidden" }, 403);
    const rows = await env.DB.prepare("SELECT id,sender_role,sender_name,body,created_at,read_at FROM chat_messages WHERE thread_key=? ORDER BY created_at ASC LIMIT 300").bind(threadKey).all();
    const messages = (rows.results || []).map((r) => ({ id: r.id, role: r.sender_role, senderName: r.sender_name, body: r.body, createdAt: r.created_at, readAt: r.read_at }));
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await env.DB.prepare("UPDATE chat_messages SET read_at=? WHERE thread_key=? AND read_at IS NULL AND sender_role=?").bind(now, threadKey, staff ? "customer" : "admin").run();
    if (customerId) await markRead(env, threadKey, customerId, now);
    return json({ ok: true, thread: { key: thread.thread_key, kind: thread.kind, subject: thread.subject }, messages });
  }
  if (path === "/api/b/chat/unread" && request.method === "GET") {
    const byThread = {};
    let total = 0;
    if (staff) {
      const rows = await env.DB.prepare("SELECT thread_key, COUNT(*) AS n FROM chat_messages WHERE read_at IS NULL AND sender_role='customer' GROUP BY thread_key").all();
      for (const r of rows.results || []) {
        byThread[r.thread_key] = Number(r.n) || 0;
        total += Number(r.n) || 0;
      }
    } else {
      if (!customerId) return json({ ok: true, total: 0, byThread: {} });
      const rows = await env.DB.prepare("SELECT t.thread_key FROM chat_threads t LEFT JOIN chat_thread_members m ON m.thread_key=t.thread_key AND m.customer_id=? WHERE t.owner_customer_id=? OR m.customer_id IS NOT NULL").bind(customerId, customerId).all();
      const reads = await env.DB.prepare("SELECT thread_key,last_read_at FROM chat_thread_reads WHERE reader_id=?").bind(customerId).all();
      const seen = {};
      for (const r of reads.results || []) seen[r.thread_key] = String(r.last_read_at || "");
      for (const t of rows.results || []) {
        const key = t.thread_key;
        const msgs = await env.DB.prepare("SELECT sender_id,created_at FROM chat_messages WHERE thread_key=?").bind(key).all();
        let n = 0;
        for (const m of msgs.results || []) {
          if (String(m.sender_id || "") === customerId) continue;
          if (String(m.created_at || "") > (seen[key] || "")) n++;
        }
        if (n) {
          byThread[key] = n;
          total += n;
        }
      }
    }
    return json({ ok: true, total, byThread });
  }
  if (path === "/api/b/chat/threads" && request.method === "GET") {
    let rows;
    if (staff) {
      rows = await env.DB.prepare("SELECT * FROM chat_threads ORDER BY updated_at DESC LIMIT 200").all();
    } else {
      rows = await env.DB.prepare("SELECT DISTINCT t.* FROM chat_threads t LEFT JOIN chat_thread_members m ON m.thread_key=t.thread_key AND m.customer_id=? WHERE t.owner_customer_id=? OR m.customer_id IS NOT NULL ORDER BY t.updated_at DESC LIMIT 100").bind(customerId, customerId).all();
    }
    return json({ ok: true, threads: (rows.results || []).map((t) => ({ key: t.thread_key, kind: t.kind, subject: t.subject, updatedAt: t.updated_at, ownerUsername: staff ? t.owner_username || "" : void 0 })) });
  }
  if (path === "/api/b/chat/sale-offer" && request.method === "POST") {
    const body2 = await request.json().catch(() => null);
    if (!body2) return json({ ok: false, error: "bad_request" }, 400);
    const threadKey = clean(body2.threadKey).slice(0, 120);
    const points = Math.max(1, Math.min(1e5, Number(body2.points) || 0));
    if (!threadKey || !points) return json({ ok: false, error: "points" }, 400);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const existing = await env.DB.prepare("SELECT * FROM sale_offers WHERE thread_key=?").bind(threadKey).first();
    if (existing) {
      if (!staff && String(existing.customer_id) !== customerId) return json({ ok: false, error: "forbidden" }, 403);
      if (!staff && existing.status !== "open") return json({ ok: true, offer: { threadKey, status: existing.status } });
      await env.DB.prepare("UPDATE sale_offers SET points_asked=?,status=?,updated_at=? WHERE thread_key=?").bind(points, staff ? existing.status : "open", now, threadKey).run();
    } else {
      if (!customerId) return json({ ok: false, error: "forbidden" }, 403);
      await env.DB.prepare("INSERT INTO sale_offers (thread_key,customer_id,points_asked,points_offer,status,note,updated_at) VALUES (?,?,?,?,?,?,?)").bind(threadKey, customerId, points, null, "open", clean(body2.note).slice(0, 200), now).run();
    }
    return json({ ok: true, offer: { threadKey, pointsAsked: points, status: "open" } });
  }
  if (path === "/api/b/chat/sale-offer" && request.method === "GET") {
    const threadKey = clean(url.searchParams.get("threadKey")).slice(0, 120);
    if (!threadKey) return json({ ok: false, error: "thread_key" }, 400);
    const o = await env.DB.prepare("SELECT * FROM sale_offers WHERE thread_key=?").bind(threadKey).first();
    if (!o) return json({ ok: true, offer: null });
    if (!staff && String(o.customer_id) !== customerId) return json({ ok: false, error: "forbidden" }, 403);
    return json({ ok: true, offer: { threadKey, customerId: o.customer_id, pointsAsked: o.points_asked, pointsOffer: o.points_offer, status: o.status, note: o.note, updatedAt: o.updated_at } });
  }
  if (path === "/api/b/chat/sale-offer-status" && request.method === "POST") {
    const body2 = await request.json().catch(() => null);
    if (!body2) return json({ ok: false, error: "bad_request" }, 400);
    const threadKey = clean(body2.threadKey).slice(0, 120);
    const status = clean(body2.status);
    if (!["open", "accepted", "countered", "rejected", "cancelled"].includes(status)) return json({ ok: false, error: "status" }, 400);
    const o = await env.DB.prepare("SELECT * FROM sale_offers WHERE thread_key=?").bind(threadKey).first();
    if (!o) return json({ ok: false, error: "not_found" }, 404);
    const mine = String(o.customer_id) === customerId;
    if (!staff && !mine) return json({ ok: false, error: "forbidden" }, 403);
    if (!staff && status !== "accepted" && status !== "cancelled" && status !== "rejected") return json({ ok: false, error: "forbidden" }, 403);
    const offer = Math.max(0, Math.min(1e5, Number(body2.points) || 0));
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await env.DB.prepare("UPDATE sale_offers SET status=?,points_offer=?,updated_at=? WHERE thread_key=?").bind(status, offer || o.points_offer || null, now, threadKey).run();
    return json({ ok: true, offer: { threadKey, status, pointsOffer: offer || o.points_offer || null } });
  }
  if (path === "/api/b/chat/offer" && request.method === "POST") {
    if (!customerId) return json({ ok: false, error: "forbidden" }, 403);
    const body2 = await request.json().catch(() => null);
    if (!body2) return json({ ok: false, error: "bad_request" }, 400);
    const offerId = clean(body2.offerId).slice(0, 120) || "offer-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    const who = clean(body2.counterpart).toLowerCase();
    if (!who) return json({ ok: false, error: "counterpart" }, 400);
    let row = await env.DB.prepare("SELECT id FROM full_customers WHERE id=?").bind(who).first();
    if (!row) row = await env.DB.prepare("SELECT id FROM full_customers WHERE username=?").bind(who).first();
    if (!row) return json({ ok: false, error: "counterpart_not_found" }, 404);
    const other = String(row.id);
    if (other === customerId) return json({ ok: false, error: "self" }, 400);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const existing = await env.DB.prepare("SELECT * FROM swap_offers WHERE id=?").bind(offerId).first();
    if (existing) {
      if (String(existing.owner_customer_id) !== customerId) return json({ ok: false, error: "forbidden" }, 403);
      await env.DB.prepare("UPDATE swap_offers SET book_title=?,wanted_title=?,note=?,thread_key=?,sections=?,updated_at=? WHERE id=?").bind(clean(body2.bookTitle).slice(0, 160), clean(body2.wantedTitle).slice(0, 160), clean(body2.note).slice(0, 400), clean(body2.threadKey).slice(0, 120), sectionsJson(body2.sections), now, offerId).run();
    } else {
      await env.DB.prepare("INSERT INTO swap_offers (id,owner_customer_id,counterpart_customer_id,thread_key,book_title,wanted_title,note,status,sections,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)").bind(offerId, customerId, other, clean(body2.threadKey).slice(0, 120), clean(body2.bookTitle).slice(0, 160), clean(body2.wantedTitle).slice(0, 160), clean(body2.note).slice(0, 400), "open", sectionsJson(body2.sections), now, now).run();
    }
    return json({ ok: true, offer: { id: offerId, status: existing ? existing.status : "open", counterpart: other } });
  }
  if (path === "/api/b/chat/offers" && request.method === "GET") {
    let rows;
    if (staff) rows = await env.DB.prepare("SELECT * FROM swap_offers ORDER BY updated_at DESC LIMIT 200").all();
    else if (customerId) rows = await env.DB.prepare("SELECT * FROM swap_offers WHERE owner_customer_id=? OR counterpart_customer_id=? ORDER BY updated_at DESC LIMIT 100").bind(customerId, customerId).all();
    else rows = { results: [] };
    return json({ ok: true, offers: (rows.results || []).map((o) => ({ id: o.id, owner: o.owner_customer_id, counterpart: o.counterpart_customer_id, threadKey: o.thread_key, bookTitle: o.book_title, wantedTitle: o.wanted_title, note: o.note, status: o.status, sections: parseSections(o.sections), updatedAt: o.updated_at })) });
  }
  if (path === "/api/b/chat/offer-status" && request.method === "POST") {
    const body2 = await request.json().catch(() => null);
    if (!body2) return json({ ok: false, error: "bad_request" }, 400);
    const offerId = clean(body2.offerId);
    const status = clean(body2.status);
    if (!["open", "accepted", "rejected", "cancelled"].includes(status)) return json({ ok: false, error: "status" }, 400);
    const offer = await env.DB.prepare("SELECT * FROM swap_offers WHERE id=?").bind(offerId).first();
    if (!offer) return json({ ok: false, error: "not_found" }, 404);
    const isOwner = String(offer.owner_customer_id) === customerId;
    const isOther = String(offer.counterpart_customer_id) === customerId;
    if (!staff) {
      if (!isOwner && !isOther) return json({ ok: false, error: "forbidden" }, 403);
      if (status === "cancelled" && !isOwner && !isOther) return json({ ok: false, error: "forbidden" }, 403);
      if ((status === "accepted" || status === "rejected") && !isOther) return json({ ok: false, error: "forbidden" }, 403);
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await env.DB.prepare("UPDATE swap_offers SET status=?,updated_at=? WHERE id=?").bind(status, now, offerId).run();
    return json({ ok: true, offer: { id: offerId, status } });
  }
  return json({ ok: false, error: "not_found" }, 404);
}
__name(handleChat, "handleChat");
__name2(handleChat, "handleChat");
var defaults = {
  loanLimits: { label: "29 \xB7 \u062D\u062F \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u0631\u0629 \u062D\u0633\u0628 \u0627\u0644\u0645\u0633\u062A\u0648\u0649", enabled: false, value: { reader: 0, enthusiast: 0, librarian: 0 } },
  earlyReturn: { label: "34 \xB7 \u0645\u0643\u0627\u0641\u0623\u0629 \u0627\u0644\u0631\u062C\u0648\u0639 \u0628\u062F\u0631\u064A", enabled: false, value: { percent: 0 } },
  shipping: { label: "68 \xB7 \u0634\u062D\u0646 \u0627\u0644\u0645\u062D\u0627\u0641\u0638\u0627\u062A", enabled: false, value: { rates: [] } },
  levels: { label: "76 \xB7 \u0645\u0633\u062A\u0648\u064A\u0627\u062A \u0627\u0644\u0639\u0636\u0648\u064A\u0629", enabled: false, value: { thresholds: [] } },
  firstReferral: { label: "78 \xB7 \u0645\u0643\u0627\u0641\u0623\u0629 \u0623\u0648\u0644 \u0637\u0644\u0628 \u0648\u0627\u0644\u062F\u0639\u0648\u0629", enabled: false, value: { firstOrderPoints: 0, referralPoints: 0 } },
  doublePoints: { label: "81 \xB7 \u0623\u064A\u0627\u0645 \u0645\u0636\u0627\u0639\u0641\u0629 \u0627\u0644\u0646\u0642\u0627\u0637", enabled: false, value: { dates: [] } },
  expiry: { label: "82 \xB7 \u0627\u0646\u062A\u0647\u0627\u0621 \u0627\u0644\u0646\u0642\u0627\u0637", enabled: false, value: { months: 0, warningDays: 0 } },
  birthday: { label: "85 \xB7 \u0647\u062F\u064A\u0629 \u0627\u0644\u0645\u064A\u0644\u0627\u062F", enabled: false, value: { points: 0 } },
  staffHours: { label: "115 \xB7 \u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0644\u062A\u0648\u0627\u0635\u0644", enabled: false, value: { text: "" } },
  firstVoucher: { label: "193 \xB7 \u0642\u0633\u064A\u0645\u0629 \u0623\u0648\u0644 \u0637\u0644\u0628", enabled: false, value: { percent: 0, maxAmount: 0 } },
  newsletter: { label: "194 \xB7 \u0646\u0634\u0631\u0629 \u0648\u0627\u062A\u0633\u0627\u0628", enabled: false, value: { day: "", time: "", text: "" } },
  quotes: { label: "12 \xB7 \u0627\u0642\u062A\u0628\u0627\u0633\u0627\u062A \u0627\u0644\u0643\u062A\u0628", enabled: false, value: { books: [] } },
  pages: { label: "13 \xB7 \u0639\u062F\u062F \u0635\u0641\u062D\u0627\u062A \u0627\u0644\u0643\u062A\u0628", enabled: false, value: { books: [] } },
  policies: { label: "173 \xB7 \u0627\u0644\u0633\u064A\u0627\u0633\u0627\u062A", enabled: false, value: { returns: "", shipping: "", privacy: "" } },
  payments: { label: "174 \xB7 \u0634\u0631\u062D \u0637\u0631\u0642 \u0627\u0644\u062F\u0641\u0639", enabled: false, value: { text: "" } },
  about: { label: "181 \xB7 \u0645\u0646 \u0646\u062D\u0646 \u0648\u0627\u0644\u062A\u0648\u0627\u0635\u0644", enabled: false, value: { text: "", phone: "", email: "" } }
};
async function handleDraftRules(request, env, who) {
  if (who?.role !== "owner") return Response.json({ ok: false, error: "owner_only" }, { status: 403 });
  const key = "raf-draft-rules-b22", row = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(key).first();
  let saved = {};
  try {
    saved = JSON.parse(row?.value || "{}");
  } catch {
  }
  const settings = {};
  for (const [k, v] of Object.entries(defaults)) settings[k] = { ...v, ...saved[k] };
  if (request.method === "GET") return Response.json({ ok: true, revision: row?.value || null, settings }, { headers: { "cache-control": "no-store" } });
  if (request.method !== "POST") return Response.json({ ok: false }, { status: 405 });
  const text = await request.text();
  if (text.length > 1e5) return Response.json({ ok: false, error: "too_large" }, { status: 413 });
  let b;
  try {
    b = JSON.parse(text);
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  if (!Object.hasOwn(defaults, b.key) || b.expectedRevision !== (row?.value || null) || b.enabled !== false || !b.value || typeof b.value !== "object" || Array.isArray(b.value)) return Response.json({ ok: false, error: "draft_only_or_conflict" }, { status: 409 });
  const value = JSON.stringify(b.value);
  if (value.length > 2e4 || /[<>]/.test(value)) return Response.json({ ok: false, error: "draft_fields" }, { status: 400 });
  saved[b.key] = { enabled: false, value: b.value };
  const next = JSON.stringify(saved);
  let r;
  if (row) r = await env.DB.prepare("UPDATE full_kv SET value=?,updated_at=datetime('now') WHERE key=? AND value=?").bind(next, key, row.value).run();
  else r = await env.DB.prepare("INSERT OR IGNORE INTO full_kv(key,value) VALUES (?,?)").bind(key, next).run();
  if (!r.meta?.changes) return Response.json({ ok: false, error: "changed_retry" }, { status: 409 });
  return Response.json({ ok: true, revision: next }, { headers: { "cache-control": "no-store" } });
}
__name(handleDraftRules, "handleDraftRules");
__name2(handleDraftRules, "handleDraftRules");
var json2 = /* @__PURE__ */ __name2((d, s = 200) => Response.json(d, { status: s, headers: { "cache-control": "no-store" } }), "json");
async function handleLoans(request, env, who) {
  const u = new URL(request.url), p = u.pathname;
  if (!p.startsWith("/api/b/loans/")) return null;
  if (!who) return json2({ ok: false, error: "auth_required" }, 401);
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS full_loan_extensions(id TEXT PRIMARY KEY,order_id INTEGER,customer_id TEXT,product_id TEXT,days INTEGER,status TEXT DEFAULT 'pending',created_at TEXT DEFAULT (datetime('now')),decided_at TEXT)").run();
  await env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS full_loan_ext_pending ON full_loan_extensions(order_id,product_id) WHERE status='pending'").run();
  if (p === "/api/b/loans/extend" && request.method === "POST") {
    if (who.role !== "customer") return json2({ ok: false, error: "customer_required" }, 403);
    const b = await request.json().catch(() => ({})), oid = Number(b.orderId), pid = String(b.productId || ""), days = Number(b.days);
    if (!Number.isSafeInteger(oid) || !Number.isInteger(days) || days < 1 || days > 90) return json2({ ok: false, error: "invalid_fields" }, 400);
    const row = await env.DB.prepare("SELECT payload,status FROM full_orders WHERE id=? AND customer_id=?").bind(oid, who.customerId).first();
    if (!row) return json2({ ok: false, error: "not_found" }, 404);
    let order;
    try {
      order = JSON.parse(row.payload);
    } catch {
      return json2({ ok: false }, 409);
    }
    const item = order.items?.find((x) => String(x.id) === pid && x.type === "\u0627\u0633\u062A\u0639\u0627\u0631\u0629");
    if (!item?.dueAt || order.rentalClosed || ["\u0645\u0643\u062A\u0645\u0644", "\u0645\u0644\u063A\u064A"].includes(row.status)) return json2({ ok: false, error: "not_active" }, 409);
    const exists = await env.DB.prepare("SELECT id FROM full_loan_extensions WHERE order_id=? AND product_id=? AND status='pending'").bind(oid, pid).first();
    if (exists) return json2({ ok: false, error: "already_pending" }, 409);
    const id = "ext-" + crypto.randomUUID();
    try {
      await env.DB.prepare("INSERT INTO full_loan_extensions(id,order_id,customer_id,product_id,days) VALUES (?,?,?,?,?)").bind(id, oid, who.customerId, pid, days).run();
    } catch {
      return json2({ ok: false, error: "already_pending" }, 409);
    }
    return json2({ ok: true, id });
  }
  if (p === "/api/b/loans/extensions" && request.method === "GET") {
    if (who.role === "customer") return json2({ ok: true, extensions: (await env.DB.prepare("SELECT id,order_id,product_id,days,status,created_at FROM full_loan_extensions WHERE customer_id=? ORDER BY created_at DESC LIMIT 100").bind(who.customerId).all()).results });
    if (who.role !== "owner") return json2({ ok: false, error: "owner_only" }, 403);
    return json2({ ok: true, extensions: (await env.DB.prepare("SELECT e.*,c.display_name FROM full_loan_extensions e LEFT JOIN full_customers c ON c.id=e.customer_id ORDER BY created_at DESC LIMIT 150").all()).results });
  }
  if (p === "/api/b/loans/decide" && request.method === "POST") {
    if (who.role !== "owner") return json2({ ok: false, error: "owner_only" }, 403);
    const b = await request.json().catch(() => ({}));
    if (!["approve", "reject"].includes(b.action)) return json2({ ok: false, error: "action" }, 400);
    const ext = await env.DB.prepare("SELECT * FROM full_loan_extensions WHERE id=? AND status='pending'").bind(String(b.id || "")).first();
    if (!ext) return json2({ ok: false, error: "not_pending" }, 409);
    if (b.action === "reject") {
      await env.DB.prepare("UPDATE full_loan_extensions SET status='rejected',decided_at=datetime('now') WHERE id=? AND status='pending'").bind(ext.id).run();
      return json2({ ok: true });
    }
    const row = await env.DB.prepare("SELECT payload,status FROM full_orders WHERE id=? AND customer_id=?").bind(ext.order_id, ext.customer_id).first();
    if (!row) return json2({ ok: false, error: "order_missing" }, 409);
    let order = JSON.parse(row.payload);
    const item = order.items?.find((x) => x.id === ext.product_id && x.type === "\u0627\u0633\u062A\u0639\u0627\u0631\u0629");
    if (!item?.dueAt || order.rentalClosed || ["\u0645\u0643\u062A\u0645\u0644", "\u0645\u0644\u063A\u064A"].includes(row.status)) return json2({ ok: false, error: "not_active" }, 409);
    const previousDueAt = item.dueAt;
    item.dueAt = new Date(Date.parse(item.dueAt) + ext.days * 864e5).toISOString();
    order.loanExtensions = [...order.loanExtensions || [], { id: ext.id, productId: ext.product_id, days: ext.days, previousDueAt, dueAt: item.dueAt, at: (/* @__PURE__ */ new Date()).toISOString() }];
    const guard = /* @__PURE__ */ __name2((key, sql, ...args) => env.DB.prepare("INSERT INTO full_assert(k) SELECT '" + key + "' WHERE " + sql).bind(...args), "guard");
    try {
      await env.DB.batch([guard("loan_ext_pending", "NOT EXISTS(SELECT 1 FROM full_loan_extensions WHERE id=? AND status='pending')", ext.id), guard("loan_ext_order", "NOT EXISTS(SELECT 1 FROM full_orders WHERE id=? AND payload=? AND status=?)", ext.order_id, row.payload, row.status), env.DB.prepare("UPDATE full_orders SET payload=? WHERE id=?").bind(JSON.stringify(order), ext.order_id), env.DB.prepare("UPDATE full_loan_extensions SET status='approved',decided_at=datetime('now') WHERE id=?").bind(ext.id)]);
    } catch {
      return json2({ ok: false, error: "changed_retry" }, 409);
    }
    return json2({ ok: true, dueAt: item.dueAt });
  }
  if (p === "/api/b/loans/reminders" && request.method === "GET") {
    if (who.role !== "owner") return json2({ ok: false, error: "owner_only" }, 403);
    const rows = (await env.DB.prepare("SELECT id,payload FROM full_orders WHERE status NOT IN ('\u0645\u0643\u062A\u0645\u0644','\u0645\u0644\u063A\u064A','cancelled','completed') ORDER BY id DESC LIMIT 2000").all()).results || [], reminders = [];
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" });
    const tomorrow = day.format(new Date(Date.now() + 864e5));
    for (const row of rows) {
      let o;
      try {
        o = JSON.parse(row.payload);
      } catch {
        continue;
      }
      if (o.rentalClosed) continue;
      for (const i of o.items || []) if (i.type === "\u0627\u0633\u062A\u0639\u0627\u0631\u0629" && i.dueAt && Number.isFinite(Date.parse(i.dueAt)) && day.format(new Date(i.dueAt)) === tomorrow) reminders.push({ orderId: row.id, title: i.title, customer: o.customer || "", phone: o.phone || "", dueAt: i.dueAt });
    }
    return json2({ ok: true, reminders });
  }
  return json2({ ok: false }, 404);
}
__name(handleLoans, "handleLoans");
__name2(handleLoans, "handleLoans");
var safe = /* @__PURE__ */ __name2((x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), "safe");
function bookPath(p) {
  return "/books/" + encodeURIComponent(String(p.id)) + "/" + encodeURIComponent(String(p.title || "book").trim().replace(/\s+/g, "-").slice(0, 100));
}
__name(bookPath, "bookPath");
__name2(bookPath, "bookPath");
async function bookLanding(request, env) {
  const u = new URL(request.url);
  let id;
  try {
    id = decodeURIComponent(u.pathname.split("/")[2] || "");
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
  let site;
  try {
    site = JSON.parse(row.value);
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const p = (site.products || []).find((p2) => String(p2.id) === id);
  if (!p) return new Response("\u0627\u0644\u0643\u062A\u0627\u0628 \u0645\u0634 \u0645\u0648\u062C\u0648\u062F", { status: 404 });
  const link = u.origin + bookPath(p), detail = "/?page=bookDetail&book=" + encodeURIComponent(p.id);
  const title = String(p.title || "\u0643\u062A\u0627\u0628"), description = String(p.description || [p.author, p.category, p.type].filter(Boolean).join(" \xB7 ")).replace(/<[^>]*>/g, "").slice(0, 250);
  let image;
  try {
    if (!p.coverImage) throw Error();
    const x = new URL(p.coverImage, u.origin);
    if (x.protocol === "https:") image = x.href;
  } catch {
  }
  return new Response('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + safe(title) + ' \xB7 \u0639\u0644\u0649 \u0627\u0644\u0631\u0641</title><link rel="canonical" href="' + safe(link) + '"><meta property="og:type" content="book"><meta property="og:title" content="' + safe(title) + '"><meta property="og:description" content="' + safe(description) + '"><meta name="description" content="' + safe(description) + '"><meta property="og:url" content="' + safe(link) + '">' + (image ? '<meta property="og:image" content="' + safe(image) + '"><meta name="twitter:card" content="summary_large_image">' : "") + "<style>body{margin:0;background:#f6f0e4;color:#264438;font:18px/1.9 Tahoma,Arial}main{max-width:650px;margin:40px auto;padding:24px}img{max-width:200px;max-height:300px;object-fit:contain}a{display:inline-block;padding:12px 20px;color:white;background:#31574b;border-radius:10px}h1{font-size:1.7rem}</style></head><body><main>" + (image ? '<img src="' + safe(image) + '" alt="\u063A\u0644\u0627\u0641 ' + safe(title) + '">' : "") + "<h1>" + safe(title) + "</h1><p>" + safe(p.author || "") + "</p><p>" + safe(description) + '</p><a href="' + safe(detail) + '">\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u0643\u062A\u0627\u0628 \u0648\u0637\u0644\u0628\u0647 \u0645\u0646 \u0627\u0644\u0645\u0643\u062A\u0628\u0629</a></main></body></html>', { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" } });
}
__name(bookLanding, "bookLanding");
__name2(bookLanding, "bookLanding");
var out2 = /* @__PURE__ */ __name2((d, s = 200) => Response.json(d, { status: s, headers: { "cache-control": "no-store" } }), "out");
function can(who, panel) {
  return who?.role === "owner" || who?.role === "employee" && (who.employee?.accessMode === "full" || who.employee?.permissions?.includes(panel));
}
__name(can, "can");
__name2(can, "can");
async function handleAdminExtras(request, env, who) {
  const u = new URL(request.url);
  if (!u.pathname.startsWith("/api/b/admin/")) return null;
  if (!["owner", "employee"].includes(who?.role)) return out2({ ok: false, error: "auth_required" }, 401);
  if (u.pathname === "/api/b/admin/points-expiry/run") {
    if (who.role !== "owner") return out2({ ok: false, error: "forbidden" }, 403);
    if (request.method !== "POST") return out2({ ok: false }, 405);
    let b = {};
    try {
      b = await request.json();
    } catch {
    }
    const customerId = String(b.customerId || "").slice(0, 120);
    if (!customerId) return out2({ ok: false, error: "customer_required" }, 400);
    const m = await Promise.resolve().then(() => (init_points_expiry(), points_expiry_exports));
    const cfg = await m.expiryConfig(env);
    if (b.apply === true) {
      const r2 = await m.applyExpiry(env, customerId);
      return out2({ ok: true, ...r2, config: cfg });
    }
    const r = await m.planExpiry(env, customerId, cfg);
    return out2({ ok: true, dryRun: true, ...r, config: cfg });
  }
  if (u.pathname === "/api/b/admin/login-alerts") {
    if (who.role !== "owner") return out2({ ok: false, error: "owner_only" }, 403);
    const rows = (await env.DB.prepare("SELECT id,customer_id,ua,ip_masked,created_at FROM full_login_alerts ORDER BY id DESC LIMIT 100").all()).results || [];
    return out2({ ok: true, alerts: rows });
  }
  if (request.method !== "GET") return out2({ ok: false }, 405);
  const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
  const site = JSON.parse(row?.value || "{}");
  if (u.pathname === "/api/b/admin/search") {
    const q = (u.searchParams.get("q") || "").trim().toLowerCase().slice(0, 100);
    if (q.length < 2) return out2({ ok: true, books: [], orders: [], customers: [] });
    const has = /* @__PURE__ */ __name2((x) => String(x || "").toLowerCase().includes(q), "has");
    const result = { ok: true, books: [], orders: [], customers: [] };
    const inventory = (await env.DB.prepare("SELECT product_id,stock FROM full_inventory").all()).results || [];
    const stocks = new Map(inventory.map((x) => [String(x.product_id), x.stock]));
    const types = who.employee?.permissionMatrix?.booksPanel?.dataTypes;
    const visible = /* @__PURE__ */ __name2((x) => who.role === "owner" || !types || types.includes(x.type), "visible");
    if (can(who, "booksPanel")) result.books = (site.products || []).filter((x) => visible(x) && [x.id, x.title, x.author, x.sku].some(has)).slice(0, 30).map((x) => ({ id: x.id, title: x.title, author: x.author, stock: x.stockUnlimited ? null : stocks.get(String(x.id)) ?? x.stockQuantity }));
    if (who.role === "owner") {
      result.customers = (await env.DB.prepare("SELECT id,username,display_name,phone FROM full_customers WHERE instr(lower(coalesce(username,'')),?)>0 OR instr(lower(coalesce(display_name,'')),?)>0 OR instr(coalesce(phone,''),?)>0 LIMIT 30").bind(q, q, q).all()).results || [];
      result.orders = (await env.DB.prepare("SELECT id,status,created_at FROM full_orders WHERE instr(CAST(id AS TEXT),?)>0 OR instr(lower(payload),?)>0 ORDER BY id DESC LIMIT 30").bind(q, q).all()).results || [];
    }
    return out2(result);
  }
  if (u.pathname === "/api/b/admin/catalog") {
    if (!can(who, "booksPanel")) return out2({ ok: false, error: "forbidden" }, 403);
    return out2({ ok: true });
  }
  if (u.pathname === "/api/b/admin/audit") {
    if (who.role !== "owner") return out2({ ok: false, error: "owner_only" }, 403);
    const events = (await env.DB.prepare("SELECT order_id,actor,action,from_status,to_status,created_at FROM full_order_events ORDER BY id DESC LIMIT 150").all()).results || [];
    return out2({ ok: true, catalog: (site.catalogAudit || []).slice(-150).reverse(), orders: events });
  }
  return out2({ ok: false, error: "not_found" }, 404);
}
__name(handleAdminExtras, "handleAdminExtras");
__name2(handleAdminExtras, "handleAdminExtras");
var headers = { "cache-control": "no-store" };
var out3 = /* @__PURE__ */ __name2((d, status = 200) => Response.json(d, { status, headers }), "out");
async function handleAccount(request, env, identity) {
  const u = new URL(request.url), p = u.pathname;
  if (!p.startsWith("/api/b/account/")) return null;
  if (identity?.role !== "customer") return out3({ ok: false, error: "auth_required" }, 401);
  const cid = String(identity.customerId);
  if (p === "/api/b/account/order-status" && request.method === "GET") {
    const num = String(u.searchParams.get("number") || "").trim().toUpperCase();
    if (!/^ER-\d{5,12}$/.test(num)) return out3({ ok: false, error: "bad_number" }, 400);
    const rows = (await env.DB.prepare("SELECT id,status,created_at,payload FROM full_orders WHERE customer_id=? ORDER BY id DESC LIMIT 200").bind(cid).all()).results || [];
    for (const row2 of rows) {
      let data;
      try {
        data = JSON.parse(row2.payload);
      } catch {
        continue;
      }
      if (String(data.number || "").toUpperCase() === num) return out3({ ok: true, order: { number: num, status: row2.status, createdAt: row2.created_at || null, items: (data.items || []).slice(0, 20).map((i) => ({ title: String(i.title || "").slice(0, 120), quantity: Number(i.quantity) || 1 })) } });
    }
    return out3({ ok: false, error: "not_found" }, 404);
  }
  if (p === "/api/b/account/loans" && request.method === "GET") {
    const rows = (await env.DB.prepare("SELECT id,status,payload FROM full_orders WHERE customer_id=? ORDER BY id DESC LIMIT 200").bind(cid).all()).results || [];
    const loans = [];
    for (const row2 of rows) {
      let data;
      try {
        data = JSON.parse(row2.payload);
      } catch {
        continue;
      }
      for (const item of data.items || []) {
        if (item.type !== "\u0627\u0633\u062A\u0639\u0627\u0631\u0629") continue;
        const due = item.dueAt || null, closed = !!data.rentalClosed || ["\u0645\u0643\u062A\u0645\u0644", "\u0645\u0644\u063A\u064A"].includes(row2.status);
        loans.push({ orderId: row2.id, productId: item.id, title: item.title, quantity: item.quantity || 1, status: row2.status, deliveredAt: data.deliveredAt || null, dueAt: due, closed, overdue: !closed && !!due && Date.parse(due) < Date.now() });
      }
    }
    return out3({ ok: true, loans });
  }
  if (p === "/api/b/account/points-expiry" && request.method === "GET") {
    let cfg = { enabled: false, months: 12, noticeDays: 30 };
    try {
      const row2 = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
      const site = row2 && row2.value ? JSON.parse(row2.value) : null;
      const c = site && site.settings && site.settings.pointsExpiry;
      if (c && typeof c === "object") cfg = { ...cfg, ...c };
    } catch {
    }
    const months = Math.max(1, Math.min(60, Number(cfg.months) || 12)), notice = Math.max(0, Math.min(120, Number(cfg.noticeDays) || 30));
    const cust = await env.DB.prepare("SELECT points FROM full_customers WHERE id=?").bind(cid).first();
    const rows = (await env.DB.prepare("SELECT delta,created_at FROM full_points_ledger WHERE customer_id=? ORDER BY created_at ASC, id ASC").bind(cid).all()).results || [];
    const now = Date.now(), MS_DAY2 = 24 * 3600 * 1e3;
    const earns = [];
    let spent = 0;
    for (const r of rows) {
      const d = Number(r.delta) || 0;
      if (d > 0) {
        const t = Date.parse(String(r.created_at).replace(" ", "T") + "Z");
        earns.push({ delta: d, t: Number.isFinite(t) ? t : now });
      } else if (d < 0) {
        spent += -d;
      }
    }
    let overdue = 0, expiringSoon = 0, nextExpiry = null, remaining = spent;
    for (const e of earns) {
      let d = e.delta;
      if (remaining > 0) {
        const use = Math.min(remaining, d);
        remaining -= use;
        d -= use;
      }
      if (d <= 0) continue;
      const exp = e.t + months * 30 * MS_DAY2;
      if (exp <= now) overdue += d;
      else if (exp <= now + notice * MS_DAY2) expiringSoon += d;
      if (exp > now && (nextExpiry === null || exp < nextExpiry)) nextExpiry = exp;
    }
    return out3({ ok: true, enabled: !!cfg.enabled, months, noticeDays: notice, balance: Number(cust && cust.points || 0), overdue, expiringSoon, nextExpiryDate: nextExpiry ? new Date(nextExpiry).toISOString() : null, deductionImplemented: false });
  }
  if (!["/api/b/account/notes", "/api/b/account/preferences"].includes(p)) return out3({ ok: false }, 404);
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS full_customer_extras (customer_id TEXT PRIMARY KEY,notes TEXT NOT NULL DEFAULT '{}',preferences TEXT NOT NULL DEFAULT '{}',updated_at TEXT)").run();
  const row = await env.DB.prepare("SELECT notes,preferences FROM full_customer_extras WHERE customer_id=?").bind(cid).first();
  const field = p.endsWith("/notes") ? "notes" : "preferences";
  let value = {};
  try {
    value = JSON.parse(row?.[field] || "{}");
  } catch {
  }
  if (request.method === "GET") return out3({ ok: true, [field]: value });
  if (request.method !== "POST") return out3({ ok: false }, 405);
  const text = await request.text();
  if (text.length > 12e3) return out3({ ok: false, error: "too_large" }, 413);
  let b;
  try {
    b = JSON.parse(text);
  } catch {
    return out3({ ok: false, error: "bad_json" }, 400);
  }
  if (field === "notes") {
    const id = String(b.productId || "").trim();
    if (!/^[\w-]{1,100}$/.test(id)) return out3({ ok: false, error: "product" }, 400);
    const siteRow2 = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
    let products = [];
    try {
      products = JSON.parse(siteRow2.value).products || [];
    } catch {
    }
    if (!products.some((x) => String(x.id) === id)) return out3({ ok: false, error: "not_found" }, 404);
    const note = String(b.note || "").trim().slice(0, 2e3);
    if (note) {
      if (!value[id] && Object.keys(value).length >= 100) return out3({ ok: false, error: "notes_limit" }, 400);
      value[id] = note;
    } else delete value[id];
  } else {
    if (!["whatsapp", "none"].includes(b.channel)) return out3({ ok: false, error: "channel" }, 400);
    value = { channel: b.channel };
  }
  await env.DB.prepare("INSERT INTO full_customer_extras(customer_id,notes,preferences,updated_at) VALUES (?,?,?,datetime('now')) ON CONFLICT(customer_id) DO UPDATE SET " + field + "=excluded." + field + ",updated_at=excluded.updated_at").bind(cid, field === "notes" ? JSON.stringify(value) : "{}", field === "preferences" ? JSON.stringify(value) : "{}").run();
  return out3({ ok: true, [field]: value });
}
__name(handleAccount, "handleAccount");
__name2(handleAccount, "handleAccount");
var KEY = "el3rab-v2-site-data";
function settingsPart(site, group) {
  if (group === "paymentDelivery") return { payments: site.settings?.payments || {}, delivery: site.settings?.delivery || {} };
  if (group === "pointsExpiry") return site.settings?.pointsExpiry || { enabled: false, months: 12, noticeDays: 30 };
  if (group === "referrals") return site.settings?.referrals || {};
  if (group === "points") return Object.fromEntries(["pointsEarnRate", "rentalPointsEarnRate", "pointValue", "minPointsUse", "giftCardFullPointsGap"].map((k) => [k, site.commerce?.[k] ?? null]));
  if (group === "discounts") return site.commerce?.discounts || [];
  if (group === "extraLocations") return site.settings?.extraLocations || [];
  if (group === "heroSlider") return { images: [], autoplay: true, intervalSeconds: 5, ...site.settings?.heroSlider || {} };
  if (group === "timeAppearance") return { autoDayTheme: site.settings?.autoDayTheme !== false, autoWeatherTheme: site.settings?.autoWeatherTheme !== false, palettes: site.settings?.timeThemePalettes || {} };
  if (group === "ownerWelcome") return { title: site.settings?.ownerGateTitle || "welcome back Batman" };
  if (group === "bookClub") return site.settings?.bookClub || {};
  if (group === "readingMilestones") return site.settings?.readingMilestones || [];
  if (group === "serviceCards") return site.settings?.serviceCards || [];
  if (group === "headerNavigation") return site.settings?.headerNavigation || {};
  if (group === "magazineEntries") return site.settings?.magazineEntries || [];
  if (group === "publicTeam") return site.staff || [];
  if (group === "readerAssistant") return site.settings?.readerAssistant || {};
  if (["social", "footerNavigation"].includes(group)) return site.settings?.[group] || {};
  if (group === "siteMap") return { descriptions: site.settings?.siteMapDescriptions || {}, visibility: site.settings?.siteMapVisibility || {}, order: site.settings?.siteMapOrder || [] };
  if (group === "autoCarousel") return { enabled: site.settings?.autoCarouselEnabled !== false, intervalMs: site.settings?.carouselIntervalMs || 5e3 };
  if (["typography", "scrollRail"].includes(group)) return site.settings?.[group] || {};
  if (group === "faqStyle") return site.settings?.faqStyle || { fontFamily: "", fontSize: 13, radius: 14, cardHeight: 165, columns: 3, gap: 12 };
  if (group === "faqs") return site.settings?.faqs || [];
  if (group === "floatingControls") return site.settings?.floatingControls || {};
  if (group === "servicePolicies") return Object.fromEntries(["rental", "trade", "usedMarketplace"].map((k) => [k, site.settings?.[k] || {}]));
  if (group === "weeklyDeal") return site.settings?.weeklyDeal || {};
  if (group === "seriesCatalog") return site.settings?.seriesCatalog || [];
  if (group === "studyCatalog") return site.settings?.studyCatalog || { grades: [] };
  if (group === "homeSections") return { visibility: site.settings?.sectionVisibility || {}, order: site.settings?.sectionOrder || [] };
  if (group === "designStudio") return site.settings?.designStudio || { version: 1, sections: {} };
  return null;
}
__name(settingsPart, "settingsPart");
__name2(settingsPart, "settingsPart");
async function settingsRevision(site, group) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(settingsPart(site, group))));
  return [...new Uint8Array(bytes)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
__name(settingsRevision, "settingsRevision");
__name2(settingsRevision, "settingsRevision");
async function settingsCommand(request, env, identity) {
  const owner2 = identity?.role === "owner";
  const DESIGN_GROUPS = ["studyCatalog", "seriesCatalog", "homeSections", "designStudio", "typography", "heroSlider", "autoCarousel", "scrollRail", "floatingControls", "headerNavigation", "footerNavigation", "serviceCards", "publicTeam", "social", "faqs", "faqStyle", "bookClub", "magazineEntries", "readingMilestones", "weeklyDeal", "readerAssistant", "siteMap", "timeAppearance", "ownerWelcome"];
  const designStaff = !owner2 && identity?.role === "employee" && (identity.employee?.accessMode === "full" || Array.isArray(identity.employee?.permissions) && identity.employee.permissions.includes("themesPanel"));
  if (!owner2 && !designStaff) return Response.json({ ok: false, error: "forbidden" }, { status: 403 });
  const useGroups = /* @__PURE__ */ __name2(() => owner2 ? groups : groups.filter((g) => DESIGN_GROUPS.includes(g)), "useGroups");
  const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(KEY).first();
  if (!row) return Response.json({ ok: false, error: "commerce_missing" }, { status: 409 });
  const site = JSON.parse(row.value), groups = ["studyCatalog", "seriesCatalog", "homeSections", "paymentDelivery", "points", "discounts", "weeklyDeal", "servicePolicies", "faqs", "faqStyle", "floatingControls", "typography", "scrollRail", "siteMap", "autoCarousel", "social", "footerNavigation", "readerAssistant", "publicTeam", "magazineEntries", "headerNavigation", "serviceCards", "bookClub", "readingMilestones", "ownerWelcome", "timeAppearance", "heroSlider", "extraLocations", "designStudio", "pointsExpiry", "referrals"];
  const output = /* @__PURE__ */ __name2(async () => ({ ok: true, groups: Object.fromEntries(await Promise.all(useGroups().map(async (g) => [g, { revision: await settingsRevision(site, g), value: settingsPart(site, g) }]))) }), "output");
  if (request.method === "GET") return Response.json(await output(), { headers: { "cache-control": "no-store" } });
  const text = await request.text();
  if (text.length > 6e5) return Response.json({ ok: false, error: "too_large" }, { status: 413 });
  let b;
  try {
    b = JSON.parse(text);
  } catch {
    return Response.json({ ok: false, error: "settings_fields" }, { status: 400 });
  }
  if (!owner2 && !DESIGN_GROUPS.includes(b.group)) return Response.json({ ok: false, error: "forbidden" }, { status: 403 });
  if (!groups.includes(b.group) || b.expectedRevision !== await settingsRevision(site, b.group)) return Response.json({ ok: false, error: "settings_conflict" }, { status: 409 });
  const value = b.value, num = /* @__PURE__ */ __name2((n, max = 1e6) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= max, "num"), str = /* @__PURE__ */ __name2((s, max = 200) => typeof s === "string" && s.length <= max && !/[<>]/.test(s), "str");
  let valid = false;
  site.settings ||= {};
  site.commerce ||= {};
  if (b.group === "paymentDelivery") {
    valid = value && value.payments && value.delivery && ["instapay", "wallet", "bankOwner"].every((k) => str(value.payments[k])) && ["basePerItem", "maxFee", "freeThreshold", "metroDiscount", "metroMinFee"].every((k) => num(value.delivery[k]));
    if (valid) {
      site.settings.payments = { ...site.settings.payments || {}, ...Object.fromEntries(["instapay", "wallet", "bankOwner"].map((k) => [k, value.payments[k]])) };
      site.settings.delivery = Object.fromEntries(["basePerItem", "maxFee", "freeThreshold", "metroDiscount", "metroMinFee"].map((k) => [k, value.delivery[k]]));
    }
  }
  if (b.group === "timeAppearance") {
    const keys = ["start", "end", "card", "ink", "muted", "accent"];
    valid = value && typeof value.autoDayTheme === "boolean" && typeof value.autoWeatherTheme === "boolean" && value.palettes && typeof value.palettes === "object" && !Array.isArray(value.palettes) && Object.keys(value.palettes).every((k) => ["morning", "noon", "sunset", "night"].includes(k)) && Object.values(value.palettes).every((p) => p && keys.every((k) => typeof p[k] === "string" && /^#[0-9a-f]{6}$/i.test(p[k])));
    if (valid) {
      site.settings.autoDayTheme = value.autoDayTheme;
      site.settings.autoWeatherTheme = value.autoWeatherTheme;
      site.settings.timeThemePalettes = Object.fromEntries(Object.entries(value.palettes).map(([phase, p]) => [phase, Object.fromEntries(keys.map((k) => [k, p[k]]))]));
    }
  }
  if (b.group === "extraLocations") {
    const keys = ["governorate", "center", "locality"];
    valid = Array.isArray(value) && value.length <= 1e3 && value.every((x) => x && keys.every((k) => str(x[k], 120) && x[k].trim())) && new Set(value.map((x) => JSON.stringify(keys.map((k) => x?.[k]?.trim())))).size === value.length;
    if (valid) site.settings.extraLocations = value.map((x) => Object.fromEntries(keys.map((k) => [k, x[k].trim()])));
  }
  if (b.group === "ownerWelcome") {
    valid = value && str(value.title, 90) && value.title.trim();
    if (valid) site.settings.ownerGateTitle = value.title.trim();
  }
  if (b.group === "points") {
    const keys = ["pointsEarnRate", "rentalPointsEarnRate", "pointValue", "minPointsUse", "giftCardFullPointsGap"];
    valid = value && keys.every((k) => num(value[k], k === "pointValue" ? 100 : 1e5));
    if (valid) for (const k of keys) site.commerce[k] = value[k];
  }
  if (b.group === "weeklyDeal") {
    valid = value && Array.isArray(value.bookIds) && value.bookIds.length <= 3 && new Set(value.bookIds.filter(Boolean)).size === value.bookIds.filter(Boolean).length && value.bookIds.every((id) => id === "" || (site.products || []).some((p) => p.id === id)) && num(value.percent, 90) && value.percent >= 1;
    if (valid) site.settings.weeklyDeal = { bookIds: value.bookIds, percent: value.percent };
  }
  const image = /* @__PURE__ */ __name2((v) => !v || typeof v === "string" && v.length <= 2e3 && (/^\/(?!\/)[^\s<>]*$/.test(v) || (() => {
    try {
      const u = new URL(v);
      return u.protocol === "https:" && !u.username && !u.password;
    } catch {
      return false;
    }
  })()), "image");
  if (b.group === "heroSlider") {
    valid = value && typeof value.autoplay === "boolean" && Number.isInteger(value.intervalSeconds) && value.intervalSeconds >= 2 && value.intervalSeconds <= 120 && Array.isArray(value.images) && value.images.length <= 30 && new Set(value.images.map((x) => x?.id)).size === value.images.length && value.images.every((x) => x && str(x.id, 120) && x.id.trim() && typeof x.src === "string" && x.src && image(x.src) && ["image", "video"].includes(x.kind) && ["", "image/png", "image/jpeg", "image/webp", "image/gif", "video/mp4", "video/webm"].includes(x.mime || "") && typeof x.loop === "boolean" && typeof x.play === "boolean");
    if (valid) site.settings.heroSlider = { autoplay: value.autoplay, intervalSeconds: value.intervalSeconds, images: value.images.map((x) => ({ id: x.id, src: x.src, kind: x.kind, mime: x.mime || "", loop: x.loop, play: x.play })) };
  }
  if (b.group === "readingMilestones") {
    valid = Array.isArray(value) && value.length <= 100 && value.every((x) => x && Number.isInteger(x.count) && x.count >= 1 && x.count <= 1e5 && str(x.reward, 500) && x.reward.trim());
    if (valid) site.settings.readingMilestones = value.map((x) => ({ count: x.count, reward: x.reward }));
  }
  if (b.group === "bookClub") {
    valid = value && str(value.title, 300) && value.title.trim() && str(value.author, 300) && str(value.date || "", 40) && (!value.date || Number.isFinite(Date.parse(value.date))) && Number.isInteger(value.capacity) && value.capacity >= 1 && value.capacity <= 1e5 && num(value.ticketPrice) && image(value.ticketImageSource) && Array.isArray(value.slots) && value.slots.length <= 100 && value.slots.every((x) => str(x, 300) && x.trim());
    if (valid) site.settings.bookClub = { title: value.title, author: value.author, date: value.date || "", capacity: value.capacity, ticketPrice: value.ticketPrice, ticketImageSource: value.ticketImageSource || "", slots: [...value.slots] };
  }
  if (b.group === "serviceCards") {
    const fields = ["nameAr", "nameEn", "captionAr", "captionEn", "descriptionAr", "descriptionEn", "linkLabelAr", "linkLabelEn"];
    valid = Array.isArray(value) && value.length <= 100 && new Set(value.map((x) => x?.id)).size === value.length && value.every((x) => x && str(x.id, 120) && x.id && fields.every((k) => str(x[k] || "", k.startsWith("description") ? 5e3 : 300)) && x.nameAr?.trim() && x.descriptionAr?.trim() && /^[a-zA-Z0-9_-]{1,120}$/.test(x.target) && ["borrow", "trade", "used", "return"].includes(x.style) && ["\u2197", "\u21C4", "\u2667", "\u21A9", "\u2726", "\u2615", "\u2605", "\u2665", "\u25A3"].includes(x.icon) && /^#[0-9a-f]{6}$/i.test(x.color) && image(x.image) && image(x.customUrl));
    if (valid) site.settings.serviceCards = value.map((x) => Object.fromEntries(["id", ...fields, "target", "style", "icon", "color", "image", "customUrl"].map((k) => [k, x[k] || ""])));
  }
  if (b.group === "headerNavigation") {
    const key = /* @__PURE__ */ __name2((k) => typeof k === "string" && /^[a-zA-Z0-9_-]{1,120}$/.test(k) && !["__proto__", "prototype", "constructor"].includes(k), "key"), record = /* @__PURE__ */ __name2((x) => x && typeof x === "object" && !Array.isArray(x), "record"), keys = ["theme", "language", "siteMap", "location", "cart", "finder", "gifts", "mode"];
    valid = value && Number.isInteger(value.maxVisible) && value.maxVisible >= 1 && value.maxVisible <= 12 && Array.isArray(value.order) && value.order.length <= 100 && new Set(value.order).size === value.order.length && value.order.every(key) && Array.isArray(value.hidden) && value.hidden.length <= 100 && value.hidden.every(key) && record(value.icons) && Object.keys(value.icons).length <= 100 && Object.entries(value.icons).every(([k, v]) => key(k) && image(v)) && record(value.destinations) && Object.keys(value.destinations).length <= 100 && Object.entries(value.destinations).every(([k, v]) => key(k) && key(v)) && record(value.mobileTools) && Object.keys(value.mobileTools).every((k) => keys.includes(k) && typeof value.mobileTools[k] === "boolean") && Array.isArray(value.customLinks) && value.customLinks.length <= 50 && new Set(value.customLinks.map((x) => x?.id)).size === value.customLinks.length && value.customLinks.every((x) => x && /^custom-nav-[a-z0-9-]+$/.test(x.id) && str(x.labelAr, 70) && x.labelAr.trim() && str(x.labelEn || "", 70));
    if (valid) site.settings.headerNavigation = { maxVisible: value.maxVisible, order: [...value.order], hidden: [...new Set(value.hidden)], icons: { ...value.icons }, destinations: { ...value.destinations }, mobileTools: { ...value.mobileTools }, customLinks: value.customLinks.map((x) => ({ id: x.id, labelAr: x.labelAr, labelEn: x.labelEn || "" })) };
  }
  if (b.group === "magazineEntries") {
    valid = Array.isArray(value) && value.length <= 200 && new Set(value.map((x) => x?.id)).size === value.length && value.every((x) => x && str(x.id, 120) && x.id && str(x.title, 300) && x.title.trim() && str(x.description, 5e3) && x.description.trim() && image(x.image) && x.image && image(x.link) && str(x.createdAt, 40) && Number.isFinite(Date.parse(x.createdAt)));
    if (valid) site.settings.magazineEntries = value.map((x) => Object.fromEntries(["id", "title", "description", "image", "link", "createdAt"].map((k) => [k, x[k] || ""])));
  }
  if (b.group === "readerAssistant") {
    valid = value && str(value.name, 120) && value.name.trim() && ["friendly", "concise", "detailed"].includes(value.style) && str(value.greeting || "", 2e3) && image(value.avatar) && image(value.icon);
    if (valid) site.settings.readerAssistant = { name: value.name, style: value.style, greeting: value.greeting || "", avatar: value.avatar || "", icon: value.icon || "" };
  }
  if (b.group === "publicTeam") {
    valid = Array.isArray(value) && value.length <= 100 && new Set(value.map((x) => x?.id)).size === value.length && value.every((x) => x && str(x.id, 120) && x.id && str(x.name, 200) && x.name.trim() && str(x.role, 300) && str(x.bio, 3e3) && str(x.tone || "", 100) && image(x.image) && image(x.avatar) && image(x.avatarImage));
    if (valid) site.staff = value.map((x) => Object.fromEntries(["id", "name", "role", "bio", "tone", "image", "avatar", "avatarImage"].filter((k) => x[k] !== void 0).map((k) => [k, x[k]])));
  }
  if (b.group === "social") {
    const https = /* @__PURE__ */ __name2((v) => {
      try {
        const u = new URL(v);
        return u.protocol === "https:" && !u.username && !u.password;
      } catch {
        return false;
      }
    }, "https");
    valid = value && str(value.whatsapp, 80) && (!value.whatsapp || /^\+?[0-9 ()-]{6,30}$/.test(value.whatsapp)) && ["facebook", "instagram", "tiktok"].every((k) => str(value[k], 500) && (!value[k] || https(value[k])));
    if (valid) site.settings.social = Object.fromEntries(["whatsapp", "facebook", "instagram", "tiktok"].map((k) => [k, value[k]]));
  }
  if (b.group === "footerNavigation") {
    const key = /* @__PURE__ */ __name2((s) => typeof s === "string" && /^[a-zA-Z0-9_-]{1,120}$/.test(s), "key");
    valid = value && str(value.titleAr, 200) && str(value.titleEn, 200) && num(value.fontScale, 170) && value.fontScale >= 100 && Array.isArray(value.links) && value.links.length <= 300 && new Set(value.links.map((x) => x?.id)).size === value.links.length && value.links.every((x) => x && key(x.id) && str(x.titleAr, 200) && str(x.titleEn, 200) && (x.enabled === void 0 || typeof x.enabled === "boolean"));
    if (valid) site.settings.footerNavigation = { titleAr: value.titleAr, titleEn: value.titleEn, fontScale: value.fontScale, links: value.links.map((x) => ({ id: x.id, titleAr: x.titleAr, titleEn: x.titleEn, enabled: x.enabled !== false })) };
  }
  if (b.group === "autoCarousel") {
    valid = value && typeof value.enabled === "boolean" && Number.isInteger(value.intervalMs) && value.intervalMs >= 2e3 && value.intervalMs <= 6e4;
    if (valid) {
      site.settings.autoCarouselEnabled = value.enabled;
      site.settings.carouselIntervalMs = value.intervalMs;
    }
  }
  if (b.group === "studyCatalog") {
    const key = /* @__PURE__ */ __name2((x) => typeof x === "string" && /^[a-zA-Z0-9_-]{1,60}$/.test(x), "key"), grades = value && value.grades;
    valid = Array.isArray(grades) && grades.length <= 60 && new Set(grades.map((g) => g && g.id)).size === grades.length && grades.every((g) => g && key(g.id) && str(g.name, 80) && g.name.trim() && typeof g.visible === "boolean" && Array.isArray(g.subjects) && g.subjects.length <= 200 && new Set(g.subjects.map((x) => x && x.id)).size === g.subjects.length && g.subjects.every((x) => x && key(x.id) && str(x.name, 60) && x.name.trim()));
    if (valid) site.settings.studyCatalog = { grades: grades.map((g) => ({ id: g.id, name: g.name, visible: g.visible !== false, subjects: g.subjects.map((x) => ({ id: x.id, name: x.name, visible: x.visible !== false })) })) };
  }
  if (b.group === "seriesCatalog") {
    valid = Array.isArray(value) && value.length <= 200 && new Set(value.map((x) => x && x.name)).size === value.length && value.every((x) => x && str(x.name, 120) && x.name.trim() && str(x.titleEn || "", 120) && ["zigzag", "grid"].includes(x.layout || "zigzag") && ["release", "reading"].includes(x.orderMode || "reading") && image(x.cover) && str(x.musicTrackId || "", 120));
    if (valid) site.settings.seriesCatalog = value.map((x) => ({ name: x.name, titleEn: x.titleEn || "", effect: x.effect || "sparkle", layout: x.layout || "zigzag", orderMode: x.orderMode === "release" ? "release" : "reading", cover: x.cover || "", musicTrackId: x.musicTrackId || "" }));
  }
  if (b.group === "homeSections") {
    const key = /* @__PURE__ */ __name2((x) => typeof x === "string" && /^[a-zA-Z0-9_-]{1,120}$/.test(x) && !["__proto__", "prototype", "constructor"].includes(x), "key"), record = /* @__PURE__ */ __name2((x) => x && typeof x === "object" && !Array.isArray(x), "record");
    valid = record(value.visibility) && Object.keys(value.visibility).length <= 300 && Object.entries(value.visibility).every(([k, v]) => key(k) && typeof v === "boolean") && Array.isArray(value.order) && value.order.length <= 300 && new Set(value.order).size === value.order.length && value.order.every(key);
    if (valid) {
      site.settings.sectionVisibility = { ...site.settings.sectionVisibility || {}, ...value.visibility };
      site.settings.sectionOrder = [...value.order];
    }
  }
  if (b.group === "siteMap") {
    const record = /* @__PURE__ */ __name2((x) => x && typeof x === "object" && !Array.isArray(x), "record"), key = /* @__PURE__ */ __name2((x) => typeof x === "string" && /^[a-zA-Z0-9_-]{1,120}$/.test(x) && !["__proto__", "prototype", "constructor"].includes(x), "key");
    valid = value && record(value.descriptions) && record(value.visibility) && Array.isArray(value.order) && value.order.length <= 300 && new Set(value.order).size === value.order.length && value.order.every(key) && Object.keys(value.descriptions).length <= 300 && Object.entries(value.descriptions).every(([k, v]) => key(k) && str(v, 1e3)) && Object.keys(value.visibility).length <= 300 && Object.entries(value.visibility).every(([k, v]) => key(k) && typeof v === "boolean");
    if (valid) {
      site.settings.siteMapDescriptions = { ...value.descriptions };
      site.settings.siteMapVisibility = { ...value.visibility };
      site.settings.siteMapOrder = [...value.order];
    }
  }
  if (b.group === "scrollRail") {
    valid = value && typeof value.enabled === "boolean" && ["right", "left"].includes(value.side) && ["smooth", "instant"].includes(value.motion);
    if (valid) site.settings.scrollRail = Object.fromEntries(["enabled", "side", "motion"].map((k) => [k, value[k]]));
  }
  if (b.group === "typography") {
    const font = /* @__PURE__ */ __name2((s) => typeof s === "string" && s.length > 0 && s.length < 90 && /^[-\w .+]+$/.test(s), "font"), range = /* @__PURE__ */ __name2((x, min, max) => typeof x === "number" && Number.isFinite(x) && x >= min && x <= max, "range"), color = /* @__PURE__ */ __name2((s) => typeof s === "string" && /^#[0-9a-f]{6}$/i.test(s), "color");
    valid = value && ["heading", "body", "headingAr", "headingEn", "bodyAr", "bodyEn"].every((k) => font(value[k])) && range(value.scale, 0.85, 1.35) && range(value.lineHeight, 1.2, 2.2) && range(value.letterSpacing, -0.03, 0.15) && color(value.textColor) && color(value.mutedColor);
    if (valid) site.settings.typography = Object.fromEntries(["heading", "body", "headingAr", "headingEn", "bodyAr", "bodyEn", "scale", "textColor", "mutedColor", "lineHeight", "letterSpacing"].map((k) => [k, value[k]]));
  }
  if (b.group === "faqs") {
    valid = Array.isArray(value) && value.length <= 100 && new Set(value.map((x) => x?.id)).size === value.length && value.every((x) => x && str(x.id, 120) && str(x.question, 300) && x.question.trim() && str(x.answer, 5e3) && x.answer.trim());
    if (valid) site.settings.faqs = value.map((x) => ({ id: x.id, question: x.question, answer: x.answer }));
  }
  if (b.group === "faqStyle") {
    const range = /* @__PURE__ */ __name2((x, min, max) => typeof x === "number" && Number.isFinite(x) && x >= min && x <= max, "range");
    valid = value && typeof value.fontFamily === "string" && value.fontFamily.length < 90 && range(value.fontSize, 9, 24) && range(value.radius, 0, 32) && range(value.cardHeight, 110, 320) && Number.isInteger(value.columns) && value.columns >= 1 && value.columns <= 4 && range(value.gap, 0, 40);
    if (valid) site.settings.faqStyle = Object.fromEntries(["fontFamily", "fontSize", "radius", "cardHeight", "columns", "gap"].map((k) => [k, value[k]]));
  }
  if (b.group === "floatingControls") {
    valid = value && ["music", "podcast", "contact"].every((k) => typeof value[k] === "boolean");
    if (valid) site.settings.floatingControls = Object.fromEntries(["music", "podcast", "contact"].map((k) => [k, value[k]]));
  }
  if (b.group === "servicePolicies") {
    const r = value?.rental, t = value?.trade, u = value?.usedMarketplace;
    valid = r && t && u && num(r.defaultDeposit) && num(r.defaultDays, 3650) && r.defaultDays >= 1 && Number.isInteger(r.defaultDays) && num(r.dailyFine) && ["perDay", "perBlock"].includes(r.lateFineMode) && Array.isArray(r.lateFineTiers) && r.lateFineTiers.length >= 1 && r.lateFineTiers.length <= 30 && r.lateFineTiers.every((x) => num(x.days, 3650) && Number.isInteger(x.days) && num(x.amount)) && str(r.agreement, 5e3) && str(r.returnPolicy, 5e3) && num(t.minimumPoints) && num(t.pointsCost) && str(t.instructions, 5e3) && ["percent", "fixed"].includes(u.kind) && num(u.amount, u.kind === "percent" ? 100 : 1e6) && ["seller", "buyer"].includes(u.feePayer) && str(u.agreement, 5e3);
    if (valid) {
      site.settings.rental = Object.fromEntries(["defaultDeposit", "defaultDays", "dailyFine", "lateFineMode", "lateFineTiers", "agreement", "returnPolicy"].map((k) => [k, r[k]]));
      site.settings.trade = Object.fromEntries(["minimumPoints", "pointsCost", "instructions"].map((k) => [k, t[k]]));
      site.settings.usedMarketplace = Object.fromEntries(["kind", "amount", "feePayer", "agreement"].map((k) => [k, u[k]]));
    }
  }
  if (b.group === "discounts") {
    valid = Array.isArray(value) && value.length <= 100 && value.every((d) => d && str(d.id, 120) && str(d.name) && ["all", "category", "book", "skus"].includes(d.scope) && str(d.target || "") && ["amount", "percent"].includes(d.valueType) && num(d.percent, 90) && num(d.amount) && typeof d.active === "boolean" && str(d.start || "", 30) && str(d.end || "", 30) && (!d.start || Number.isFinite(Date.parse(d.start))) && (!d.end || Number.isFinite(Date.parse(d.end))) && (!d.start || !d.end || Date.parse(d.end) >= Date.parse(d.start)) && Array.isArray(d.skus) && d.skus.length <= 500 && d.skus.every((s) => str(s, 100)));
    if (valid) site.commerce.discounts = value.map((d) => Object.fromEntries(["id", "name", "scope", "target", "valueType", "percent", "amount", "start", "end", "active", "skus"].map((k) => [k, d[k]])));
  }
  if (b.group === "designStudio") {
    const hexc = /* @__PURE__ */ __name2((v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v), "hexc"), rec = /* @__PURE__ */ __name2((v) => v && typeof v === "object" && !Array.isArray(v), "rec"), sections = value?.sections;
    const txtMap = /* @__PURE__ */ __name2((v) => rec(v) && Object.keys(v).length <= 200 && Object.values(v).every((x) => typeof x === "string" && x.length <= 400), "txtMap");
    const icoMap = /* @__PURE__ */ __name2((v) => rec(v) && Object.keys(v).length <= 6 && Object.values(v).every((x) => typeof x === "string" && x.length <= 12e4 && /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(x)), "icoMap");
    valid = rec(value) && value.version === 1 && rec(sections) && Object.keys(sections).length <= 300 && Object.entries(sections).every(([id, x]) => rec(x) && /^[a-zA-Z0-9_-]{1,120}$/.test(id) && hexc(x.bg) && hexc(x.text) && typeof x.titleSize === "number" && x.titleSize >= 10 && x.titleSize <= 80 && typeof x.coverScale === "number" && x.coverScale >= 50 && x.coverScale <= 200 && typeof x.hover === "boolean" && (x.texts == null || txtMap(x.texts)) && (x.icons == null || icoMap(x.icons)));
    if (valid) site.settings.designStudio = { version: 1, sections: Object.fromEntries(Object.entries(sections).map(([id, x]) => [id, { bg: x.bg, text: x.text, titleSize: Math.round(x.titleSize), coverScale: Math.round(x.coverScale), hover: x.hover, ...x.texts && Object.keys(x.texts).length ? { texts: x.texts } : {}, ...x.icons && Object.keys(x.icons).length ? { icons: x.icons } : {} }])) };
  }
  if (b.group === "referrals") {
    const v = value || {};
    valid = typeof v.enabled === "boolean" && num(v.percent, 100) && num(v.minOrderTotal, 1e7) && Number.isInteger(v.maxOrders) && v.maxOrders >= 0 && v.maxOrders <= 1e3;
    if (valid) site.settings.referrals = { enabled: v.enabled, percent: v.percent, minOrderTotal: v.minOrderTotal, maxOrders: v.maxOrders };
  }
  if (b.group === "pointsExpiry") {
    const v = value || {};
    valid = typeof v.enabled === "boolean" && Number.isInteger(v.months) && v.months >= 1 && v.months <= 60 && Number.isInteger(v.noticeDays) && v.noticeDays >= 0 && v.noticeDays <= 120;
    if (valid) site.settings.pointsExpiry = { enabled: v.enabled, months: v.months, noticeDays: v.noticeDays };
  }
  if (!valid) return Response.json({ ok: false, error: "settings_fields" }, { status: 400 });
  const changed = await env.DB.prepare("UPDATE full_kv SET value=?,updated_at=datetime('now') WHERE key=? AND value=?").bind(JSON.stringify(site), KEY, row.value).run();
  if (!changed.meta?.changes) return Response.json({ ok: false, error: "settings_conflict" }, { status: 409 });
  return Response.json(await output());
}
__name(settingsCommand, "settingsCommand");
__name2(settingsCommand, "settingsCommand");
var KEY2 = "el3rab-v2-site-data";
var clean2 = /* @__PURE__ */ __name2((p) => {
  const x = { ...p };
  delete x._catalogRevision;
  delete x.stockQuantity;
  return x;
}, "clean");
async function catalogRevision(p) {
  if (!p) return null;
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(clean2(p))));
  return [...new Uint8Array(bytes)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
__name(catalogRevision, "catalogRevision");
__name2(catalogRevision, "catalogRevision");
async function handleCatalog(request, env, identity, h) {
  const { ApiError: ApiError2, staffIdentity: staffIdentity2, componentOfType: componentOfType2, assertStmt: assertStmt2, stockLogStmt: stockLogStmt2 } = h;
  const b = await request.json().catch(() => null);
  if (!b || !Array.isArray(b.changes) || !b.changes.length || b.changes.length > 10) throw new ApiError2(400, "bad_catalog_command");
  const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(KEY2).first();
  if (!row) throw new ApiError2(409, "commerce_missing");
  const site = JSON.parse(row.value), products = [...site.products || []], archived = [...site.archivedProducts || []], stmts = [], seen = /* @__PURE__ */ new Set(), audit = [];
  for (const c of b.changes) {
    const id = String(c.id || c.product?.id || "");
    if (!/^[\w-]{1,120}$/.test(id) || seen.has(id)) throw new ApiError2(400, "bad_product_id");
    seen.add(id);
    const index = products.findIndex((p2) => String(p2.id) === id), old = index >= 0 ? products[index] : null;
    if (c.expectedRevision !== await catalogRevision(old)) throw new ApiError2(409, "catalog_conflict");
    if (!old && archived.some((p2) => String(p2.id) === id)) throw new ApiError2(409, "archived_product_id");
    const deleting = c.action === "archive";
    if (deleting && !old) throw new ApiError2(404, "not_found");
    const p = deleting ? old : { ...c.product, id };
    delete p._catalogRevision;
    const types = [old?.type, p.type].filter(Boolean).map(componentOfType2);
    await staffIdentity2(env, identity, "booksPanel", deleting ? "delete" : old ? "edit" : "create", types);
    const inv = await env.DB.prepare("SELECT * FROM full_inventory WHERE product_id=?").bind(id).first();
    const actor = identity.role === "owner" ? "owner" : "employee:" + String(identity.employee?.id || identity.id || "");
    if (deleting) {
      products.splice(index, 1);
      archived.push({ ...old, archivedAt: (/* @__PURE__ */ new Date()).toISOString() });
    } else {
      delete p.archivedAt;
      if (!String(p.title || "").trim() || typeof p.type !== "string" || !Number.isFinite(p.price) || p.price < 0 || p.price > 1e7) throw new ApiError2(400, "bad_product");
      if (/(?:media:|blob:|data:)/i.test(JSON.stringify(p))) throw new ApiError2(409, "local_media_not_shared");
      for (const field of ["coverImage", "audioSampleSource", "pdfSampleSource"]) {
        const u = String(p[field] || "");
        if (u && !/^https:\/\/[^\s<>"']+$/.test(u) && !/^\/(?!\/)[\w.\/%?#=&-]+$/.test(u)) throw new ApiError2(400, "bad_media_url");
      }
      if ((p.galleryImages || []).some((u) => typeof u !== "string" || !/^https:\/\/[^\s<>"']+$/.test(u) && !/^\/(?!\/)[\w.\/%?#=&-]+$/.test(u))) throw new ApiError2(400, "bad_media_url");
      const raw = JSON.stringify(p);
      if (raw.length > 8e5) throw new ApiError2(400, "product_too_large");
      if (/(?:media:|blob:|data:)/i.test(raw)) throw new ApiError2(409, "local_media_not_shared");
      const mediaValue = /* @__PURE__ */ __name2((v) => Array.isArray(v) && !v.length ? "" : v || "", "mediaValue");
      for (const field of ["fullPdfSource", "fullAudioSource", "pdfChapters", "audioChapters"]) if (JSON.stringify(mediaValue(p[field])) !== JSON.stringify(mediaValue(old?.[field]))) throw new ApiError2(409, "private_media_pending");
      const unlimited = p.stockUnlimited === true || p.stockQuantity == null;
      if (!unlimited && (!Number.isSafeInteger(p.stockQuantity) || p.stockQuantity < 0 || p.stockQuantity > 1e7)) throw new ApiError2(400, "bad_stock");
      const oldUnlimited = old?.stockUnlimited === true || !inv && old?.stockQuantity == null;
      const stockChanged = !old || unlimited !== oldUnlimited || !unlimited && Number(p.stockQuantity) !== Number(c.expectedStock);
      if (old && stockChanged && (inv ? Number(inv.stock) : old.stockQuantity) !== c.expectedStock) throw new ApiError2(409, "stock_conflict");
      if (old && !stockChanged) p.stockQuantity = unlimited ? null : inv ? Number(inv.stock) : old.stockQuantity;
      if (old && (unlimited !== oldUnlimited || p.type !== old.type)) {
        const held = await env.DB.prepare("SELECT COUNT(*) n FROM full_orders WHERE status NOT IN ('\u0645\u0644\u063A\u064A','\u0645\u0631\u0641\u0648\u0636','\u0645\u0643\u062A\u0645\u0644','cancelled','completed') AND EXISTS (SELECT 1 FROM json_each(full_orders.payload,'$.items') WHERE json_extract(value,'$.id')=?)").bind(id).first();
        if (Number(held.n)) throw new ApiError2(409, "stock_mode_has_orders");
        stmts.push(assertStmt2(env, "catalog_stock_mode", "EXISTS(SELECT 1 FROM full_orders WHERE status NOT IN ('\u0645\u0644\u063A\u064A','\u0645\u0631\u0641\u0648\u0636','\u0645\u0643\u062A\u0645\u0644','cancelled','completed') AND EXISTS (SELECT 1 FROM json_each(full_orders.payload,'$.items') WHERE json_extract(value,'$.id')=?))", id));
      }
      if (inv && stockChanged) stmts.push(assertStmt2(env, "catalog_stock", "NOT EXISTS(SELECT 1 FROM full_inventory WHERE product_id=? AND stock=?)", id, c.expectedStock));
      const nextStock = unlimited ? inv ? Number(inv.stock) : 0 : Number(p.stockQuantity);
      stmts.push(env.DB.prepare("INSERT INTO full_inventory(product_id,sku,title,type,price,stock,updated_by) VALUES(?,?,?,?,?,?,?) ON CONFLICT(product_id) DO UPDATE SET sku=excluded.sku,title=excluded.title,type=excluded.type,price=excluded.price,stock=CASE WHEN ? THEN excluded.stock ELSE full_inventory.stock END,updated_at=datetime('now'),updated_by=excluded.updated_by").bind(id, String(p.sku || ""), p.title, p.type, p.price, nextStock, actor, stockChanged ? 1 : 0));
      if (stockChanged) stmts.push(stockLogStmt2(env, id, nextStock - (inv ? Number(inv.stock) : 0), "catalog_adjust", actor, "catalog:" + crypto.randomUUID()));
      p.stockUnlimited = unlimited;
      p.stockQuantity = unlimited ? null : nextStock;
      if (index >= 0) products[index] = p;
      else products.push(p);
    }
    audit.push({ id, action: deleting ? "archive" : old ? "edit" : "create", actor, at: (/* @__PURE__ */ new Date()).toISOString() });
  }
  site.categories = [.../* @__PURE__ */ new Set([...site.categories || [], ...products.map((p) => p.category).filter(Boolean)])];
  site.authors = site.authors || [];
  for (const p of products) if (p.author && !site.authors.some((a) => a.name === p.author)) site.authors.push({ name: p.author, initials: [...p.author].slice(0, 2).join(""), count: 0 });
  site.products = products;
  site.archivedProducts = archived;
  site.catalogAudit = [...site.catalogAudit || [], ...audit].slice(-500);
  stmts.unshift(assertStmt2(env, "catalog_revision", "NOT EXISTS(SELECT 1 FROM full_kv WHERE key=? AND value=?)", KEY2, row.value));
  stmts.push(env.DB.prepare("UPDATE full_kv SET value=?,updated_at=datetime('now') WHERE key=?").bind(JSON.stringify(site), KEY2));
  try {
    await env.DB.batch(stmts);
  } catch (e) {
    if (String(e.message).includes("phase3_assertion_failed")) throw new ApiError2(409, "catalog_conflict");
    throw e;
  }
  return Response.json({ ok: true, changed: audit.map((x) => x.id) });
}
__name(handleCatalog, "handleCatalog");
__name2(handleCatalog, "handleCatalog");
var MAX = 512 * 1024;
var CAP = 10 * 1024 * 1024;
function receiptScope(identity, guestId) {
  return identity?.role === "customer" ? "customer:" + identity.customerId : !identity && guestId ? "guest:" + guestId : null;
}
__name(receiptScope, "receiptScope");
__name2(receiptScope, "receiptScope");
function receiptMime(b) {
  if (b.length >= 24 && [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => b[i] === v) && String.fromCharCode(...b.slice(12, 16)) === "IHDR") return "image/png";
  if (b.length >= 4 && b[0] === 255 && b[1] === 216 && b[2] === 255 && b.at(-2) === 255 && b.at(-1) === 217) return "image/jpeg";
  if (b.length >= 16 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}
__name(receiptMime, "receiptMime");
__name2(receiptMime, "receiptMime");
async function requireReceipt(env, id, scope, ApiError2) {
  if (!/^[a-f0-9-]{36}$/.test(String(id || ""))) throw new ApiError2(400, "missing_private_receipt");
  const row = await env.DB.prepare("SELECT id,owner_scope,order_id FROM private_receipts WHERE id=?").bind(id).first();
  if (!row || row.owner_scope !== scope || row.order_id != null) throw new ApiError2(409, "receipt_unavailable");
  return row;
}
__name(requireReceipt, "requireReceipt");
__name2(requireReceipt, "requireReceipt");
function receiptClaim(env, id, scope, orderId, assertStmt2) {
  return [env.DB.prepare("UPDATE private_receipts SET order_id=? WHERE id=? AND owner_scope=? AND order_id IS NULL").bind(orderId, id, scope), assertStmt2(env, "receipt_claim", "NOT EXISTS(SELECT 1 FROM private_receipts WHERE id=? AND owner_scope=? AND order_id=?)", id, scope, orderId)];
}
__name(receiptClaim, "receiptClaim");
__name2(receiptClaim, "receiptClaim");
async function handleReceipt(request, env, ctx, h) {
  const { ApiError: ApiError2, assertStmt: assertStmt2, authorizeOrder } = h, url = new URL(request.url), base = "/api/p3/private-receipts";
  const scope = receiptScope(ctx.identity, ctx.guestId), id = url.pathname.slice(base.length + 1);
  if (env.STAGING_RECEIPTS !== "1") throw new ApiError2(404, "not_found");
  if (url.pathname === base && request.method === "GET") {
    if (!scope) throw new ApiError2(401, "auth_required");
    const rows = await env.DB.prepare("SELECT id,mime,size,order_id,created_at FROM private_receipts WHERE owner_scope=? ORDER BY created_at DESC LIMIT 30").bind(scope).all();
    return Response.json({ ok: true, receipts: rows.results || [] });
  }
  if (url.pathname === base && request.method === "POST") {
    if (!scope) throw new ApiError2(401, "auth_required");
    if (request.headers.get("x-synthetic-test") !== "1") throw new ApiError2(400, "synthetic_receipt_only");
    const declared = Number(request.headers.get("content-length") || 0);
    if (declared > MAX) throw new ApiError2(413, "receipt_too_large");
    const bytes = new Uint8Array(await request.arrayBuffer());
    if (!bytes.length || bytes.length > MAX) throw new ApiError2(413, "receipt_too_large");
    const mime = receiptMime(bytes);
    if (!mime || request.headers.get("content-type") !== mime) throw new ApiError2(415, "unsupported_receipt");
    const count = await env.DB.prepare("SELECT COUNT(*) n FROM private_receipts WHERE owner_scope=? AND created_at>datetime('now','-1 hour')").bind(scope).first();
    if (Number(count.n) >= 12) throw new ApiError2(429, "receipt_rate_limit");
    const rid = crypto.randomUUID(), hex = [...bytes].map((x) => x.toString(16).padStart(2, "0")).join("");
    try {
      await env.DB.batch([assertStmt2(env, "receipt_cap", "(SELECT COALESCE(SUM(size),0) FROM private_receipts)+?>?", bytes.length, CAP), assertStmt2(env, "receipt_rate", "(SELECT COUNT(*) FROM private_receipts WHERE owner_scope=? AND created_at>datetime('now','-1 hour'))>=12", scope), env.DB.prepare("INSERT INTO private_receipts(id,owner_scope,mime,size,data) VALUES(?,?,?,?,unhex(?))").bind(rid, scope, mime, bytes.length, hex)]);
    } catch (e) {
      if (String(e.message).includes("phase3_assertion_failed")) throw new ApiError2(409, "receipt_capacity");
      throw e;
    }
    return Response.json({ ok: true, id: rid, mime, size: bytes.length, syntheticTest: true }, { status: 201 });
  }
  if (!/^[a-f0-9-]{36}$/.test(id)) throw new ApiError2(404, "not_found");
  const row = await env.DB.prepare("SELECT id,owner_scope,order_id,mime,size,hex(data) hexdata FROM private_receipts WHERE id=?").bind(id).first();
  if (!row) throw new ApiError2(404, "not_found");
  if (row.owner_scope !== scope) {
    if (!row.order_id) throw new ApiError2(403, "forbidden");
    await authorizeOrder(row.order_id);
  }
  if (request.method === "GET") {
    const bytes = Uint8Array.from(row.hexdata.match(/../g) || [], (x) => parseInt(x, 16));
    return new Response(bytes, { headers: { "content-type": row.mime, "content-length": String(row.size), "cache-control": "private, no-store", "x-content-type-options": "nosniff", "content-disposition": 'inline; filename="synthetic-receipt"', "cross-origin-resource-policy": "same-origin" } });
  }
  if (request.method === "DELETE") {
    if (row.owner_scope !== scope || row.order_id != null) throw new ApiError2(403, "forbidden");
    await env.DB.prepare("DELETE FROM private_receipts WHERE id=? AND owner_scope=? AND order_id IS NULL").bind(id, scope).run();
    return Response.json({ ok: true });
  }
  throw new ApiError2(405, "method_not_allowed");
}
__name(handleReceipt, "handleReceipt");
__name2(handleReceipt, "handleReceipt");
var MAX2 = 10 * 1024 * 1024;
var CAP2 = 60 * 1024 * 1024;
var HOURLY = 12;
var KINDS = /* @__PURE__ */ new Set(["customer", "guarantor"]);
function rentalScope(identity) {
  return identity && identity.role === "customer" ? "customer:" + identity.customerId : null;
}
__name(rentalScope, "rentalScope");
__name2(rentalScope, "rentalScope");
function rentalDocMime(b) {
  if (b.length >= 24 && [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => b[i] === v) && String.fromCharCode(...b.slice(12, 16)) === "IHDR") return "image/png";
  if (b.length >= 4 && b[0] === 255 && b[1] === 216 && b[2] === 255) return "image/jpeg";
  if (b.length >= 16 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}
__name(rentalDocMime, "rentalDocMime");
__name2(rentalDocMime, "rentalDocMime");
async function requireRentalDoc(env, id, scope, kind, ApiError2) {
  if (!/^[a-f0-9-]{36}$/.test(String(id || ""))) throw new ApiError2(400, "rental_docs_required");
  const row = await env.DB.prepare("SELECT id,owner_scope,doc_kind,order_id FROM rental_docs WHERE id=?").bind(id).first();
  if (!row || row.owner_scope !== scope || String(row.doc_kind) !== String(kind) || row.order_id != null) {
    throw new ApiError2(409, "rental_doc_unavailable");
  }
  return row;
}
__name(requireRentalDoc, "requireRentalDoc");
__name2(requireRentalDoc, "requireRentalDoc");
function rentalDocClaim(env, id, scope, orderId, assertStmt2) {
  return [
    env.DB.prepare("UPDATE rental_docs SET order_id=? WHERE id=? AND owner_scope=? AND order_id IS NULL").bind(orderId, id, scope),
    assertStmt2(env, "rental_doc", "NOT EXISTS (SELECT 1 FROM rental_docs WHERE id=? AND order_id=?)", id, orderId)
  ];
}
__name(rentalDocClaim, "rentalDocClaim");
__name2(rentalDocClaim, "rentalDocClaim");
async function handleRentalDoc(request, env, ctx, h) {
  const { ApiError: ApiError2, assertStmt: assertStmt2, authorizeOrder } = h;
  const url = new URL(request.url), base = "/api/p3/rental-docs";
  const scope = rentalScope(ctx.identity);
  const id = url.pathname.slice(base.length + 1);
  if (url.pathname === base && request.method === "POST") {
    if (!scope) throw new ApiError2(401, "auth_required");
    const kind = String(request.headers.get("x-rental-kind") || "").trim();
    if (!KINDS.has(kind)) throw new ApiError2(400, "rental_doc_kind");
    const declared = Number(request.headers.get("content-length") || 0);
    if (declared > MAX2) throw new ApiError2(413, "rental_doc_too_large");
    const bytes = new Uint8Array(await request.arrayBuffer());
    if (!bytes.length || bytes.length > MAX2) throw new ApiError2(413, "rental_doc_too_large");
    const mime = rentalDocMime(bytes);
    if (!mime || request.headers.get("content-type") !== mime) throw new ApiError2(415, "rental_doc_type");
    const stats = await env.DB.prepare("SELECT COUNT(*) n, COALESCE(SUM(size),0) total FROM rental_docs WHERE owner_scope=? AND created_at>datetime('now','-1 hour')").bind(scope).first();
    if (Number(stats.n) >= HOURLY) throw new ApiError2(429, "rental_doc_rate");
    const all = await env.DB.prepare("SELECT COALESCE(SUM(size),0) total FROM rental_docs").first();
    if (Number(all.total) + bytes.length > CAP2) throw new ApiError2(409, "rental_doc_cap");
    const rid = crypto.randomUUID(), hex = [...bytes].map((x) => x.toString(16).padStart(2, "0")).join("");
    await env.DB.prepare("INSERT INTO rental_docs (id,order_id,owner_scope,doc_kind,mime,size,data,created_at) VALUES (?,NULL,?,?,?,?,unhex(?),datetime('now'))").bind(rid, scope, kind, mime, bytes.length, hex).run();
    return Response.json({ ok: true, id: rid, kind, mime, size: bytes.length }, { status: 201 });
  }
  if (!/^[a-f0-9-]{36}$/.test(id)) throw new ApiError2(404, "not_found");
  const row = await env.DB.prepare("SELECT id,owner_scope,doc_kind,order_id,mime,size,hex(data) AS hexdata FROM rental_docs WHERE id=?").bind(id).first();
  if (!row) throw new ApiError2(404, "not_found");
  if (row.owner_scope !== scope) {
    if (row.order_id == null) throw new ApiError2(403, "forbidden");
    await authorizeOrder(row.order_id);
  }
  if (request.method === "GET") {
    const bytes = Uint8Array.from(row.hexdata.match(/../g) || [], (x) => parseInt(x, 16));
    return new Response(bytes, {
      headers: {
        "content-type": row.mime,
        "content-length": String(row.size),
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff"
      }
    });
  }
  if (request.method === "DELETE") {
    if (row.owner_scope !== scope || row.order_id != null) throw new ApiError2(403, "forbidden");
    await env.DB.prepare("DELETE FROM rental_docs WHERE id=? AND owner_scope=? AND order_id IS NULL").bind(id, scope).run();
    return Response.json({ ok: true });
  }
  throw new ApiError2(405, "method_not_allowed");
}
__name(handleRentalDoc, "handleRentalDoc");
__name2(handleRentalDoc, "handleRentalDoc");
var WATCHED = [
  ["status", "\u0627\u0644\u062D\u0627\u0644\u0629 \u0627\u0644\u062C\u062F\u064A\u062F\u0629"],
  ["returnStatus", "\u062D\u0627\u0644\u0629 \u0627\u0644\u0625\u0631\u062C\u0627\u0639"],
  ["paymentStatus", "\u062D\u0627\u0644\u0629 \u0627\u0644\u062F\u0641\u0639"],
  ["approvalStatus", "\u0627\u0639\u062A\u0645\u0627\u062F \u0627\u0644\u0639\u0631\u0636"],
  ["sellerDecision", "\u0642\u0631\u0627\u0631 \u0627\u0644\u0628\u0627\u0626\u0639"],
  ["adminDecision", "\u0642\u0631\u0627\u0631 \u0627\u0644\u0625\u062F\u0627\u0631\u0629"],
  ["refundAmount", "\u0645\u0628\u0644\u063A \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F"],
  ["trackingCode", "\u0643\u0648\u062F \u0627\u0644\u062A\u062A\u0628\u0639"]
];
var MAX_NOTICES = 30;
function clean3(v) {
  return String(v == null ? "" : v).trim();
}
__name(clean3, "clean3");
__name2(clean3, "clean");
function digits(v) {
  return String(v == null ? "" : v).replace(/\D/g, "");
}
__name(digits, "digits");
__name2(digits, "digits");
function label(req) {
  return clean3(req.serviceName) || clean3(req.type) || clean3(req.serviceKey) || "\u0637\u0644\u0628 \u062E\u062F\u0645\u0629";
}
__name(label, "label");
__name2(label, "label");
function valueText(field, raw) {
  if (field === "refundAmount") {
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return "\u0628\u062F\u0648\u0646 \u0645\u0628\u0644\u063A";
    return n.toLocaleString("en-US") + " \u062C.\u0645";
  }
  const map = {
    approved: "\u062A\u0645\u062A \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629",
    rejected: "\u0645\u0631\u0641\u0648\u0636",
    pending: "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u0642\u0631\u0627\u0631",
    accepted: "\u062A\u0645 \u0627\u0644\u0642\u0628\u0648\u0644",
    cancelled: "\u0645\u0644\u063A\u064A",
    open: "\u0645\u0641\u062A\u0648\u062D"
  };
  const s = clean3(raw);
  return map[s] || s;
}
__name(valueText, "valueText");
__name2(valueText, "valueText");
async function ensureSchema2(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS chat_threads (thread_key TEXT PRIMARY KEY, kind TEXT, subject TEXT, owner_customer_id TEXT, owner_username TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS chat_messages (id TEXT PRIMARY KEY, thread_key TEXT NOT NULL, sender_role TEXT NOT NULL, sender_id TEXT, sender_name TEXT, body TEXT NOT NULL, created_at TEXT NOT NULL, read_at TEXT)").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_chat_messages_thread ON chat_messages(thread_key, created_at)").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS chat_thread_members (thread_key TEXT NOT NULL, customer_id TEXT NOT NULL, added_at TEXT NOT NULL, PRIMARY KEY (thread_key, customer_id))").run();
}
__name(ensureSchema2, "ensureSchema2");
__name2(ensureSchema2, "ensureSchema");
async function owner(env, req) {
  const ids = [req.accountId, req.customerId, req.details && req.details.accountId, req.details && req.details.ownerAccountId].map(clean3).filter(Boolean);
  for (const id of ids) {
    const row = await env.DB.prepare("SELECT id,username FROM full_customers WHERE id=?").bind(id).first();
    if (row) return row;
  }
  const names = [req.username, req.accountUsername, req.ownerUsername, req.details && req.details.ownerUsername].map((v) => clean3(v).toLowerCase()).filter(Boolean);
  for (const name of names) {
    const row = await env.DB.prepare("SELECT id,username FROM full_customers WHERE username=?").bind(name).first();
    if (row) return row;
  }
  const phone = digits(req.phone || req.details && req.details.phone);
  if (phone.length >= 8) {
    const row = await env.DB.prepare("SELECT id,username FROM full_customers WHERE replace(replace(replace(phone,' ',''),'-',''),'+','')=?").bind(phone).first();
    if (row) return row;
  }
  return null;
}
__name(owner, "owner");
__name2(owner, "owner");
function changes(before, after) {
  const out4 = [];
  for (const [field, name] of WATCHED) {
    const a = clean3(before[field]), b = clean3(after[field]);
    if (a === b) continue;
    if (!b) continue;
    out4.push(name + ": " + valueText(field, after[field]));
  }
  return out4;
}
__name(changes, "changes");
__name2(changes, "changes");
function body(req, lines) {
  return ["\u062A\u062D\u062F\u064A\u062B \u0639\u0644\u0649 \u0637\u0644\u0628\u0643: " + label(req)].concat(lines, ["\u062A\u0642\u062F\u0631 \u062A\u0631\u062F \u0639\u0644\u0649 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0645\u0646 \u0635\u0646\u062F\u0648\u0642 \u0627\u0644\u0648\u0627\u0631\u062F."]).join("\n").slice(0, 900);
}
__name(body, "body");
__name2(body, "body");
async function notifyServiceRequestChanges(env, before, after) {
  if (!Array.isArray(before) || !Array.isArray(after) || !after.length) return 0;
  const prior = /* @__PURE__ */ new Map();
  for (const r of before) if (r && r.id) prior.set(String(r.id), r);
  let sent = 0;
  let schemaReady2 = false;
  for (const req of after) {
    if (sent >= MAX_NOTICES) break;
    if (!req || !req.id) continue;
    const old = prior.get(String(req.id));
    let lines;
    if (old) {
      lines = changes(old, req);
    } else {
      const status = clean3(req.status);
      if (!status || status === "\u062C\u062F\u064A\u062F") continue;
      lines = ["\u0627\u0644\u062D\u0627\u0644\u0629 \u0627\u0644\u062C\u062F\u064A\u062F\u0629: " + valueText("status", status)];
    }
    if (!lines.length) continue;
    const who = await owner(env, req);
    if (!who) continue;
    const threadKey = "service-" + String(req.id);
    const text = body(req, lines);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    if (!schemaReady2) {
      await ensureSchema2(env);
      schemaReady2 = true;
    }
    const last = await env.DB.prepare("SELECT body FROM chat_messages WHERE thread_key=? ORDER BY created_at DESC LIMIT 1").bind(threadKey).first();
    if (last && String(last.body) === text) continue;
    const thread = await env.DB.prepare("SELECT thread_key,owner_customer_id FROM chat_threads WHERE thread_key=?").bind(threadKey).first();
    if (!thread) {
      await env.DB.prepare("INSERT INTO chat_threads (thread_key,kind,subject,owner_customer_id,owner_username,created_at,updated_at) VALUES (?,?,?,?,?,?,?)").bind(threadKey, "service", label(req).slice(0, 120), String(who.id), clean3(who.username), now, now).run();
    } else if (!clean3(thread.owner_customer_id)) {
      await env.DB.prepare("UPDATE chat_threads SET owner_customer_id=?,owner_username=? WHERE thread_key=?").bind(String(who.id), clean3(who.username), threadKey).run();
    }
    const id = "msg-" + Date.now() + "-" + Math.random().toString(36).slice(2, 9);
    await env.DB.prepare("INSERT INTO chat_messages (id,thread_key,sender_role,sender_id,sender_name,body,created_at,read_at) VALUES (?,?,?,?,?,?,?,NULL)").bind(id, threadKey, "admin", "staff", "\u0627\u0644\u0625\u062F\u0627\u0631\u0629", text, now).run();
    await env.DB.prepare("UPDATE chat_threads SET updated_at=? WHERE thread_key=?").bind(now, threadKey).run();
    sent++;
  }
  return sent;
}
__name(notifyServiceRequestChanges, "notifyServiceRequestChanges");
__name2(notifyServiceRequestChanges, "notifyServiceRequestChanges");
async function notifyOrderChange(env, order, lines) {
  try {
    if (!order || !order.id || !Array.isArray(lines) || !lines.length) return 0;
    let payload = {};
    try {
      payload = JSON.parse(order.payload || "{}");
    } catch (_) {
    }
    const number = clean3(payload.number || order.id);
    const cid = clean3(order.customer_id);
    let who = null;
    if (cid) who = await env.DB.prepare("SELECT id,username FROM full_customers WHERE id=?").bind(cid).first();
    if (!who) return 0;
    await ensureSchema2(env);
    const threadKey = "order:" + number;
    const text = ("\u062A\u062D\u062F\u064A\u062B \u0639\u0644\u0649 \u0637\u0644\u0628\u0643 \u0631\u0642\u0645 " + number + "\n" + lines.join("\n") + "\n\u062A\u0642\u062F\u0631 \u062A\u0631\u062F \u0639\u0644\u0649 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0645\u0646 \u0635\u0646\u062F\u0648\u0642 \u0627\u0644\u0648\u0627\u0631\u062F.").slice(0, 900);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const thread = await env.DB.prepare("SELECT thread_key,owner_customer_id FROM chat_threads WHERE thread_key=?").bind(threadKey).first();
    if (!thread) {
      await env.DB.prepare("INSERT INTO chat_threads (thread_key,kind,subject,owner_customer_id,owner_username,created_at,updated_at) VALUES (?,?,?,?,?,?,?)").bind(threadKey, "order", ("\u0637\u0644\u0628 \u0643\u062A\u0628 " + number).slice(0, 120), String(who.id), clean3(who.username), now, now).run();
    } else if (!clean3(thread.owner_customer_id)) {
      await env.DB.prepare("UPDATE chat_threads SET owner_customer_id=?,owner_username=? WHERE thread_key=?").bind(String(who.id), clean3(who.username), threadKey).run();
    }
    const id = "msg-" + Date.now() + "-" + Math.random().toString(36).slice(2, 9);
    await env.DB.prepare("INSERT INTO chat_messages (id,thread_key,sender_role,sender_id,sender_name,body,created_at,read_at) VALUES (?,?,?,?,?,?,?,NULL)").bind(id, threadKey, "admin", "staff", "\u0627\u0644\u0625\u062F\u0627\u0631\u0629", text, now).run();
    await env.DB.prepare("UPDATE chat_threads SET updated_at=? WHERE thread_key=?").bind(now, threadKey).run();
    return 1;
  } catch (_) {
    return 0;
  }
}
__name(notifyOrderChange, "notifyOrderChange");
__name2(notifyOrderChange, "notifyOrderChange");
var STATUS = {
  purchase: ["\u062C\u062F\u064A\u062F", "\u062A\u0645 \u0627\u0644\u062A\u0623\u0643\u064A\u062F", "\u062C\u0627\u0631\u064A \u0627\u0644\u0634\u062D\u0646", "\u062A\u0645 \u0627\u0644\u062A\u0633\u0644\u064A\u0645", "\u0645\u0643\u062A\u0645\u0644", "\u0645\u0644\u063A\u064A"],
  rental: ["\u062C\u062F\u064A\u062F", "\u062A\u0645 \u0627\u0644\u062A\u0623\u0643\u064A\u062F", "\u062C\u0627\u0631\u064A \u0627\u0644\u0634\u062D\u0646", "\u062A\u0645 \u0627\u0644\u062A\u0633\u0644\u064A\u0645", "\u0645\u0643\u062A\u0645\u0644", "\u0645\u0644\u063A\u064A"],
  trade: ["\u062C\u062F\u064A\u062F", "\u062A\u0645 \u0627\u0644\u062A\u0623\u0643\u064A\u062F", "\u0645\u062A\u0627\u062D \u0644\u0644\u0645\u0642\u0627\u064A\u0636\u0629", "\u062A\u0645 \u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u0645\u0642\u0627\u064A\u0636\u0629", "\u0645\u0631\u0641\u0648\u0636"]
};
var STATUS_NEW = "\u062C\u062F\u064A\u062F";
var POSITIVE = /* @__PURE__ */ new Set(["\u062A\u0645 \u0627\u0644\u062A\u0623\u0643\u064A\u062F", "\u062C\u0627\u0631\u064A \u0627\u0644\u0634\u062D\u0646", "\u062A\u0645 \u0627\u0644\u062A\u0633\u0644\u064A\u0645", "\u0645\u0643\u062A\u0645\u0644"]);
var CANCEL = /* @__PURE__ */ new Set(["\u0645\u0644\u063A\u064A", "\u0645\u0631\u0641\u0648\u0636"]);
var COMPLETED_OR_SHIPPED = /* @__PURE__ */ new Set(["\u062C\u0627\u0631\u064A \u0627\u0644\u0634\u062D\u0646", "\u062A\u0645 \u0627\u0644\u062A\u0633\u0644\u064A\u0645", "\u0645\u0643\u062A\u0645\u0644"]);
var STATUS_ALIAS = {
  new: "\u062C\u062F\u064A\u062F",
  confirmed: "\u062A\u0645 \u0627\u0644\u062A\u0623\u0643\u064A\u062F",
  shipped: "\u062C\u0627\u0631\u064A \u0627\u0644\u0634\u062D\u0646",
  delivered: "\u062A\u0645 \u0627\u0644\u062A\u0633\u0644\u064A\u0645",
  completed: "\u0645\u0643\u062A\u0645\u0644",
  cancelled: "\u0645\u0644\u063A\u064A",
  rejected: "\u0645\u0631\u0641\u0648\u0636"
};
var PAYMENT_COD = "\u0627\u0644\u062F\u0641\u0639 \u0639\u0646\u062F \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645";
var PAYMENT_APPROVED_SET = /* @__PURE__ */ new Set(["\u062A\u0645 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062F\u0641\u0639 \u0628\u0648\u0627\u0633\u0637\u0629 \u0627\u0644\u0625\u062F\u0627\u0631\u0629", "\u062A\u0645 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062F\u0641\u0639"]);
var PAYMENT_APPROVED_BY_ADMIN = "\u062A\u0645 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062F\u0641\u0639 \u0628\u0648\u0627\u0633\u0637\u0629 \u0627\u0644\u0625\u062F\u0627\u0631\u0629";
var PAYMENT_REJECTED_RECEIPT = "\u062A\u0645 \u0631\u0641\u0636 \u0627\u0644\u0625\u064A\u0635\u0627\u0644 \u2014 \u0623\u0639\u062F \u0627\u0644\u0631\u0641\u0639";
var PAYMENT_PENDING_REVIEW = "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0645\u0631\u0627\u062C\u0639\u0629 \u0625\u064A\u0635\u0627\u0644 \u0627\u0644\u062F\u0641\u0639";
var payOnline = /* @__PURE__ */ __name2((o) => String(o?.payment || "") !== PAYMENT_COD, "payOnline");
var payVerified = /* @__PURE__ */ __name2((o) => !payOnline(o) ? false : Boolean(o?.paymentVerifiedAt || PAYMENT_APPROVED_SET.has(o?.paymentStatus)), "payVerified");
var payCanApprove = /* @__PURE__ */ __name2((o) => !payOnline(o) || payVerified(o), "payCanApprove");
var payServerApproved = /* @__PURE__ */ __name2((order, payload) => !payOnline(payload) || PAYMENT_APPROVED_SET.has(String(order?.payment_status || "")), "payServerApproved");
var moneyNumber = /* @__PURE__ */ __name2((x) => Number.isFinite(Number(x)) ? Math.max(0, Number(x)) : 0, "moneyNumber");
var int0 = /* @__PURE__ */ __name2((x) => Math.max(0, Math.floor(moneyNumber(x))), "int0");
function normalizeTiers(raw, legacyDaily = 0) {
  const input = Array.isArray(raw) && raw.length ? raw : [{ days: 0, amount: moneyNumber(legacyDaily) }];
  const tiers = input.slice(0, 20).map((row) => ({ days: int0(row.days), amount: moneyNumber(row.amount) })).filter((row) => row.days === 0 || row.days > 0);
  return tiers.length ? tiers : [{ days: 0, amount: moneyNumber(legacyDaily) }];
}
__name(normalizeTiers, "normalizeTiers");
__name2(normalizeTiers, "normalizeTiers");
function lateFine(days, config = {}, quantity = 1) {
  let remaining = int0(days), fee = 0;
  if (!remaining) return 0;
  const tiers = normalizeTiers(config.lateFineTiers, config.dailyFine), byDay = (config.lateFineMode || "perDay") !== "perBlock";
  for (const tier of tiers) {
    if (!remaining) break;
    const chunk = tier.days === 0 ? remaining : Math.min(remaining, tier.days);
    fee += byDay ? chunk * tier.amount : tier.amount;
    remaining -= chunk;
  }
  if (remaining) {
    const last = tiers[tiers.length - 1];
    fee += byDay ? remaining * last.amount : Math.ceil(remaining / Math.max(1, last.days)) * last.amount;
  }
  return Math.round(fee * Math.max(1, int0(quantity)) * 100) / 100;
}
__name(lateFine, "lateFine");
__name2(lateFine, "lateFine");
function rentalSettlement(order, config = {}, at = Date.now()) {
  const loan = (Array.isArray(order.items) ? order.items : []).filter((item) => item.type === "\u0627\u0633\u062A\u0639\u0627\u0631\u0629");
  let fine = 0, deposit = 0, lateDays = 0;
  for (const item of loan) {
    const q = Math.max(1, int0(item.quantity)), days = Math.max(1, int0(item.borrowPeriodDays || config.defaultDays || 14));
    const start = order.deliveredAt, ms = Date.parse(item.dueAt || (start ? new Date(Date.parse(start) + days * 864e5).toISOString() : ""));
    const late = Number.isFinite(ms) ? Math.max(0, Math.ceil((at - ms) / 864e5)) : 0;
    deposit += moneyNumber(item.price) * q;
    fine += lateFine(late, config, q);
    lateDays = Math.max(lateDays, late);
  }
  deposit = Math.max(0, Math.round((deposit - moneyNumber(order.libraryCardDepositDiscount)) * 100) / 100);
  fine = Math.round(fine * 100) / 100;
  return { deposit, fine, lateDays, refund: Math.max(0, Math.round((deposit - fine) * 100) / 100), debt: Math.max(0, Math.round((fine - deposit) * 100) / 100), note: "\u0631\u0633\u0648\u0645 \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u0631\u0629 \u062A\u064F\u062D\u0635\u0651\u0644 \u0639\u0646\u062F \u0627\u0644\u0637\u0644\u0628 \u0648\u0644\u0627 \u062A\u062E\u0635\u0645 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649 \u0645\u0646 \u0627\u0644\u062A\u0623\u0645\u064A\u0646" };
}
__name(rentalSettlement, "rentalSettlement");
__name2(rentalSettlement, "rentalSettlement");
function shippingFor({ subtotal = 0, physicalQuantity = 0, delivery = "", settings = {} } = {}) {
  const n = int0(physicalQuantity), freeAt = moneyNumber(settings.freeThreshold ?? 500);
  const base = n === 0 || delivery === "\u0627\u0633\u062A\u0644\u0627\u0645 \u0645\u0646 \u0627\u0644\u0645\u0643\u062A\u0628\u0629" || freeAt > 0 && subtotal >= freeAt ? 0 : Math.min(moneyNumber(settings.maxFee ?? 60), n * moneyNumber(settings.basePerItem ?? 15));
  const eligible = delivery === "\u0623\u0642\u0631\u0628 \u0645\u062D\u0637\u0629 \u0645\u062A\u0631\u0648" && base >= moneyNumber(settings.metroMinFee ?? 45);
  const metroDiscount = eligible ? Math.min(base, moneyNumber(settings.metroDiscount ?? 10)) : 0;
  return { baseShipping: base, metroDiscount, shipping: Math.max(0, base - metroDiscount) };
}
__name(shippingFor, "shippingFor");
__name2(shippingFor, "shippingFor");
function earnedPointsFor({ items = [], totals = {}, settings = {}, giftBalanceBefore = 0, bonusPoints = 0 } = {}) {
  const rate = moneyNumber(settings.pointsEarnRate ?? 1), rentRate = moneyNumber(settings.rentalPointsEarnRate ?? 0.5);
  const eligible = items.reduce((sum, item) => {
    const q = Math.max(0, int0(item.quantity || 1)), type = String(item.type || "").toLowerCase();
    if ((type.includes("gift card") || type.includes("\u0628\u0637\u0627\u0642\u0629 \u0647\u062F\u064A\u0629")) && !item.giftCardDetails && !item.customRequest) return sum;
    const base = type === "\u0627\u0633\u062A\u0639\u0627\u0631\u0629" ? moneyNumber(item.borrowFee) * q : moneyNumber(item.price) * q;
    return sum + (type === "\u0627\u0633\u062A\u0639\u0627\u0631\u0629" ? base * rentRate : base * rate);
  }, 0);
  const subtotal = moneyNumber(totals.subtotal), gift = moneyNumber(totals.giftDiscount), voucher = moneyNumber(totals.voucherDiscount), point = moneyNumber(totals.pointDiscount), gap = moneyNumber(settings.giftCardFullPointsGap ?? 300);
  const fullCardSurplusReward = gift > 0 && subtotal > 0 && gift >= subtotal && moneyNumber(giftBalanceBefore) >= subtotal + gap;
  const paidEligible = Math.max(0, subtotal - gift - voucher - point - moneyNumber(totals.punchDiscount));
  const factor = subtotal > 0 ? Math.min(1, paidEligible / subtotal) : 0;
  return { earnedPoints: Math.max(0, Math.floor((fullCardSurplusReward ? eligible : eligible * factor) + moneyNumber(bonusPoints))), paidEligible, fullCardSurplusReward };
}
__name(earnedPointsFor, "earnedPointsFor");
__name2(earnedPointsFor, "earnedPointsFor");
var money2 = /* @__PURE__ */ __name2((value) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.round((n + Number.EPSILON) * 100) / 100) : 0;
}, "money2");
var integer2 = /* @__PURE__ */ __name2((value) => Math.max(0, Math.floor(Number(value) || 0)), "integer2");
function discountsCalculate({ subtotal = 0, voucherRaw = 0, giftBalance = 0, availablePoints = 0, requestedPoints = 0, minPointsUse = 0, pointValue = 0, codeType = null, pointsEligibleAmount = null } = {}) {
  const base = money2(subtotal);
  const activeKind = codeType === "voucher" || codeType === "gift" ? codeType : money2(voucherRaw) > 0 ? "voucher" : money2(giftBalance) > 0 ? "gift" : null;
  const voucherDiscount = activeKind === "voucher" ? Math.min(base, money2(voucherRaw)) : 0;
  const giftDiscount = activeKind === "gift" ? Math.min(base, money2(giftBalance)) : 0;
  const remaining = money2(base - voucherDiscount - giftDiscount);
  const value = money2(pointValue);
  const desired = integer2(requestedPoints);
  const eligible = desired >= integer2(minPointsUse) ? Math.min(integer2(availablePoints), desired) : 0;
  const pointEligible = pointsEligibleAmount === null ? remaining : Math.min(remaining, Math.max(0, money2(pointsEligibleAmount) - voucherDiscount - giftDiscount));
  const points = value && pointEligible ? Math.min(eligible, pointsEligibleAmount === null ? Math.ceil(pointEligible / value - 1e-9) : Math.floor((pointEligible + 1e-9) / value)) : 0;
  const pointDiscount = Math.min(remaining, money2(points * value));
  const dueBeforeShipping = money2(remaining - pointDiscount);
  return { voucherDiscount, giftDiscount, points, pointDiscount, dueBeforeShipping };
}
__name(discountsCalculate, "discountsCalculate");
__name2(discountsCalculate, "discountsCalculate");
var TYPE_CHOICES = {
  booksPanel: [["\u0648\u0631\u0642\u064A", "\u0643\u062A\u0628 \u0648\u0631\u0642\u064A\u0629"], ["\u0645\u062F\u0631\u0633\u064A", "\u0643\u062A\u0628 \u062F\u0631\u0627\u0633\u064A\u0629"], ["\u0627\u0633\u062A\u0639\u0627\u0631\u0629", "\u0643\u062A\u0628 \u0627\u0633\u062A\u0639\u0627\u0631\u0629"], ["PDF", "PDF"], ["\u0643\u062A\u0627\u0628 \u0635\u0648\u062A\u064A", "\u0643\u062A\u0628 \u0635\u0648\u062A\u064A\u0629"]],
  ordersPanel: [["paper", "\u0645\u0634\u062A\u0631\u064A\u0627\u062A \u0648\u0631\u0642\u064A\u0629"], ["digital", "\u0643\u062A\u0628 \u0631\u0642\u0645\u064A\u0629"], ["rental", "\u0627\u0633\u062A\u0639\u0627\u0631\u0629"], ["trade", "\u0645\u0642\u0627\u064A\u0636\u0629"], ["other", "\u0637\u0644\u0628\u0627\u062A \u0623\u062E\u0631\u0649"]]
};
var PANEL_ACTIONS = ["view", "create", "edit", "delete"];
var defaultRow = /* @__PURE__ */ __name2((panel) => ({ actions: [...PANEL_ACTIONS], dataTypes: (TYPE_CHOICES[panel] || []).map(([type]) => type) }), "defaultRow");
function normalizeMatrix(matrix, panels) {
  const result = {};
  for (const panel of panels) {
    const source = matrix && matrix[panel];
    const defaults2 = defaultRow(panel);
    result[panel] = {
      actions: source ? PANEL_ACTIONS.filter((a) => Array.isArray(source.actions) && source.actions.includes(a)) : defaults2.actions,
      dataTypes: source && Array.isArray(source.dataTypes) ? defaults2.dataTypes.filter((t) => source.dataTypes.includes(t)) : defaults2.dataTypes
    };
    if (!result[panel].actions.includes("view")) result[panel].actions.unshift("view");
  }
  return result;
}
__name(normalizeMatrix, "normalizeMatrix");
__name2(normalizeMatrix, "normalizeMatrix");
function employeeAllows(employee, panel, action = "view", type = "") {
  if (!employee) return false;
  const permitted = employee.accessMode === "full" || (employee.permissions || []).includes(panel);
  if (!permitted) return false;
  if (!employee.permissionMatrix || !employee.permissionMatrix[panel]) return true;
  const row = normalizeMatrix(employee.permissionMatrix, [panel])[panel];
  if (!row.actions.includes(action)) return false;
  return !type || !TYPE_CHOICES[panel] || row.dataTypes.includes(type);
}
__name(employeeAllows, "employeeAllows");
__name2(employeeAllows, "employeeAllows");
var OWNER_ONLY_PANELS = /* @__PURE__ */ new Set(["passwordsPanel", "staffPanel"]);
var DIGITAL_RE = /pdf|e[- ]?book|epub|audio|audiobook|digital|صوتي|رقمي|الكتروني|إلكتروني/i;
function componentOfType(type) {
  const t = String(type || "").toLowerCase();
  if (t === "\u0627\u0633\u062A\u0639\u0627\u0631\u0629" || t.includes("\u0627\u0633\u062A\u0639\u0627\u0631") || t === "borrow" || t === "rental") return "rental";
  if (t.includes("\u0645\u0642\u0627\u064A\u0636") || t === "trade") return "trade";
  if (DIGITAL_RE.test(t)) return "digital";
  if (t.includes("\u0648\u0631\u0642\u064A") || t.includes("printed") || t.includes("\u0645\u062F\u0631\u0633\u064A")) return "paper";
  return "other";
}
__name(componentOfType, "componentOfType");
__name2(componentOfType, "componentOfType");
var ApiError = class extends Error {
  static {
    __name(this, "ApiError");
  }
  static {
    __name2(this, "ApiError");
  }
  constructor(status, error, extra) {
    super(error);
    this.status = status;
    this.error = error;
    this.extra = extra;
  }
};
var payloadOf = /* @__PURE__ */ __name2((order) => {
  try {
    return JSON.parse(order.payload || "{}");
  } catch {
    return {};
  }
}, "payloadOf");
var itemsOf = /* @__PURE__ */ __name2((order) => {
  const p = payloadOf(order);
  return Array.isArray(p.items) ? p.items : [];
}, "itemsOf");
var kindOf = /* @__PURE__ */ __name2((order) => String(payloadOf(order).kind || "purchase"), "kindOf");
var accountIdOf = /* @__PURE__ */ __name2((order) => String(order.customer_id || ""), "accountIdOf");
var usedPointsOf = /* @__PURE__ */ __name2((order) => Math.max(0, Math.floor(Number(payloadOf(order).usedPoints) || 0)), "usedPointsOf");
var actorOf = /* @__PURE__ */ __name2((identity) => identity ? identity.role === "owner" ? "owner" : identity.role + ":" + (identity.id || identity.customerId || "") : "anon", "actorOf");
async function siteData(env) {
  const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
  try {
    return row ? JSON.parse(row.value) : {};
  } catch {
    return {};
  }
}
__name(siteData, "siteData");
__name2(siteData, "siteData");
var commerceOf = /* @__PURE__ */ __name2((site) => ({
  pointsEarnRate: 1,
  rentalPointsEarnRate: 0.5,
  pointValue: 0.05,
  minPointsUse: 10,
  giftCardFullPointsGap: 300,
  discounts: [],
  vouchers: [],
  giftCards: [],
  ...site.commerce || {}
}), "commerceOf");
async function getOrder(env, id) {
  const order = await env.DB.prepare("SELECT * FROM full_orders WHERE id=?").bind(id).first();
  if (!order) throw new ApiError(404, "not_found");
  return order;
}
__name(getOrder, "getOrder");
__name2(getOrder, "getOrder");
async function hmacB64(secret, value) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}
__name(hmacB64, "hmacB64");
__name2(hmacB64, "hmacB64");
async function resolveIdentity(request, env) {
  const cookie = request.headers.get("cookie") || "";
  const pick = /* @__PURE__ */ __name2((name) => {
    const m = cookie.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
    return m ? decodeURIComponent(m[1]) : null;
  }, "pick");
  const check = /* @__PURE__ */ __name2(async (raw) => {
    if (!raw) return null;
    const i = raw.lastIndexOf(".");
    if (i < 0) return null;
    const value = raw.slice(0, i);
    return await hmacB64(env.SESSION_SECRET || "", value) === raw.slice(i + 1) ? value : null;
  }, "check");
  const admin = await check(pick("raf_admin"));
  if (admin && admin.startsWith("admin:")) return { role: "owner" };
  const emp = await check(pick("raf_employee"));
  if (emp && emp.startsWith("employee:")) {
    const id = emp.split(":")[2] || "";
    const employees = await employeeRecords(env);
    const record = employees.find((e) => String(e.id) === id);
    if (record) return { role: "employee", id, employee: record };
    return null;
  }
  const cust = await check(pick("raf_cust"));
  if (cust && cust.startsWith("customer:")) {
    const customerId = cust.split(":")[2] || "";
    const row = await env.DB.prepare("SELECT id FROM full_customers WHERE id=?").bind(customerId).first();
    if (row) return { role: "customer", customerId };
  }
  return null;
}
__name(resolveIdentity, "resolveIdentity");
__name2(resolveIdentity, "resolveIdentity");
async function employeeRecords(env) {
  const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-employee-accounts'").first();
  try {
    const list = JSON.parse(row?.value || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
__name(employeeRecords, "employeeRecords");
__name2(employeeRecords, "employeeRecords");
async function staffIdentity(env, identity, panel, action, components = []) {
  if (!identity || identity.role !== "owner" && identity.role !== "employee") throw new ApiError(401, "auth_required");
  if (identity.role === "owner") return;
  if (OWNER_ONLY_PANELS.has(panel)) throw new ApiError(403, "owner_only");
  const emp = identity.employee || (await employeeRecords(env)).find((e) => String(e.id) === String(identity.id));
  if (!emp) throw new ApiError(403, "forbidden");
  if (!employeeAllows(emp, panel, action)) throw new ApiError(403, "forbidden");
  for (const c of components) {
    if (!employeeAllows(emp, panel, action, c)) throw new ApiError(403, "forbidden_type:" + c);
  }
}
__name(staffIdentity, "staffIdentity");
__name2(staffIdentity, "staffIdentity");
async function resolveItems(env, site, items) {
  const products = Array.isArray(site.products) ? site.products : [];
  const out4 = [];
  for (const it of items) {
    const id = String(it.id || "");
    const qty = Math.max(1, Math.floor(Number(it.quantity) || 1));
    const inv = await env.DB.prepare("SELECT * FROM full_inventory WHERE product_id=?").bind(id).first();
    const prod = products.find((r) => String(r.id) === id) || (site.archivedProducts || []).find((r) => String(r.id) === id);
    if (!inv && !prod) {
      out4.push({ id, qty, unknown: true, component: "other", type: String(it.type || "") });
      continue;
    }
    const type = inv && inv.type || prod && (prod.type || prod.category) || String(it.type || "");
    const product = prod || (inv ? { id, type: inv.type, price: inv.price, sku: inv.sku } : null);
    out4.push({
      id,
      qty,
      type,
      product,
      price: product ? productPrice(product, site) : 0,
      borrowFee: product ? moneyNumber(product.borrowFee) : 0,
      giftCardDetails: prod && prod.giftCardDetails ? prod.giftCardDetails : void 0,
      tracked: !!inv && product?.stockUnlimited !== true,
      component: componentOfType(type)
    });
  }
  return out4;
}
__name(resolveItems, "resolveItems");
__name2(resolveItems, "resolveItems");
function productDiscountValue(product, site) {
  const base = Math.max(0, Number(product?.price) || 0);
  if (!base || product?.type === "\u0627\u0633\u062A\u0639\u0627\u0631\u0629") return 0;
  const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), weekly = site.settings && site.settings.weeklyDeal || {};
  let saving = (weekly.bookIds || []).includes(product.id) ? base * (Math.max(0, Number(weekly.percent) || 0) / 100) : 0;
  const sku = String(product.sku || "").toUpperCase();
  for (const deal of site.commerce && site.commerce.discounts || []) {
    if (deal.active === false || deal.start && today < deal.start || deal.end && today > deal.end) continue;
    const matches = deal.scope === "all" || deal.scope === "category" && deal.target === product.category || deal.scope === "book" && deal.target === product.id || deal.scope === "skus" && (deal.skus || []).some((code) => String(code).toUpperCase() === sku);
    if (!matches) continue;
    const discount = deal.valueType === "amount" ? Math.max(0, Number(deal.amount) || 0) : base * Math.max(0, Number(deal.percent) || 0) / 100;
    saving = Math.max(saving, discount);
  }
  return Math.min(base, saving);
}
__name(productDiscountValue, "productDiscountValue");
__name2(productDiscountValue, "productDiscountValue");
function productPrice(product, site) {
  if (product && product.type === "\u0627\u0633\u062A\u0639\u0627\u0631\u0629") return Math.max(0, Number(product.depositPrice || product.price || ((site.settings || {}).rental || {}).defaultDeposit || 0));
  return Math.max(0, Math.round(Number(product?.price || 0) - productDiscountValue(product, site)));
}
__name(productPrice, "productPrice");
__name2(productPrice, "productPrice");
function cartCharge(product, site) {
  return productPrice(product, site) + (product && product.type === "\u0627\u0633\u062A\u0639\u0627\u0631\u0629" ? moneyNumber(product.borrowFee) : 0);
}
__name(cartCharge, "cartCharge");
__name2(cartCharge, "cartCharge");
function isCustomProduct(product) {
  const kind = String(product?.type || "") + " " + String(product?.category || "");
  return Boolean(product?.giftCardDetails?.customRequest || product?.customRequest || product?.isCustomized || product?.customDesign || product?.customization || product?.orderKind === "custom" || /custom|مخصص|مخصصة/i.test(kind) || product?.cartOnly && product?.giftCardDetails);
}
__name(isCustomProduct, "isCustomProduct");
__name2(isCustomProduct, "isCustomProduct");
function pointsEligiblePrice(rows, lookup, priceFn) {
  return rows.reduce((sum, row) => {
    const product = lookup(row.id);
    return sum + (isCustomProduct(product) ? 0 : Math.max(0, Number(priceFn(product)) || 0) * Math.max(0, Number(row.quantity) || 0));
  }, 0);
}
__name(pointsEligiblePrice, "pointsEligiblePrice");
__name2(pointsEligiblePrice, "pointsEligiblePrice");
(function(root, factory) {
  const api = factory();
  if (root) root.RAF_OFFER_70 = api;
})(typeof window !== "undefined" ? window : globalThis, function() {
  "use strict";
  const toNumber = /* @__PURE__ */ __name2((v) => Math.max(0, Number(v) || 0), "toNumber");
  function preview({ cart = [], products = [], scope, now = (/* @__PURE__ */ new Date()).toISOString(), usedByCustomer = 0, usedTotal = 0, offer = {} }) {
    if (offer.startAt && now < new Date(offer.startAt).toISOString()) return { ok: false, status: "not-started", reason: "\u0627\u0644\u0639\u0631\u0636 \u0644\u0645 \u064A\u0628\u062F\u0623" };
    if (!offer.unlimitedDuration && offer.endAt && now > new Date(offer.endAt).toISOString()) return { ok: false, status: "expired", reason: "\u0627\u0644\u0639\u0631\u0636 \u0627\u0646\u062A\u0647\u0649" };
    const max = offer.unlimitedPerCustomer === true ? 0 : Math.max(1, Math.floor(Number(offer.maxUsesPerCustomer) || 1));
    if (max > 0 && usedByCustomer >= max) return { ok: false, status: "limit-reached", reason: "\u0648\u0635\u0644 \u0627\u0644\u0639\u0645\u064A\u0644 \u0644\u062D\u062F \u0627\u0644\u0627\u0633\u062A\u0641\u0627\u062F\u0629" };
    const totalLimit = offer.unlimitedTotal === true ? 0 : Math.max(1, Math.floor(Number(offer.maxTotalUses) || Number.MAX_SAFE_INTEGER));
    if (totalLimit > 0 && usedTotal >= totalLimit) return { ok: false, status: "total-limit-reached", reason: "\u0648\u0635\u0644 \u0627\u0644\u0639\u0631\u0636 \u0644\u0644\u062D\u062F \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A \u0644\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645\u0627\u062A" };
    const match = typeof scope?.matches === "function" ? scope.matches : () => false;
    const productsById = new Map(products.map((p) => [String(p.id), p]));
    const eligible = [];
    for (const item of cart) {
      const p = productsById.get(String(item.id));
      if (!p || !match(p)) continue;
      const count = Math.floor(toNumber(item.quantity));
      if (count > 1e4) return { ok: false, status: "too-many", reason: "\u0627\u0644\u0639\u062F\u062F \u0643\u0628\u064A\u0631 \u0644\u0644\u0645\u0631\u0627\u062C\u0639\u0629" };
      for (let i = 0; i < count; i++) eligible.push({ id: p.id, title: p.title, price: toNumber(p.priceAfterOffer ?? p.salePrice ?? p.price), unitIndex: i, unitKey: String(p.id) + ":" + i });
    }
    if (eligible.length < 3) return { ok: false, status: "not-enough", eligibleCount: eligible.length, reason: "\u064A\u0644\u0632\u0645 3 \u0642\u0637\u0639 \u0645\u0624\u0647\u0644\u0629" };
    const policy = String(offer.extraUnitsPolicy || "manual-review");
    if (eligible.length > 3 && !["single-highest-three", "repeat-three"].includes(policy)) return { ok: false, status: "needs-selection", eligibleCount: eligible.length, reason: "\u062D\u062F\u062F \u0645\u0646 \u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u0637\u0631\u064A\u0642\u0629 \u0627\u0646\u062A\u0642\u0627\u0621 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A \u0639\u0646\u062F \u0648\u062C\u0648\u062F \u0623\u0643\u062B\u0631 \u0645\u0646 3 \u0642\u0637\u0639 \u0645\u0624\u0647\u0644\u0629" };
    eligible.sort((a, b) => b.price - a.price);
    const groupCount = policy === "repeat-three" ? Math.min(Math.floor(eligible.length / 3), Math.max(1, Math.floor(Number(offer.maxGroupsPerOrder) || 1))) : 1;
    const groups = [];
    for (let g = 0; g < groupCount; g++) {
      const members2 = eligible.slice(g * 3, g * 3 + 3);
      if (members2.length !== 3) break;
      groups.push({ paid: [members2[0], members2[1]], free: members2[2], items: members2, discount: members2[2].price });
    }
    const originalTotal = Math.round(eligible.reduce((sum, item) => sum + item.price, 0) * 100) / 100;
    const discount = Math.round(groups.reduce((sum, g) => sum + g.discount, 0) * 100) / 100;
    return { ok: true, status: "preview-only", eligibleCount: eligible.length, groups, paid: groups[0].paid, free: groups[0].free, discount, paidTotal: Math.max(0, Math.round((originalTotal - discount) * 100) / 100), originalTotal, discountedUnits: groups.map((g) => g.free), units: eligible, applied: false };
  }
  __name(preview, "preview");
  __name2(preview, "preview");
  return { preview };
});
(function(root, factory) {
  const api = factory();
  if (root) root.RAF_MULTI_BUY = api;
})(typeof window !== "undefined" ? window : globalThis, function() {
  "use strict";
  const n = /* @__PURE__ */ __name2((v) => Number.isFinite(Number(v)) ? Number(v) : 0, "n");
  const integer = /* @__PURE__ */ __name2((v, fallback) => Number.isSafeInteger(Number(v)) && Number(v) > 0 ? Number(v) : fallback, "integer");
  const money3 = /* @__PURE__ */ __name2((value) => Math.round((Math.max(0, n(value)) + Number.EPSILON) * 100) / 100, "money");
  function eligibility(offer, usedByCustomer = 0, totalUses = 0, now = /* @__PURE__ */ new Date()) {
    if (offer.active === false) return { ok: false, status: "inactive", reason: "\u0627\u0644\u0639\u0631\u0636 \u063A\u064A\u0631 \u0645\u0641\u0639\u0644 (\u0645\u0633\u0648\u062F\u0629)" };
    const current = now instanceof Date ? now : new Date(now);
    if (!Number.isFinite(current.getTime())) return { ok: false, status: "invalid-now", reason: "\u062A\u0627\u0631\u064A\u062E \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" };
    const start = offer.startAt ? new Date(offer.startAt) : null;
    const end = !offer.unlimitedDuration && offer.endAt ? new Date(offer.endAt) : null;
    if (start && !Number.isFinite(start.getTime())) return { ok: false, status: "invalid-start", reason: "\u062A\u0627\u0631\u064A\u062E \u0628\u062F\u0621 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" };
    if (end && !Number.isFinite(end.getTime())) return { ok: false, status: "invalid-end", reason: "\u062A\u0627\u0631\u064A\u062E \u0646\u0647\u0627\u064A\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" };
    if (start && current < start) return { ok: false, status: "not-started", reason: "\u0627\u0644\u0639\u0631\u0636 \u0644\u0645 \u064A\u0628\u062F\u0623 \u0628\u0639\u062F" };
    if (end && current > end) return { ok: false, status: "expired", reason: "\u0627\u0646\u062A\u0647\u062A \u0645\u062F\u0629 \u0627\u0644\u0639\u0631\u0636" };
    if (!offer.unlimitedPerCustomer && n(usedByCustomer) >= integer(offer.maxUsesPerCustomer, 1)) return { ok: false, status: "customer-limit", reason: "\u0627\u0644\u0639\u0645\u064A\u0644 \u0648\u0635\u0644 \u0644\u062D\u062F \u0627\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645" };
    if (!offer.unlimitedTotal && n(totalUses) >= integer(offer.maxTotalUses, 1)) return { ok: false, status: "total-limit", reason: "\u0627\u0644\u062D\u062F \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A \u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0627\u0644\u0639\u0631\u0636 \u0627\u0646\u062A\u0647\u0649" };
    return { ok: true };
  }
  __name(eligibility, "eligibility");
  __name2(eligibility, "eligibility");
  function preview({ cart = [], products = [], scope, offer = {}, usedByCustomer = 0, totalUses = 0, now = /* @__PURE__ */ new Date(), ignoreActivation = true } = {}) {
    const gate = eligibility({ ...offer, active: ignoreActivation ? true : offer.active }, usedByCustomer, totalUses, now);
    if (!gate.ok) return { ...gate, applied: false };
    const match = typeof scope?.matches === "function" ? scope.matches : () => false;
    const byId = new Map((products || []).map((p) => [String(p.id), p]));
    const units = [];
    for (const row of cart) {
      const product = byId.get(String(row.id));
      if (!product || !match(product)) continue;
      const count = Math.floor(n(row.quantity));
      if (count < 0 || count > 1e4 || units.length + count > 1e4) return { ok: false, status: "invalid-quantity", reason: "\u0627\u0644\u0639\u062F\u062F \u063A\u064A\u0631 \u0635\u0627\u0644\u062D", applied: false };
      for (let i = 0; i < count; i++) units.push({ id: product.id, productId: product.id, unitIndex: i, unitKey: String(product.id) + ":" + i, title: product.title || "", sku: product.sku || "", price: money3(product.priceAfterOffer ?? product.salePrice ?? product.price) });
    }
    const priority = offer.selectionPriority === "cheapest-first" ? "cheapest-first" : "expensive-first";
    units.sort((a, b) => priority === "cheapest-first" ? a.price - b.price : b.price - a.price);
    let x, y, percentage = null, discountValue = null;
    if (offer.kind === "buyxgety") {
      x = integer(offer.buyQuantity, 0);
      y = integer(offer.freeQuantity, 0);
      if (!x || !y || x + y > 1e4) return { ok: false, status: "invalid-terms", reason: "\u0639\u062F\u062F \u0627\u0644\u0628\u0627\u0642\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D", applied: false };
    } else if (offer.kind === "secondPercent" || offer.kind === "secondDiscount") {
      x = 1;
      y = 1;
      if (offer.discountKind === "amount") {
        discountValue = money3(offer.discountValue);
        if (discountValue <= 0) return { ok: false, status: "invalid-terms", reason: "\u0645\u0628\u0644\u063A \u0627\u0644\u062E\u0635\u0645 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D", applied: false };
      } else {
        percentage = n(offer.discountValue ?? 15);
        if (!(percentage > 0 && percentage <= 100)) return { ok: false, status: "invalid-terms", reason: "\u0646\u0633\u0628\u0629 \u0627\u0644\u062E\u0635\u0645 \u062E\u0627\u0631\u062C 1\u2013100", applied: false };
      }
    } else return { ok: false, status: "unknown-kind", reason: "\u0646\u0648\u0639 \u0627\u0644\u0639\u0631\u0636 \u063A\u064A\u0631 \u0645\u062F\u0639\u0648\u0645", applied: false };
    const size = x + y;
    if (units.length < size) return { ok: false, status: "not-enough", reason: "\u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u0645\u0624\u0647\u0644\u0629 \u063A\u064A\u0631 \u0643\u0627\u0641\u064A\u0629", eligibleCount: units.length, needed: size, applied: false };
    const maxGroups = integer(offer.maxGroupsPerOrder, 1);
    const groups = [];
    for (let start = 0; start + size <= units.length && groups.length < maxGroups; start += size) {
      const members2 = units.slice(start, start + size);
      let free = [], groupDiscount = 0, discounted = [];
      if (offer.kind === "buyxgety") {
        const priced = members2.slice().sort((a, b) => a.price - b.price);
        free = priced.slice(0, y);
        groupDiscount = money3(free.reduce((sum, u) => sum + u.price, 0));
      } else {
        const sorted = members2.slice().sort((a, b) => a.price - b.price);
        const target = offer.discountTarget === "higher" ? sorted.at(-1) : sorted[0];
        const amount = discountValue === null ? target.price * percentage / 100 : discountValue;
        groupDiscount = money3(Math.min(target.price, amount));
        discounted = [{ ...target, discount: groupDiscount }];
      }
      groups.push({ items: members2, free, discounted, discount: groupDiscount });
    }
    const discount = money3(groups.reduce((sum, g) => sum + g.discount, 0));
    const eligibleTotal = money3(units.reduce((sum, u) => sum + u.price, 0));
    const discountedUnits = groups.flatMap((g) => g.free.length ? g.free : g.discounted.map((d) => ({ ...d, unitKey: d.unitKey || String(d.id) + ":" + d.unitIndex })));
    return { ok: true, status: "preview-only", eligibleCount: units.length, groups, discount, eligibleTotal, paidTotal: money3(eligibleTotal - discount), remainingCount: units.length - groups.length * size, units, discountedUnits, applied: false };
  }
  __name(preview, "preview");
  __name2(preview, "preview");
  return { preview, eligibility };
});
(function(root, factory) {
  const api = factory();
  if (root) root.RAF_PROMOTION_SCOPE = api;
})(typeof window !== "undefined" ? window : globalThis, function() {
  "use strict";
  const text = /* @__PURE__ */ __name2((value) => String(value ?? "").trim(), "text");
  const lower = /* @__PURE__ */ __name2((value) => text(value).toLocaleLowerCase(), "lower");
  const departments = [
    ["books", "\u0643\u062A\u0628 \u0648\u0631\u0642\u064A\u0629", "Printed books"],
    ["pdfBooks", "\u0643\u062A\u0628 PDF", "PDF books"],
    ["audioBooks", "\u0643\u062A\u0628 \u0635\u0648\u062A\u064A\u0629", "Audiobooks"],
    ["borrowBooks", "\u0627\u0644\u0627\u0633\u062A\u0639\u0627\u0631\u0629", "Borrowing"],
    ["tradeBooks", "\u0627\u0644\u0645\u0642\u0627\u064A\u0636\u0629", "Book exchange"],
    ["usedBooks", "\u0627\u0644\u0645\u0633\u062A\u0639\u0645\u0644", "Used books"],
    ["studyBooks", "\u0643\u062A\u0628 \u062F\u0631\u0627\u0633\u064A\u0629", "Study books"],
    ["stickers", "\u0627\u0633\u062A\u064A\u0643\u0631\u0632", "Stickers"],
    ["bookmarks", "\u0628\u0648\u0643\u0645\u0627\u0631\u0643", "Bookmarks"],
    ["coffee", "\u0627\u0644\u0642\u0647\u0648\u0629", "Coffee"],
    ["giftCards", "\u0628\u0637\u0627\u0642\u0627\u062A \u0647\u062F\u0627\u064A\u0627", "Gift cards"],
    ["other", "\u0645\u0646\u062A\u062C\u0627\u062A \u0623\u062E\u0631\u0649", "Other products"]
  ].map(([id, ar, en]) => ({ id, ar, en }));
  const includes = /* @__PURE__ */ __name2((v, terms) => terms.some((term) => v.includes(term)), "includes");
  function departmentOf(product) {
    const type = lower(product.type), category = lower(product.category);
    if (includes(type, ["pdf", "\u0631\u0642\u0645\u064A", "ebook", "e-book"])) return "pdfBooks";
    if (includes(type, ["\u0635\u0648\u062A\u064A", "audio", "audiobook"])) return "audioBooks";
    if (includes(type, ["\u0627\u0633\u062A\u0639\u0627\u0631\u0629", "borrow", "rental"])) return "borrowBooks";
    if (includes(type, ["\u0645\u0642\u0627\u064A\u0636\u0629", "\u062A\u0628\u0627\u062F\u0644", "trade", "swap", "exchange"])) return "tradeBooks";
    if (includes(type, ["\u0645\u0633\u062A\u0639\u0645\u0644", "used", "second hand", "second-hand"])) return "usedBooks";
    if (includes(type, ["\u062F\u0631\u0627\u0633\u0629", "\u0645\u062F\u0631\u0633\u064A", "\u062F\u0631\u0627\u0633\u064A", "study"])) return "studyBooks";
    if (includes(type, ["sticker", "\u0627\u0633\u062A\u064A\u0643\u0631"]) || includes(category, ["sticker", "\u0627\u0633\u062A\u064A\u0643\u0631"])) return "stickers";
    if (includes(type, ["bookmark", "book mark", "\u0641\u0627\u0635\u0644 \u0643\u062A\u0627\u0628", "\u0641\u0648\u0627\u0635\u0644"]) || includes(category, ["bookmark", "book mark", "\u0641\u0648\u0627\u0635\u0644"])) return "bookmarks";
    if (includes(type, ["coffee", "\u0642\u0647\u0648\u0629"]) || includes(category, ["coffee", "\u0642\u0647\u0648\u0629"])) return "coffee";
    if (includes(type, ["gift card", "giftcard", "\u0628\u0637\u0627\u0642\u0629 \u0647\u062F\u064A\u0629"]) || includes(category, ["gift card", "\u0628\u0637\u0627\u0642\u0629 \u0647\u062F\u064A\u0629"])) return "giftCards";
    if (includes(type, ["\u0648\u0631\u0642\u064A", "print", "book", "\u0643\u062A\u0627\u0628"])) return "books";
    if (!type && product.workId) return "books";
    return "other";
  }
  __name(departmentOf, "departmentOf");
  __name2(departmentOf, "departmentOf");
  function mainSection(product) {
    if (text(product.mainSection)) return text(product.mainSection);
    if (text(product.mainSectionId)) return text(product.mainSectionId);
    return ["books", "pdfBooks", "audioBooks", "borrowBooks", "tradeBooks", "usedBooks", "studyBooks"].includes(departmentOf(product)) ? "\u0627\u0644\u0643\u062A\u0628" : text(product.type) || "\u063A\u064A\u0631 \u0645\u0635\u0646\u0641";
  }
  __name(mainSection, "mainSection");
  __name2(mainSection, "mainSection");
  function categoryPath(product) {
    const path = product.categoryPath || product.categoryHierarchy || product.categoriesPath;
    return Array.isArray(path) ? path.map(text).filter(Boolean) : [];
  }
  __name(categoryPath, "categoryPath");
  __name2(categoryPath, "categoryPath");
  function section1(product) {
    return text(categoryPath(product)[0] || product.section1 || product.category || "");
  }
  __name(section1, "section1");
  __name2(section1, "section1");
  function section2(product) {
    return text(categoryPath(product)[1] || product.section2 || product.subcategory || product.subCategory || "");
  }
  __name(section2, "section2");
  __name2(section2, "section2");
  function section3(product) {
    return text(categoryPath(product)[2] || product.section3 || product.subcategory2 || product.subCategory2 || "");
  }
  __name(section3, "section3");
  __name2(section3, "section3");
  function tags(product) {
    return Array.isArray(product.tags) ? product.tags.map(text).filter(Boolean) : text(product.tags || product.keywords).split(/[,،;]/).map(text).filter(Boolean);
  }
  __name(tags, "tags");
  __name2(tags, "tags");
  function values(product, field) {
    switch (field) {
      case "department":
        return [departmentOf(product)];
      case "type":
        return [text(product.type)];
      case "main":
        return [mainSection(product)];
      case "sub1":
        return [section1(product)];
      case "sub2":
        return [section2(product)];
      case "sub3":
        return [section3(product)];
      case "author":
        return [text(product.author)];
      case "series":
        return [text(product.series)];
      case "title":
        return [text(product.title)];
      case "tag":
        return tags(product);
      case "sku":
        return [text(product.sku).toUpperCase()];
      case "product":
        return [text(product.id)];
    }
    return [];
  }
  __name(values, "values");
  __name2(values, "values");
  function tokens(value) {
    const list = Array.isArray(value) ? value : String(value || "").split(/[\n\r,،;]+/);
    return [...new Set(list.map(text).filter(Boolean))];
  }
  __name(tokens, "tokens");
  __name2(tokens, "tokens");
  function matchOne(product, field, expected) {
    const desired = tokens(expected).map((v) => field === "sku" ? v.toUpperCase() : lower(v));
    if (!desired.length) return true;
    return values(product, field).some((v) => desired.includes(field === "sku" ? v.toUpperCase() : lower(v)));
  }
  __name(matchOne, "matchOne");
  __name2(matchOne, "matchOne");
  function number(product, field) {
    if (field === "price") {
      const p = product.priceAfterOffer ?? product.salePrice ?? product.discountedPrice ?? product.price;
      return Number(p);
    }
    return Number(product.salesCount ?? product.totalSales ?? product.soldQuantity ?? product.weeklySales ?? 0);
  }
  __name(number, "number");
  __name2(number, "number");
  function validBoundary(raw) {
    return raw !== "" && raw !== null && raw !== void 0 && Number.isFinite(Number(raw));
  }
  __name(validBoundary, "validBoundary");
  __name2(validBoundary, "validBoundary");
  function dateOf(product) {
    const d = String(product.createdAt || product.addedAt || product.publishedAt || "").slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : "";
  }
  __name(dateOf, "dateOf");
  __name2(dateOf, "dateOf");
  function groupMatches(product, group) {
    const filter = group || {};
    for (const field of ["department", "type", "main", "sub1", "sub2", "sub3", "author", "series", "title", "tag"]) {
      if (tokens(filter[field]).length && !matchOne(product, field, filter[field])) return false;
    }
    if (tokens(filter.includeSkus).length && !matchOne(product, "sku", filter.includeSkus)) return false;
    if (tokens(filter.excludeSkus).length && matchOne(product, "sku", filter.excludeSkus)) return false;
    if (validBoundary(filter.priceMin) && !(number(product, "price") >= Number(filter.priceMin))) return false;
    if (validBoundary(filter.priceMax) && !(number(product, "price") <= Number(filter.priceMax))) return false;
    if (validBoundary(filter.soldMin) && !(number(product, "sales") >= Number(filter.soldMin))) return false;
    if (validBoundary(filter.soldMax) && !(number(product, "sales") <= Number(filter.soldMax))) return false;
    if (text(filter.dateFrom) && (!dateOf(product) || dateOf(product) < filter.dateFrom)) return false;
    if (text(filter.dateTo) && (!dateOf(product) || dateOf(product) > filter.dateTo)) return false;
    return true;
  }
  __name(groupMatches, "groupMatches");
  __name2(groupMatches, "groupMatches");
  function matches(product, scope) {
    return (Array.isArray(scope?.groups) ? scope.groups : []).some((group) => groupMatches(product, group));
  }
  __name(matches, "matches");
  __name2(matches, "matches");
  function options(products, field, filter = {}) {
    if (field === "department") return [...departments.map((dep) => dep.id), ...new Set((products || []).map((p) => departmentOf(p)).filter((id) => !departments.some((dep) => dep.id === id)))];
    const fields = ["department", "type", "main", "sub1", "sub2", "sub3", "author", "series", "title", "tag"];
    const rows = (products || []).filter((p) => fields.every((key) => !filter[key] || values(p, key).some((v) => lower(v) === lower(filter[key]))));
    return [...new Set(rows.flatMap((p) => values(p, field)).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));
  }
  __name(options, "options");
  __name2(options, "options");
  return { matches, groupMatches, options, departments, departmentOf, mainSection, section1, section2, section3, tokens, values };
});
(function(root, factory) {
  const api = factory();
  if (root) root.RAF_OFFER_CONFLICTS = api;
})(typeof window !== "undefined" ? window : globalThis, function() {
  "use strict";
  const ref = /* @__PURE__ */ __name2((u) => String(u?.unitKey ?? `${u?.productId || u?.id || u?.sku || ""}:${u?.unitIndex ?? 0}`), "ref");
  function detect(plans = [], stock = []) {
    const seen = /* @__PURE__ */ new Map(), conflicts = [];
    for (const plan of plans) {
      for (const unit of plan.discountedUnits || []) {
        const key = ref(unit);
        if (seen.has(key)) conflicts.push({ unit: key, offers: [seen.get(key), plan.offerId] });
        else seen.set(key, plan.offerId);
      }
    }
    const required = /* @__PURE__ */ new Map();
    for (const plan of plans) {
      for (const unit of plan.units || []) {
        const id = String(unit.productId || unit.id || unit.sku || "");
        if (!id) continue;
        required.set(id, Math.max(required.get(id) || 0, Number(unit.unitIndex ?? 0) + 1));
      }
    }
    const missing = [];
    for (const [id, qty] of required) {
      const row = stock.find((p) => String(p.id || p.sku) === id);
      if (row && row.stockUnlimited !== true && Number.isFinite(Number(row.stockQuantity)) && qty > Number(row.stockQuantity)) missing.push({ id, requested: qty, available: Number(row.stockQuantity) });
    }
    return { ok: !conflicts.length && !missing.length, conflicts, stockShortage: missing };
  }
  __name(detect, "detect");
  __name2(detect, "detect");
  function safeSelect(plans = [], stock = [], policy = "reject-overlap") {
    if (policy === "reject-overlap") {
      const check = detect(plans, stock);
      return { ...check, selected: check.ok ? plans : [], applied: false };
    }
    if (policy !== "best-discount") return { ok: false, reason: "\u0633\u064A\u0627\u0633\u0629 \u062A\u062F\u0627\u062E\u0644 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641\u0629", selected: [], applied: false };
    const sorted = plans.slice().sort((a, b) => (Number(b.discount) || 0) - (Number(a.discount) || 0));
    const selected = [];
    for (const plan of sorted) {
      if (detect([...selected, plan], stock).ok) selected.push(plan);
    }
    return { ...detect(selected, stock), selected, applied: false };
  }
  __name(safeSelect, "safeSelect");
  __name2(safeSelect, "safeSelect");
  return { detect, safeSelect };
});
(function(root, factory) {
  const api = factory();
  if (root) root.RAF_OFFER_USAGE = api;
})(typeof window !== "undefined" ? window : globalThis, function() {
  "use strict";
  const val = /* @__PURE__ */ __name2((v) => String(v ?? "").trim(), "val");
  function confirmed(order) {
    const status = val(order.status).toLowerCase();
    if (["\u0645\u0644\u063A\u064A", "\u0645\u0644\u063A\u0649", "\u0645\u0644\u063A\u064A\u0629", "\u0645\u0644\u063A\u0627\u0629", "cancelled", "canceled", "rejected", "\u0645\u0631\u0641\u0648\u0636", "refunded", "\u0645\u0633\u062A\u0631\u062C\u0639", "failed"].includes(status)) return false;
    return !!(order.confirmedAt || order.paymentConfirmedAt || order.adminApprovedAt || order.paymentApprovedAt || ["\u062A\u0645 \u0627\u0644\u062A\u0623\u0643\u064A\u062F", "\u062A\u0645 \u0627\u0644\u062F\u0641\u0639", "\u0645\u0643\u062A\u0645\u0644", "confirmed", "completed", "paid"].includes(status));
  }
  __name(confirmed, "confirmed");
  __name2(confirmed, "confirmed");
  function report(orders, offers, { from = "", to = "" } = {}) {
    const names = new Map((offers || []).map((o) => [val(o.id), val(o.name) || val(o.id)]));
    const rows = [];
    for (const order of orders || []) {
      if (!confirmed(order)) continue;
      const iso2 = val(order.confirmedAt || order.paymentConfirmedAt || order.adminApprovedAt || order.paymentApprovedAt || order.createdAt || order.date).slice(0, 10);
      if (from && (!iso2 || iso2 < from) || to && (!iso2 || iso2 > to)) continue;
      const ledger = Array.isArray(order.appliedOffers) ? order.appliedOffers : Array.isArray(order.offerApplications) ? order.offerApplications : [];
      for (const usage of ledger) {
        const id = val(usage.offerId || usage.id), amount = Number(usage.discountAmount || usage.discount) || 0;
        if (!id || !names.has(id) || !Number.isFinite(amount) || amount < 0) continue;
        const entries = Array.isArray(usage.items) ? usage.items : [];
        rows.push({ offerId: id, offerName: names.get(id), orderId: val(order.number || order.id), customerId: val(order.accountId || order.accountUsername || order.phone), date: iso2, discountAmount: amount, quantity: entries.reduce((n, item) => n + Math.max(0, Number(item.quantity) || 0), 0), categories: [...new Set(entries.map((e) => val(e.department || e.category)).filter(Boolean))], products: [...new Set(entries.map((e) => val(e.sku || e.productId)).filter(Boolean))], totalBefore: Number(usage.totalBefore) || 0, totalAfter: Number(usage.totalAfter) || 0 });
      }
    }
    return [...names].map(([id, name]) => {
      const matches = rows.filter((r) => r.offerId === id);
      return { offerId: id, offerName: name, distinctCustomers: new Set(matches.map((r) => r.customerId).filter(Boolean)).size, orderCount: new Set(matches.map((r) => r.orderId).filter(Boolean)).size, units: matches.reduce((v, r) => v + r.quantity, 0), discountAmount: Math.round(matches.reduce((v, r) => v + r.discountAmount, 0) * 100) / 100, products: [...new Set(matches.flatMap((r) => r.products))], categories: [...new Set(matches.flatMap((r) => r.categories))], totalBefore: matches.reduce((v, r) => v + r.totalBefore, 0), totalAfter: matches.reduce((v, r) => v + r.totalAfter, 0) };
    });
  }
  __name(report, "report");
  __name2(report, "report");
  function csv(rows) {
    const headers2 = ["offerName", "distinctCustomers", "orderCount", "units", "discountAmount", "totalBefore", "totalAfter", "categories", "products"];
    const cell = /* @__PURE__ */ __name2((v) => '"' + String(Array.isArray(v) ? v.join("; ") : v ?? "").replace(/"/g, '""') + '"', "cell");
    return [headers2.join(","), ...rows.map((row) => headers2.map((k) => cell(row[k])).join(","))].join("\r\n");
  }
  __name(csv, "csv");
  __name2(csv, "csv");
  return { confirmed, report, csv };
});
(function(root, factory) {
  const api = factory(root && root.RAF_OFFER_USAGE);
  if (root) root.RAF_OFFER_APPROVAL = api;
})(typeof window !== "undefined" ? window : globalThis, function(USAGE) {
  "use strict";
  const key = /* @__PURE__ */ __name2((v) => String(v ?? "").trim(), "key");
  const customer = /* @__PURE__ */ __name2((order) => key(order.accountId || order.accountUsername || order.phone || order.customerId), "customer");
  const limit = /* @__PURE__ */ __name2((n) => Math.max(1, Math.floor(Number(n) || 1)), "limit");
  function check(record, orders = [], offers = []) {
    const applied = Array.isArray(record?.appliedOffers) ? record.appliedOffers : [];
    if (!applied.length) return { ok: true };
    for (const entry of applied) {
      const id = key(entry.offerId), offer = offers.find((o) => key(o.id) === id);
      if (!offer) continue;
      const prior = (orders || []).filter((order) => key(order.number || order.id) !== key(record.number || record.id) && USAGE.confirmed(order) && Array.isArray(order.appliedOffers) && order.appliedOffers.some((row) => key(row.offerId) === id));
      if (!offer.unlimitedTotal && prior.length >= limit(offer.maxTotalUses))
        return { ok: false, reason: "\u0627\u0644\u0639\u0631\u0636 \xAB" + key(offer.name) + "\xBB \u0648\u0635\u0644 \u0644\u0644\u062D\u062F \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A \u0644\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645\u0627\u062A \u0627\u0644\u0645\u0624\u0643\u062F\u0629. \u0644\u0627 \u062A\u0639\u062A\u0645\u062F \u0627\u0644\u0637\u0644\u0628 \u0628\u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u0642\u062F\u064A\u0645\u061B \u0631\u0627\u062C\u0639 \u0627\u0644\u0639\u0645\u064A\u0644." };
      const who = customer(record);
      if (who && !offer.unlimitedPerCustomer) {
        const used = prior.filter((order) => customer(order) === who).length;
        if (used >= limit(offer.maxUsesPerCustomer))
          return { ok: false, reason: "\u0627\u0644\u0639\u0645\u064A\u0644 \u0648\u0635\u0644 \u0644\u062D\u062F \u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0627\u0644\u0639\u0631\u0636 \xAB" + key(offer.name) + "\xBB. \u0631\u0627\u062C\u0639 \u0627\u0644\u0637\u0644\u0628 \u0642\u0628\u0644 \u0627\u0639\u062A\u0645\u0627\u062F\u0647." };
      }
    }
    return { ok: true };
  }
  __name(check, "check");
  __name2(check, "check");
  return Object.freeze({ check });
});
(function(root, factory) {
  const api = factory(
    root && root.RAF_OFFER_70,
    root && root.RAF_MULTI_BUY,
    root && root.RAF_PROMOTION_SCOPE,
    root && root.RAF_OFFER_CONFLICTS,
    root && root.RAF_OFFER_USAGE
  );
  if (root) root.RAF_LIVE_OFFERS = api;
})(typeof window !== "undefined" ? window : globalThis, function(O70, MULTI, SCOPE, CONFLICT, USAGE) {
  "use strict";
  const money3 = /* @__PURE__ */ __name2((x) => Math.max(0, Math.round((Number(x) || 0) * 100) / 100), "money");
  const key = /* @__PURE__ */ __name2((x) => String(x ?? "").trim(), "key");
  const unitKey = /* @__PURE__ */ __name2((u) => key(u.unitKey || `${u.productId || u.id}:${u.unitIndex ?? 0}`), "unitKey");
  const buyer = /* @__PURE__ */ __name2((order) => key(order.accountId || order.accountUsername || order.phone || order.customerId), "buyer");
  function countUsage(offerId, orders = [], customerId = "") {
    let customer = 0, total = 0;
    for (const order of orders) {
      if (!USAGE.confirmed(order)) continue;
      const entries = Array.isArray(order.appliedOffers) ? order.appliedOffers : [];
      if (!entries.some((entry) => key(entry.offerId) === key(offerId))) continue;
      total++;
      if (customerId && buyer(order) === customerId) customer++;
    }
    return { customer, total };
  }
  __name(countUsage, "countUsage");
  __name2(countUsage, "countUsage");
  function preview({ cart = [], products = [], offers = [], scopes = [], orders = [], customerId = "", now = /* @__PURE__ */ new Date() } = {}) {
    const when = now instanceof Date ? now : new Date(now);
    if (!Number.isFinite(when.getTime())) return { ok: false, reason: "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u062D\u0633\u0627\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D", discount: 0, selected: null, applied: [] };
    const stock = products.map((p) => ({ ...p, stockUnlimited: p.stockUnlimited === true || p.stockQuantity === null || p.stockQuantity === void 0 || p.stockQuantity === "", stockQuantity: Number(p.stockQuantity) }));
    const candidates = [];
    for (const offer of offers) {
      if (!offer || !offer.active || offer.paused || offer.financiallyEnabled !== true) continue;
      const scope = scopes.find((s) => key(s.id) === key(offer.scopeId));
      if (!scope || !Array.isArray(scope.groups) || !scope.groups.length) continue;
      const usage = countUsage(offer.id, orders, customerId);
      const match = { matches: /* @__PURE__ */ __name2((p) => SCOPE.matches(p, scope), "matches") };
      let result;
      if (offer.kind === "buy2free1") {
        if (!MULTI.eligibility(offer, usage.customer, usage.total, when).ok) continue;
        result = O70.preview({ cart, products, scope: match, offer, now: when.toISOString(), usedByCustomer: usage.customer, usedTotal: usage.total });
      } else if (["secondPercent", "secondDiscount", "buyxgety"].includes(offer.kind)) {
        result = MULTI.preview({ cart, products, scope: match, offer, usedByCustomer: usage.customer, totalUses: usage.total, now: when, ignoreActivation: false });
      } else continue;
      if (!result?.ok || !Array.isArray(result.groups) || !result.groups.length) continue;
      for (let groupIndex = 0; groupIndex < result.groups.length; groupIndex++) {
        const group = result.groups[groupIndex];
        const units = Array.isArray(group.items) ? group.items : [];
        const discounted = Array.isArray(group.free) && group.free.length ? group.free : group.free && !Array.isArray(group.free) ? [group.free] : Array.isArray(group.discounted) ? group.discounted : [];
        const discount2 = money3(group.discount);
        if (!units.length || discount2 <= 0 || !discounted.length) continue;
        const check = CONFLICT.detect([{ offerId: offer.id, units, discountedUnits: discounted }], stock);
        if (!check.ok) continue;
        candidates.push({
          offerId: key(offer.id),
          name: key(offer.name) || "\u0639\u0631\u0636",
          kind: offer.kind,
          groupIndex,
          discount: discount2,
          units,
          discountedUnits: discounted,
          consumed: units.map(unitKey)
        });
      }
    }
    candidates.sort((a, b) => b.discount - a.discount || a.offerId.localeCompare(b.offerId) || a.groupIndex - b.groupIndex);
    let accepted = [];
    if (candidates.length <= 18) {
      const suffix = Array(candidates.length + 1).fill(0);
      for (let i = candidates.length - 1; i >= 0; i--) suffix[i] = suffix[i + 1] + candidates[i].discount;
      let best = -1;
      const walk = /* @__PURE__ */ __name2((i, current, used, amount) => {
        if (amount + suffix[i] < best - 1e-4) return;
        if (i === candidates.length) {
          if (amount > best + 1e-4) {
            best = amount;
            accepted = current.slice();
          }
          return;
        }
        const candidate = candidates[i];
        if (!candidate.consumed.some((id) => used.has(id))) {
          candidate.consumed.forEach((id) => used.add(id));
          current.push(candidate);
          walk(i + 1, current, used, amount + candidate.discount);
          current.pop();
          candidate.consumed.forEach((id) => used.delete(id));
        }
        walk(i + 1, current, used, amount);
      }, "walk");
      walk(0, [], /* @__PURE__ */ new Set(), 0);
    } else {
      const used = /* @__PURE__ */ new Set();
      for (const candidate of candidates) {
        if (candidate.consumed.some((id) => used.has(id))) continue;
        candidate.consumed.forEach((id) => used.add(id));
        accepted.push(candidate);
      }
    }
    const byOffer = /* @__PURE__ */ new Map();
    for (const group of accepted) {
      let aggregate = byOffer.get(group.offerId);
      if (!aggregate) {
        aggregate = {
          offerId: group.offerId,
          name: group.name,
          kind: group.kind,
          discount: 0,
          items: [],
          totalBefore: 0,
          totalAfter: 0,
          groupCount: 0,
          unitKeys: []
        };
        byOffer.set(group.offerId, aggregate);
      }
      aggregate.discount = money3(aggregate.discount + group.discount);
      aggregate.groupCount++;
      aggregate.unitKeys.push(...group.consumed);
      const before = money3(group.units.reduce((n, u) => n + money3(u.price), 0));
      aggregate.totalBefore = money3(aggregate.totalBefore + before);
      aggregate.totalAfter = money3(aggregate.totalAfter + before - group.discount);
      const productCounts = /* @__PURE__ */ new Map();
      for (const unit of group.units) {
        const id = key(unit.id || unit.productId);
        const prior = productCounts.get(id) || { productId: id, sku: unit.sku || products.find((p) => key(p.id) === id)?.sku || "", category: products.find((p) => key(p.id) === id)?.category || "", quantity: 0 };
        prior.quantity++;
        productCounts.set(id, prior);
      }
      for (const record of productCounts.values()) {
        const existing = aggregate.items.find((item) => item.productId === record.productId);
        if (existing) existing.quantity += record.quantity;
        else aggregate.items.push(record);
      }
    }
    const applied = [...byOffer.values()];
    const discount = money3(applied.reduce((sum, entry) => sum + entry.discount, 0));
    return { ok: true, discount, selected: applied[0] || null, applied, eligibleOffers: new Set(candidates.map((row) => row.offerId)).size };
  }
  __name(preview, "preview");
  __name2(preview, "preview");
  return Object.freeze({ preview, countUsage });
});
function componentsOf(lines) {
  const set = new Set(lines.map((l) => l.component));
  return set.size ? [...set] : ["other"];
}
__name(componentsOf, "componentsOf");
__name2(componentsOf, "componentsOf");
function groupOf(order, lines) {
  if (kindOf(order) === "borrow") return "rental";
  if (lines.some((l) => l.component === "rental")) return "rental";
  return "purchase";
}
__name(groupOf, "groupOf");
__name2(groupOf, "groupOf");
function statusListFor(site, group) {
  const cfg = site.settings && site.settings.statuses && site.settings.statuses[group];
  return Array.isArray(cfg) && cfg.length ? cfg : STATUS[group] || STATUS.purchase;
}
__name(statusListFor, "statusListFor");
__name2(statusListFor, "statusListFor");
var ASSERT = "phase3_assertion_failed";
var assertStmt = /* @__PURE__ */ __name2((env, key, whereSql, ...binds) => env.DB.prepare(`INSERT INTO full_assert (k) SELECT '${key}' WHERE ${whereSql}`).bind(...binds), "assertStmt");
var eventStmt = /* @__PURE__ */ __name2((env, orderId, actor, action, fromS, toS, note, ref) => env.DB.prepare("INSERT INTO full_order_events (order_id,actor,action,from_status,to_status,note,ref) VALUES (?,?,?,?,?,?,?)").bind(orderId, actor, action, fromS, toS, String(note || "").slice(0, 500), ref), "eventStmt");
var stockLogStmt = /* @__PURE__ */ __name2((env, productId, delta, reason, actor, ref) => env.DB.prepare("INSERT INTO full_inventory_log (product_id,delta,stock_after,reason,actor,ref) SELECT ?,?,stock,?,?,? FROM full_inventory WHERE product_id=?").bind(productId, delta, reason, actor, ref, productId), "stockLogStmt");
async function runBatch(env, stmts, checks = {}) {
  try {
    await env.DB.batch(stmts);
  } catch (e) {
    const msg = String(e && e.message || "");
    if (msg.includes(ASSERT)) {
      if (checks.orderId != null && checks.expectStatus) {
        const row = await env.DB.prepare("SELECT status, transition_id FROM full_orders WHERE id=?").bind(checks.orderId).first();
        if (!row || row.status !== checks.expectStatus) throw new ApiError(409, "transition_conflict");
        if (checks.revision && String(row.transition_id || "") !== checks.revision) throw new ApiError(409, "transition_conflict");
      }
      if (checks.stockLines) {
        for (const l of checks.stockLines) {
          const row = await env.DB.prepare("SELECT stock FROM full_inventory WHERE product_id=?").bind(l.id).first();
          if (row && Number(row.stock) < l.qty) throw new ApiError(409, "insufficient_stock");
        }
      }
      if (checks.balance) {
        const row = await env.DB.prepare("SELECT points FROM full_customers WHERE id=?").bind(checks.balance.customerId).first();
        if (!row || Number(row.points) < checks.balance.need) throw new ApiError(409, "points_insufficient");
      }
      if (checks.kv) {
        const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(checks.kv.key).first();
        if (!row || String(row.value) !== checks.kv.expected) throw new ApiError(409, "commerce_changed");
      }
      if (checks.payment) {
        const row = await env.DB.prepare("SELECT payment_status FROM full_orders WHERE id=?").bind(checks.payment.orderId).first();
        if (String(row && row.payment_status || "") !== checks.payment.expect) throw new ApiError(409, "payment_not_verified");
      }
      throw new ApiError(409, "assertion_failed");
    }
    if (msg.includes("UNIQUE")) {
      if (msg.includes("full_order_events")) throw new ApiError(409, "transition_conflict");
      if (msg.includes("full_points_ledger") || msg.includes("full_inventory_log")) throw new ApiError(409, "duplicate_effects");
    }
    throw e;
  }
}
__name(runBatch, "runBatch");
__name2(runBatch, "runBatch");
var PHYSICAL_EXCLUDE = /^(pdf|audio|audiobook|\u0643\u062a\u0627\u0628 \u0635\u0648\u062a\u064a|\u0635\u0648\u062a\u064a|\u0631\u0642\u0645\u064a|gift card|\u0628\u0637\u0627\u0642\u0629 \u0647\u062f\u064a\u0629|library card|\u062a\u0630\u0643\u0631\u0629)$/i;
function serverOrdersHistory(allOrders, excludeId) {
  return (allOrders || []).filter((o) => o.id !== excludeId).map((o) => {
    const p = payloadOf(o);
    return { ...p, id: o.id, number: p.number || o.id, status: o.status };
  });
}
__name(serverOrdersHistory, "serverOrdersHistory");
__name2(serverOrdersHistory, "serverOrdersHistory");
async function checkoutTotalsServer(env, site, order, lines, allOrders) {
  const payload = payloadOf(order);
  const commerce = commerceOf(site);
  const cid = accountIdOf(order);
  const cart = lines.map((l) => ({ id: l.id, quantity: l.qty }));
  const lookup = /* @__PURE__ */ __name2((id) => {
    const l = lines.find((x) => x.id === id);
    return l && l.product || {};
  }, "lookup");
  const subtotal = money2(lines.reduce((s, l) => s + cartCharge(l.product || { id: l.id }, site) * l.qty, 0));
  const voucherCode = String(payload.voucherCode || "").toUpperCase();
  const giftCode = String(payload.giftCardCode || "").toUpperCase();
  let voucher = null, voucherRaw = 0, bonusPoints = 0;
  if (voucherCode) {
    voucher = (commerce.vouchers || []).find((v) => String(v.code || "").toUpperCase() === voucherCode);
    if (!voucher) throw new ApiError(409, "unverifiable_discount", { reason: "voucher not in server commerce data" });
    const codeExpired = /* @__PURE__ */ __name2((exp) => exp && /* @__PURE__ */ new Date(String(exp) + "T23:59:59") < /* @__PURE__ */ new Date(), "codeExpired");
    const customerRef0 = cid || String(payload.phone || "").trim() || "visitor";
    if (voucher.active === false || !(Number(voucher.remaining || 0) > 0) || codeExpired(voucher.expiry) || Array.isArray(voucher.usedBy) && voucher.usedBy.includes(customerRef0)) {
      throw new ApiError(409, "voucher_invalid", { code: voucherCode });
    }
    const eligibleForBundle = (!voucher.accountId || voucher.accountId === cid) && (!Array.isArray(voucher.productIds) || voucher.productIds.some((id) => cart.some((row) => String(row.id) === String(id))));
    if (!eligibleForBundle) throw new ApiError(409, "voucher_scope_mismatch", { code: voucherCode });
    const eligibleSubtotal = Array.isArray(voucher.productIds) ? cart.reduce((sum, row) => voucher.productIds.includes(row.id) ? sum + cartCharge(lookup(row.id), site) * Number(row.quantity || 0) : sum, 0) : subtotal;
    if (voucher.type === "percent") voucherRaw = eligibleSubtotal * Math.min(100, Math.max(0, Number(voucher.value) || 0)) / 100;
    if (voucher.type === "amount") voucherRaw = Math.min(eligibleSubtotal, Number(voucher.value) || 0);
    if (voucher.type === "buy2get3" || voucher.type === "buy2getthirdfree") {
      const prices = cart.flatMap((row) => Array.from({ length: Math.max(0, Math.floor(Number(row.quantity) || 0)) }, () => productPrice(lookup(row.id), site))).sort((a, b) => a - b);
      voucherRaw = prices.slice(0, Math.floor(prices.length / 3)).reduce((sum, value) => sum + value, 0);
    }
    if (voucher.type === "points") bonusPoints = Number(voucher.value) || 0;
  }
  const products = Array.isArray(site.products) ? site.products : [];
  const promoProducts = products.filter((p) => productDiscountValue(p, site) <= 0 && !(Number(p.oldPrice) > Number(p.price))).map((p) => ({ ...p, price: productPrice(p, site), priceAfterOffer: productPrice(p, site) }));
  const customerRef = cid || String(payload.phone || "").trim() || "visitor";
  const autoOffer = globalThis.RAF_LIVE_OFFERS && globalThis.RAF_LIVE_OFFERS.preview({
    cart,
    products: promoProducts,
    offers: commerce.multiBuyOffers || [],
    scopes: commerce.promotionScopes || [],
    orders: serverOrdersHistory(allOrders, order.id),
    customerId: customerRef
  });
  const selectedOffers = autoOffer && Array.isArray(autoOffer.applied) && autoOffer.applied.length && autoOffer.discount > Math.max(0, voucherRaw) ? autoOffer.applied : [];
  const offerDiscount = selectedOffers.length ? Math.min(subtotal, autoOffer.discount) : 0;
  if (selectedOffers.length) voucherRaw = 0;
  const gift = giftCode ? (commerce.giftCards || []).find((g) => String(g.code || "").toUpperCase() === giftCode) : null;
  if (giftCode && !gift) throw new ApiError(409, "unverifiable_discount", { reason: "gift card not in server commerce data" });
  const codeExpiredG = /* @__PURE__ */ __name2((exp) => exp && /* @__PURE__ */ new Date(String(exp) + "T23:59:59") < /* @__PURE__ */ new Date(), "codeExpiredG");
  if (gift && (gift.active === false || !(Number(gift.balance) > 0) || Number(gift.maxUses || 0) > 0 && Number(gift.usageCount || 0) >= Number(gift.maxUses) || codeExpiredG(gift.expiry))) {
    throw new ApiError(409, "gift_invalid", { code: giftCode });
  }
  const giftBalanceBefore = gift ? moneyNumber(gift.balance) : 0;
  const used = cid ? usedPointsOf(order) : 0;
  if (!cid && usedPointsOf(order) > 0) throw new ApiError(409, "points_require_account");
  let balanceRow = null;
  if (cid) balanceRow = await env.DB.prepare("SELECT id,points FROM full_customers WHERE id=?").bind(cid).first();
  if (used > 0 && !balanceRow) throw new ApiError(409, "points_no_customer");
  const availablePoints = balanceRow ? integer2(balanceRow.points) : 0;
  const parts = discountsCalculate({
    subtotal: Math.max(0, subtotal - offerDiscount),
    voucherRaw,
    giftBalance: giftBalanceBefore,
    codeType: giftCode ? "gift" : selectedOffers.length ? "offer" : voucherCode ? "voucher" : null,
    availablePoints,
    requestedPoints: used,
    pointsEligibleAmount: pointsEligiblePrice(cart, lookup, (p) => productPrice(p, site)),
    minPointsUse: commerce.minPointsUse,
    pointValue: commerce.pointValue
  });
  if (String(payload.libraryCardCode || "").trim() || moneyNumber(payload.libraryCardDepositDiscount) > 0 || moneyNumber(payload.depositDiscount) > 0) {
    throw new ApiError(409, "unverifiable_discount", { reason: "library membership deposit discount has no server-side source" });
  }
  if (moneyNumber(payload.punchDiscount) > 0 || payload.punchReward) {
    throw new ApiError(409, "unverifiable_discount", { reason: "punch reward ledger has no server-side source" });
  }
  const depositDiscount = 0, punchDiscount = 0;
  const physical = lines.filter((l) => !PHYSICAL_EXCLUDE.test(String(l.type || "")));
  const physicalQuantity = physical.reduce((s, l) => s + l.qty, 0);
  const physicalSubtotal = physical.reduce((s, l) => s + productPrice(l.product || {}, site) * l.qty, 0);
  const { baseShipping, metroDiscount, shipping } = shippingFor({
    subtotal: physicalSubtotal,
    physicalQuantity,
    delivery: String(payload.delivery || ""),
    settings: site.settings && site.settings.delivery || {}
  });
  const giftWrapFee = physicalQuantity > 0 && payload.giftWrap ? Math.max(0, Math.min(1e4, Number((site.settings || {}).giftWrapPrice) || 0)) : 0;
  const total = Math.max(0, Math.round((parts.dueBeforeShipping + shipping - depositDiscount - punchDiscount + giftWrapFee) * 100) / 100);
  return {
    subtotal,
    parts,
    offerDiscount,
    selectedOffers,
    physicalSubtotal,
    physicalQuantity,
    baseShipping,
    metroDiscount,
    shipping,
    giftWrapFee,
    total,
    voucher,
    gift,
    giftBalanceBefore,
    bonusPoints,
    used,
    cid,
    consumeVoucher: !!(voucher && voucherCode && !selectedOffers.length)
  };
}
__name(checkoutTotalsServer, "checkoutTotalsServer");
__name2(checkoutTotalsServer, "checkoutTotalsServer");
async function verifyOrderMoney(env, site, order, lines, allOrders) {
  const payload = payloadOf(order);
  const unknown = lines.find((l) => l.unknown || l.product?.archivedAt);
  if (unknown) throw new ApiError(409, "unknown_product", { id: unknown.id });
  const calc = await checkoutTotalsServer(env, site, order, lines, allOrders);
  const close = /* @__PURE__ */ __name2((a, b) => Math.abs(a - b) <= 0.5, "close");
  const declared = {
    subtotal: payload.subtotal != null ? moneyNumber(payload.subtotal) : null,
    voucherDiscount: moneyNumber(payload.voucherDiscount),
    giftDiscount: moneyNumber(payload.giftDiscount),
    pointDiscount: moneyNumber(payload.pointDiscount),
    offerDiscount: moneyNumber(payload.offerDiscount),
    shipping: moneyNumber(payload.shipping),
    giftWrapFee: moneyNumber(payload.giftWrap && payload.giftWrap.fee),
    total: moneyNumber(payload.total),
    usedPoints: usedPointsOf(order)
  };
  const serverMoney = { subtotal: calc.subtotal, offerDiscount: calc.offerDiscount, ...calc.parts, shipping: calc.shipping, giftWrapFee: calc.giftWrapFee, total: calc.total };
  if (!close(calc.parts.voucherDiscount, declared.voucherDiscount) || !close(calc.parts.giftDiscount, declared.giftDiscount) || !close(calc.parts.pointDiscount, declared.pointDiscount) || calc.parts.points !== declared.usedPoints || !close(calc.offerDiscount, declared.offerDiscount)) {
    throw new ApiError(409, "discount_mismatch", { declared, server: serverMoney });
  }
  if (!close(calc.shipping, declared.shipping)) {
    throw new ApiError(409, "shipping_mismatch", { server: calc.shipping, declared: declared.shipping });
  }
  if (!close(calc.giftWrapFee, declared.giftWrapFee)) {
    throw new ApiError(409, "giftwrap_mismatch", { server: calc.giftWrapFee, declared: declared.giftWrapFee });
  }
  if (declared.subtotal != null && !close(calc.subtotal, declared.subtotal)) {
    throw new ApiError(409, "subtotal_mismatch", { server: calc.subtotal, declared: declared.subtotal });
  }
  if (!close(calc.total, declared.total)) {
    throw new ApiError(409, "total_mismatch", { serverTotal: calc.total, declared: declared.total });
  }
  const declaredOffers = Array.isArray(payload.appliedOffers) ? payload.appliedOffers : [];
  if (declaredOffers.length !== calc.selectedOffers.length || declaredOffers.some((o) => !calc.selectedOffers.some((s) => String(s.offerId) === String(o.offerId)))) {
    throw new ApiError(409, "discount_mismatch", { reason: "applied offers differ from server selection" });
  }
  if (declaredOffers.length && globalThis.RAF_OFFER_APPROVAL) {
    const record = { ...payload, id: order.id, number: payload.number || order.id };
    const approval = globalThis.RAF_OFFER_APPROVAL.check(record, serverOrdersHistory(allOrders, order.id), commerceOf(site).multiBuyOffers || []);
    if (!approval.ok) throw new ApiError(409, "offer_limit_reached", { reason: approval.reason });
  }
  const earnItems = lines.map((l) => ({
    type: l.type,
    quantity: l.qty,
    price: l.price,
    borrowFee: l.borrowFee,
    ...l.giftCardDetails ? { giftCardDetails: l.giftCardDetails } : {}
  }));
  const earn = calc.cid ? earnedPointsFor({
    items: earnItems,
    totals: { subtotal: calc.subtotal, giftDiscount: calc.parts.giftDiscount, voucherDiscount: calc.parts.voucherDiscount, pointDiscount: calc.parts.pointDiscount, punchDiscount: 0 },
    settings: commerceOf(site),
    giftBalanceBefore: calc.giftBalanceBefore,
    bonusPoints: calc.bonusPoints
  }) : { earnedPoints: 0, paidEligible: 0, fullCardSurplusReward: false };
  return { subtotal: calc.subtotal, serverTotal: calc.total, calc: calc.parts, earn, used: calc.used, cid: calc.cid, t: calc };
}
__name(verifyOrderMoney, "verifyOrderMoney");
__name2(verifyOrderMoney, "verifyOrderMoney");
async function serverReservationExists(env, orderId) {
  const row = await env.DB.prepare("SELECT id FROM full_inventory_log WHERE ref=? LIMIT 1").bind("order:" + orderId + ":reserve").first();
  return !!row;
}
__name(serverReservationExists, "serverReservationExists");
__name2(serverReservationExists, "serverReservationExists");
function deductAtActivation(order) {
  return true;
}
__name(deductAtActivation, "deductAtActivation");
__name2(deductAtActivation, "deductAtActivation");
function validateTransition(order, to) {
  const payload = payloadOf(order);
  const from = order.status || STATUS_NEW;
  if (from === to) throw new ApiError(400, "same_status");
  if (CANCEL.has(from)) throw new ApiError(409, "terminal_status");
  const state = String(payload.inventoryState || "pending");
  if (state === "cancelled" && POSITIVE.has(to)) throw new ApiError(409, "cancelled_cannot_approve");
  if (state === "released" && POSITIVE.has(to)) throw new ApiError(409, "released_cannot_approve");
  if (state === "committed" && to === STATUS_NEW) throw new ApiError(409, "committed_cannot_return_to_new");
  if (state === "committed" && CANCEL.has(to) && COMPLETED_OR_SHIPPED.has(from)) throw new ApiError(409, "use_returns_flow");
  if (to !== STATUS_NEW && !CANCEL.has(to) && !payServerApproved(order, payload)) throw new ApiError(409, "payment_not_verified");
  return { from, state };
}
__name(validateTransition, "validateTransition");
__name2(validateTransition, "validateTransition");
function referralCfg(site) {
  const r = site && site.settings && site.settings.referrals || {};
  const n = /* @__PURE__ */ __name2((v, max) => Math.max(0, Math.min(max, Number(v) || 0)), "n");
  return { enabled: r.enabled === true, percent: n(r.percent, 100), minOrderTotal: n(r.minOrderTotal, 1e7), maxOrders: Math.trunc(n(r.maxOrders, 1e3)) };
}
__name(referralCfg, "referralCfg");
__name2(referralCfg, "referralCfg");
async function referralAward(env, site, order, cid, serverTotal, actor, nowIso, stmts) {
  const cfg = referralCfg(site);
  if (!cfg.enabled || !cfg.percent || !cid) return null;
  if (serverTotal < cfg.minOrderTotal) return null;
  const row = await env.DB.prepare("SELECT referred_by FROM full_customers WHERE id=?").bind(cid).first();
  const referrer = String(row && row.referred_by || "");
  if (!referrer || referrer === cid) return null;
  if (cfg.maxOrders > 0) {
    const used = await env.DB.prepare("SELECT COUNT(*) AS n FROM full_referral_awards WHERE referred_id=? AND referrer_id=?").bind(cid, referrer).first();
    if (Number(used && used.n) >= cfg.maxOrders) return null;
  }
  const points = Math.floor(serverTotal * cfg.percent / 100);
  if (points <= 0) return null;
  const orderKey = String(order.id);
  const already = await env.DB.prepare("SELECT id FROM full_referral_awards WHERE order_id=?").bind(orderKey).first();
  if (already) return null;
  stmts.push(env.DB.prepare("INSERT INTO full_referral_awards (order_id,referrer_id,referred_id,order_total,points,created_at) VALUES (?,?,?,?,?,?)").bind(orderKey, referrer, cid, serverTotal, points, nowIso));
  stmts.push(env.DB.prepare("INSERT INTO full_points_ledger (customer_id,delta,reason,ref,actor,idem) VALUES (?,?,?,?,?,?)").bind(referrer, points, "referral", "order:" + order.id, actor, "ref:" + order.id));
  stmts.push(env.DB.prepare("UPDATE full_customers SET points = points + ? WHERE id=?").bind(points, referrer));
  return { referrer, points };
}
__name(referralAward, "referralAward");
__name2(referralAward, "referralAward");
async function referralReverse(env, order, actor, stmts) {
  const orderKey = String(order.id);
  const aw = await env.DB.prepare("SELECT referrer_id,points FROM full_referral_awards WHERE order_id=?").bind(orderKey).first();
  if (!aw) return null;
  const points = Number(aw.points) || 0;
  if (points > 0) {
    stmts.push(env.DB.prepare("INSERT INTO full_points_ledger (customer_id,delta,reason,ref,actor,idem) VALUES (?,?,?,?,?,?)").bind(aw.referrer_id, -points, "referral_rev", "order:" + order.id, actor, "ref-rev:" + order.id));
    stmts.push(env.DB.prepare("UPDATE full_customers SET points = points + ? WHERE id=?").bind(-points, aw.referrer_id));
  }
  stmts.push(env.DB.prepare("DELETE FROM full_referral_awards WHERE order_id=?").bind(orderKey));
  return { referrer: aw.referrer_id, points };
}
__name(referralReverse, "referralReverse");
__name2(referralReverse, "referralReverse");
async function handleOrderStatus(env, identity, id, request) {
  const order = await getOrder(env, id);
  const siteRow2 = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
  const siteText = siteRow2 ? String(siteRow2.value) : null;
  let site = {};
  try {
    site = siteText ? JSON.parse(siteText) : {};
  } catch {
    site = {};
  }
  const b = await request.json().catch(() => ({}));
  let to = String(b.status || "").trim();
  if (STATUS_ALIAS[to]) to = STATUS_ALIAS[to];
  const lines = await resolveItems(env, site, itemsOf(order));
  const group = groupOf(order, lines);
  await staffIdentity(env, identity, "ordersPanel", "edit", componentsOf(lines));
  const list = statusListFor(site, group);
  if (!list.includes(to)) throw new ApiError(400, "bad_transition");
  const { from } = validateTransition(order, to);
  const actor = actorOf(identity);
  const payload = payloadOf(order);
  delete payload.serverGiftDeducted;
  delete payload.serverVoucherConsumed;
  delete payload.serverEffects;
  delete payload.refund;
  const token = crypto.randomUUID();
  const ref = "transition:" + order.id + ":" + from + ":" + to;
  const isActivation = from === STATUS_NEW && !CANCEL.has(to);
  const isCancel = CANCEL.has(to) && !CANCEL.has(from);
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  let meta = {
    serverSubtotal: order.server_subtotal,
    total: order.total,
    pointsEarned: order.points_earned || 0,
    pointsRedeemed: order.points_redeemed || 0,
    effectsApplied: Number(order.effects_applied) === 1
  };
  const stmts = [];
  const tracked = lines.filter((l) => l.tracked);
  let verify2 = null;
  let kvGuard = null;
  if (isActivation) {
    const allOrders = (await env.DB.prepare("SELECT id,status,payload FROM full_orders").all()).results || [];
    verify2 = await verifyOrderMoney(env, site, order, lines, allOrders);
    const { cid, used, earn, subtotal, serverTotal } = verify2;
    if (used > 0) {
      const bal = await env.DB.prepare("SELECT points FROM full_customers WHERE id=?").bind(cid).first();
      if (!bal || Number(bal.points) < used) throw new ApiError(409, "points_insufficient");
    }
    meta = { serverSubtotal: subtotal, total: serverTotal, pointsEarned: earn.earnedPoints, pointsRedeemed: used, effectsApplied: true };
    payload.pointsRule = earn.fullCardSurplusReward ? "gift-surplus" : "paid-balance";
    payload.pointsPaidEligible = earn.paidEligible;
    payload.pointsCredited = earn.earnedPoints > 0;
    payload.pointsCreditedAt = earn.earnedPoints > 0 ? nowIso : "";
    if (deductAtActivation(order)) {
      if (await serverReservationExists(env, order.id)) {
        payload.inventoryState = "committed";
      } else {
        for (const l of tracked) {
          stmts.push(env.DB.prepare("UPDATE full_inventory SET stock=stock-?,updated_at=datetime('now'),updated_by=? WHERE product_id=?").bind(l.qty, actor, l.id));
          stmts.push(assertStmt(env, "stock", "(SELECT stock FROM full_inventory WHERE product_id=?) < 0", l.id));
          stmts.push(stockLogStmt(env, l.id, -l.qty, "order_reserve", actor, "order:" + order.id + ":reserve"));
        }
        payload.inventoryState = "committed";
        payload.inventoryCommittedAt = nowIso;
      }
    }
    if (cid && (used > 0 || earn.earnedPoints > 0)) {
      if (used > 0) {
        stmts.push(env.DB.prepare("INSERT INTO full_points_ledger (customer_id,delta,reason,ref,actor,idem) VALUES (?,?,?,?,?,?)").bind(cid, -used, "redeem", "order:" + order.id, actor, "order:" + order.id + ":redeem"));
      }
      if (earn.earnedPoints > 0) {
        stmts.push(env.DB.prepare("INSERT INTO full_points_ledger (customer_id,delta,reason,ref,actor,idem) VALUES (?,?,?,?,?,?)").bind(cid, earn.earnedPoints, "order_earn", "order:" + order.id, actor, "order:" + order.id + ":earn"));
      }
      stmts.push(env.DB.prepare("UPDATE full_customers SET points = points + ? WHERE id=?").bind(earn.earnedPoints - used, cid));
      if (used > 0) stmts.push(assertStmt(env, "balance", "(SELECT points FROM full_customers WHERE id=?) < 0", cid));
    }
    await referralAward(env, site, order, cid, serverTotal, actor, nowIso, stmts);
    if (verify2.t.gift && verify2.calc.giftDiscount > 0 || verify2.t.consumeVoucher) {
      if (siteText == null) throw new ApiError(409, "commerce_missing");
      const cur = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
      if (!cur || String(cur.value) !== siteText) throw new ApiError(409, "commerce_changed");
      const oldText = siteText;
      const next = JSON.parse(oldText);
      const nc = next.commerce = next.commerce || {};
      const refNo = String(payload.number || order.id);
      if (verify2.t.gift && verify2.calc.giftDiscount > 0) {
        const code = String(verify2.t.gift.code || "").toUpperCase();
        const card = (nc.giftCards || []).find((g) => String(g.code || "").toUpperCase() === code);
        if (!card || moneyNumber(card.balance) + 1e-9 < verify2.calc.giftDiscount) throw new ApiError(409, "gift_balance_changed");
        card.balance = money2(moneyNumber(card.balance) - verify2.calc.giftDiscount);
        card.usageCount = (Number(card.usageCount) || 0) + 1;
        card.usedBy = [.../* @__PURE__ */ new Set([...Array.isArray(card.usedBy) ? card.usedBy : [], String(verify2.cid || payload.phone || "")])].filter(Boolean).slice(0, 100);
        card.usageHistory = [...Array.isArray(card.usageHistory) ? card.usageHistory : [], { at: nowIso, amount: verify2.calc.giftDiscount, ref: refNo }].slice(-200);
        stmts.push(env.DB.prepare("INSERT INTO full_commerce_effects (order_id,kind,code,amount) VALUES (?,?,?,?)").bind(order.id, "gift", code, verify2.calc.giftDiscount));
      }
      if (verify2.t.consumeVoucher) {
        const code = String(verify2.t.voucher.code || "").toUpperCase();
        const v = (nc.vouchers || []).find((x) => String(x.code || "").toUpperCase() === code);
        if (!v) throw new ApiError(409, "commerce_missing");
        if (Number.isFinite(Number(v.remaining))) v.remaining = Math.max(0, Number(v.remaining) - 1);
        v.usageCount = (Number(v.usageCount) || 0) + 1;
        v.usedBy = [.../* @__PURE__ */ new Set([...Array.isArray(v.usedBy) ? v.usedBy : [], String(verify2.cid || payload.phone || "")])].filter(Boolean).slice(0, 100);
        v.usageHistory = [...Array.isArray(v.usageHistory) ? v.usageHistory : [], { at: nowIso, ref: refNo }].slice(-200);
        stmts.push(env.DB.prepare("INSERT INTO full_commerce_effects (order_id,kind,code,amount) VALUES (?,?,?,?)").bind(order.id, "voucher", code, 1));
      }
      const newText = JSON.stringify(next);
      stmts.push(env.DB.prepare("UPDATE full_kv SET value=?, updated_at=datetime('now') WHERE key='el3rab-v2-site-data' AND value=?").bind(newText, oldText));
      stmts.push(assertStmt(env, "commerce", "NOT EXISTS (SELECT 1 FROM full_kv WHERE key='el3rab-v2-site-data' AND value=?)", newText));
      kvGuard = { key: "el3rab-v2-site-data", expected: oldText };
    }
  }
  if (isCancel) {
    if (await serverReservationExists(env, order.id)) {
      for (const l of tracked) {
        stmts.push(env.DB.prepare("UPDATE full_inventory SET stock=stock+?,updated_at=datetime('now'),updated_by=? WHERE product_id=?").bind(l.qty, actor, l.id));
        stmts.push(stockLogStmt(env, l.id, l.qty, "order_release", actor, "order:" + order.id + ":release"));
      }
      payload.inventoryState = "released";
      payload.inventoryReleasedAt = nowIso;
    } else if (String(payload.inventoryState || "") === "committed" && payload.inventoryMode === "checkout-v1") {
      payload.inventoryState = "released";
      payload.inventoryReleasedAt = nowIso;
      payload.inventoryReleaseNote = "legacy_client_reservation_not_in_server_inventory";
    } else if (String(payload.inventoryState || "pending") === "pending") {
      payload.inventoryState = "cancelled";
      payload.inventoryCancelledAt = nowIso;
    }
    if (Number(order.effects_applied) === 1) {
      const cid = accountIdOf(order);
      const earned = Number(order.points_earned) || 0, redeemed = Number(order.points_redeemed) || 0;
      if (cid && (earned || redeemed)) {
        if (earned) stmts.push(env.DB.prepare("INSERT INTO full_points_ledger (customer_id,delta,reason,ref,actor,idem) VALUES (?,?,?,?,?,?)").bind(cid, -earned, "order_earn_rev", "order:" + order.id, actor, "order:" + order.id + ":earn-rev"));
        if (redeemed) stmts.push(env.DB.prepare("INSERT INTO full_points_ledger (customer_id,delta,reason,ref,actor,idem) VALUES (?,?,?,?,?,?)").bind(cid, redeemed, "order_redeem_rev", "order:" + order.id, actor, "order:" + order.id + ":redeem-rev"));
        stmts.push(env.DB.prepare("UPDATE full_customers SET points = points + ? WHERE id=?").bind(redeemed - earned, cid));
      }
      meta.effectsApplied = false;
      payload.pointsCredited = false;
      payload.pointsCreditedAt = "";
    }
    await referralReverse(env, order, actor, stmts);
    const effects = (await env.DB.prepare("SELECT kind,code,amount FROM full_commerce_effects WHERE order_id=?").bind(order.id).all()).results || [];
    if (effects.length) {
      if (siteText == null) throw new ApiError(409, "commerce_missing");
      const cur = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
      if (!cur || String(cur.value) !== siteText) throw new ApiError(409, "commerce_changed");
      const oldText = siteText;
      const next = JSON.parse(oldText);
      const nc = next.commerce = next.commerce || {};
      for (const fx of effects) {
        if (fx.kind === "gift") {
          const card = (nc.giftCards || []).find((g) => String(g.code || "").toUpperCase() === String(fx.code).toUpperCase());
          if (card) card.balance = money2(moneyNumber(card.balance) + moneyNumber(fx.amount));
        } else if (fx.kind === "voucher") {
          const v = (nc.vouchers || []).find((x) => String(x.code || "").toUpperCase() === String(fx.code).toUpperCase());
          if (v && Number.isFinite(Number(v.remaining))) v.remaining = Number(v.remaining) + 1;
        }
      }
      const newText = JSON.stringify(next);
      stmts.push(env.DB.prepare("UPDATE full_kv SET value=?, updated_at=datetime('now') WHERE key='el3rab-v2-site-data' AND value=?").bind(newText, oldText));
      stmts.push(assertStmt(env, "commerce", "NOT EXISTS (SELECT 1 FROM full_kv WHERE key='el3rab-v2-site-data' AND value=?)", newText));
      stmts.push(env.DB.prepare("DELETE FROM full_commerce_effects WHERE order_id=?").bind(order.id));
      kvGuard = { key: "el3rab-v2-site-data", expected: oldText };
    }
  }
  const hasRental = lines.some((l) => l.component === "rental");
  if (hasRental && to === "\u062A\u0645 \u0627\u0644\u062A\u0633\u0644\u064A\u0645" && !payload.deliveredAt) {
    payload.deliveredAt = nowIso;
    const rentalCfg = site.settings && site.settings.rental || {};
    for (const item of payload.items || []) {
      if (item.type !== "\u0627\u0633\u062A\u0639\u0627\u0631\u0629") continue;
      const days = Number(item.borrowPeriodDays || rentalCfg.defaultDays) || 14;
      item.dueAt = new Date(Date.now() + days * 864e5).toISOString();
    }
  }
  if (hasRental && to === "\u0645\u0643\u062A\u0645\u0644" && !payload.rentalClosed) {
    const settlement = rentalSettlement({ ...payload }, site.settings && site.settings.rental || {}, Date.now());
    payload.rentalSettlement = { ...settlement, at: nowIso };
    payload.rentalClosed = true;
  }
  payload.status = to;
  if (siteText != null && !kvGuard) {
    const cur = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
    if (!cur || String(cur.value) !== siteText) throw new ApiError(409, "commerce_changed");
    stmts.push(assertStmt(env, "site", "NOT EXISTS (SELECT 1 FROM full_kv WHERE key='el3rab-v2-site-data' AND value=?)", siteText));
    kvGuard = { key: "el3rab-v2-site-data", expected: siteText };
  }
  const claim = env.DB.prepare(`UPDATE full_orders SET status=?, transition_id=?, payload=?,
      server_subtotal=?, total=?, points_earned=?, points_redeemed=?, effects_applied=?, order_type=?
    WHERE id=? AND status=? AND COALESCE(payment_status,'')=? AND COALESCE(transition_id,'')=?`).bind(
    to,
    token,
    JSON.stringify(payload),
    meta.serverSubtotal,
    meta.total,
    meta.pointsEarned,
    meta.pointsRedeemed,
    meta.effectsApplied ? 1 : 0,
    group,
    order.id,
    from,
    String(order.payment_status || ""),
    String(order.transition_id || "")
  );
  const batch = [
    claim,
    assertStmt(env, "claim", "NOT EXISTS (SELECT 1 FROM full_orders WHERE id=? AND transition_id=?)", order.id, token),
    ...stmts,
    eventStmt(env, order.id, actor, "status", from, to, String(b.note || ""), ref)
  ];
  await runBatch(env, batch, {
    orderId: order.id,
    expectStatus: from,
    stockLines: isActivation ? tracked : null,
    balance: verify2 && verify2.used > 0 ? { customerId: verify2.cid, need: verify2.used } : null,
    kv: kvGuard,
    payment: { orderId: order.id, expect: String(order.payment_status || "") },
    revision: String(order.transition_id || "")
  });
  const fresh = await getOrder(env, order.id);
  if (String(from) !== String(to)) await notifyOrderChange(env, fresh, ["\u0627\u0644\u062D\u0627\u0644\u0629 \u0627\u0644\u062C\u062F\u064A\u062F\u0629: " + String(to)]);
  return Response.json({ ok: true, order: pubOrder(fresh, true) });
}
__name(handleOrderStatus, "handleOrderStatus");
__name2(handleOrderStatus, "handleOrderStatus");
async function handlePaymentReview(env, identity, id, request) {
  const order = await getOrder(env, id);
  const site = await siteData(env);
  const lines = await resolveItems(env, site, itemsOf(order));
  await staffIdentity(env, identity, "ordersPanel", "edit", componentsOf(lines));
  const b = await request.json().catch(() => ({}));
  const action = String(b.action || "");
  if (!["approve", "reject"].includes(action)) throw new ApiError(400, "invalid_decision");
  const payload = payloadOf(order);
  if (!payOnline(payload)) throw new ApiError(409, "requires_online_proof");
  if (!payload.paymentProof) throw new ApiError(409, "requires_online_proof");
  if (env.STAGING_RECEIPTS === "1") {
    const id2 = String(payload.paymentProof || "").startsWith("private:") ? String(payload.paymentProof).slice(8) : "";
    const receipt = id2 ? await env.DB.prepare("SELECT order_id FROM private_receipts WHERE id=?").bind(id2).first() : null;
    if (!receipt || Number(receipt.order_id) !== Number(order.id)) throw new ApiError(409, "missing_private_receipt");
  }
  const status = order.status || STATUS_NEW;
  if (action === "reject" && POSITIVE.has(status)) throw new ApiError(409, "cannot_reject_confirmed_order");
  const actor = actorOf(identity);
  const at = (/* @__PURE__ */ new Date()).toISOString();
  const entry = { action, actor, at, reason: String(b.reason || "").slice(0, 500) };
  payload.paymentReviewHistory = [...Array.isArray(payload.paymentReviewHistory) ? payload.paymentReviewHistory : [], entry].slice(-100);
  if (action === "approve") {
    payload.paymentStatus = PAYMENT_APPROVED_BY_ADMIN;
    payload.paymentVerifiedAt = at;
    payload.paymentReviewedBy = actor;
    delete payload.paymentRejectedAt;
  } else {
    payload.paymentStatus = PAYMENT_REJECTED_RECEIPT;
    payload.paymentRejectedAt = at;
    delete payload.paymentVerifiedAt;
    delete payload.paymentReviewedBy;
  }
  const token = crypto.randomUUID();
  const expected = String(order.payment_status || "");
  await runBatch(env, [
    env.DB.prepare("UPDATE full_orders SET payload=?, payment_status=?, transition_id=? WHERE id=? AND status=? AND COALESCE(payment_status,'')=? AND COALESCE(transition_id,'')=?").bind(JSON.stringify(payload), payload.paymentStatus, token, order.id, status, expected, String(order.transition_id || "")),
    assertStmt(env, "claim", "NOT EXISTS (SELECT 1 FROM full_orders WHERE id=? AND transition_id=?)", order.id, token),
    eventStmt(env, order.id, actor, "payment_" + action, null, null, entry.reason, "payment:" + order.id + ":" + action + ":" + at)
  ], { orderId: order.id, expectStatus: status, payment: { orderId: order.id, expect: expected }, revision: String(order.transition_id || "") });
  const freshPay = await getOrder(env, order.id);
  await notifyOrderChange(env, freshPay, [action === "approve" ? "\u0627\u0644\u062F\u0641\u0639: \u062A\u0645 \u0627\u0639\u062A\u0645\u0627\u062F \u0625\u064A\u0635\u0627\u0644 \u0627\u0644\u062F\u0641\u0639" : "\u0627\u0644\u062F\u0641\u0639: \u062A\u0645 \u0631\u0641\u0636 \u0627\u0644\u0625\u064A\u0635\u0627\u0644\u060C \u0627\u0631\u0641\u0639 \u0625\u064A\u0635\u0627\u0644 \u062C\u062F\u064A\u062F"]);
  return Response.json({ ok: true, order: pubOrder(freshPay, true) });
}
__name(handlePaymentReview, "handlePaymentReview");
__name2(handlePaymentReview, "handlePaymentReview");
async function handlePaymentResubmit(env, identity, id, request, ctx = {}) {
  if (!identity || identity.role !== "customer") throw new ApiError(401, "auth_required");
  const order = await getOrder(env, id);
  if (accountIdOf(order) !== String(identity.customerId)) throw new ApiError(403, "forbidden");
  const b = await request.json().catch(() => ({}));
  const payload = payloadOf(order);
  if (!payOnline(payload)) throw new ApiError(409, "resubmission_not_available");
  if (!String(payload.paymentStatus || "").startsWith("\u062A\u0645 \u0631\u0641\u0636 \u0627\u0644\u0625\u064A\u0635\u0627\u0644")) throw new ApiError(409, "resubmission_not_available");
  const proof = String(b.proof || "");
  let receiptId = null, scope = null;
  if (env.STAGING_RECEIPTS === "1") {
    receiptId = String(b.privateReceiptId || "");
    scope = receiptScope(identity, ctx.guestId);
    await requireReceipt(env, receiptId, scope, ApiError);
  } else if (!proof.startsWith("media:")) throw new ApiError(400, "missing_proof");
  const at = (/* @__PURE__ */ new Date()).toISOString();
  payload.paymentProof = receiptId ? "private:" + receiptId : proof;
  payload.paymentProofName = String(b.name || "\u0625\u064A\u0635\u0627\u0644 \u0628\u062F\u064A\u0644").slice(0, 200);
  payload.paymentStatus = PAYMENT_PENDING_REVIEW;
  payload.paymentResubmittedAt = at;
  payload.paymentReviewHistory = [...Array.isArray(payload.paymentReviewHistory) ? payload.paymentReviewHistory : [], { action: "resubmit", actor: "\u0627\u0644\u0639\u0645\u064A\u0644", at, reason: "\u0625\u064A\u0635\u0627\u0644 \u0628\u062F\u064A\u0644" }].slice(-100);
  payload.paymentRejectedAt = null;
  payload.paymentVerifiedAt = null;
  payload.paymentReviewedBy = null;
  const token = crypto.randomUUID();
  await runBatch(env, [
    env.DB.prepare("UPDATE full_orders SET payload=?, payment_status=?, transition_id=? WHERE id=? AND status=? AND COALESCE(payment_status,'')=? AND COALESCE(transition_id,'')=?").bind(JSON.stringify(payload), PAYMENT_PENDING_REVIEW, token, order.id, order.status || STATUS_NEW, String(order.payment_status || ""), String(order.transition_id || "")),
    assertStmt(env, "claim", "NOT EXISTS (SELECT 1 FROM full_orders WHERE id=? AND transition_id=?)", order.id, token),
    ...receiptId ? receiptClaim(env, receiptId, scope, order.id, assertStmt) : [],
    eventStmt(env, order.id, "customer:" + identity.customerId, "payment_resubmit", null, null, "", "payment:" + order.id + ":resubmit:" + at)
  ], { orderId: order.id, expectStatus: order.status || STATUS_NEW, payment: { orderId: order.id, expect: String(order.payment_status || "") }, revision: String(order.transition_id || "") });
  return Response.json({ ok: true, order: pubOrder(await getOrder(env, order.id), true) });
}
__name(handlePaymentResubmit, "handlePaymentResubmit");
__name2(handlePaymentResubmit, "handlePaymentResubmit");
function pubOrder(order, staffView) {
  const p = payloadOf(order);
  return {
    id: order.id,
    number: p.number || null,
    kind: p.kind || "purchase",
    status: order.status,
    payment: p.payment || null,
    paymentStatus: order.payment_status || (p.inventoryMode === "server-v1" ? p.paymentStatus : null) || null,
    total: order.total ?? (moneyNumber(p.total) || 0),
    serverSubtotal: order.server_subtotal,
    orderType: order.order_type || null,
    items: itemsOf(order).map((i) => ({ id: i.id, title: i.title, quantity: i.quantity, price: i.price, type: i.type })),
    usedPoints: usedPointsOf(order),
    pointsEarned: order.points_earned || 0,
    effectsApplied: Number(order.effects_applied) === 1,
    inventoryMode: p.inventoryMode || null,
    inventoryState: p.inventoryState || null,
    rentalSettlement: p.rentalSettlement || null,
    createdAt: p.createdAt || (order.created_at ? order.created_at.replace(" ", "T") + (/[Z+]/.test(order.created_at) ? "" : "Z") : null),
    ...staffView ? { customer: p.customer || null, accountId: p.accountId || null, paymentProof: p.paymentProof || null, paymentReviewHistory: p.paymentReviewHistory || [] } : {}
  };
}
__name(pubOrder, "pubOrder");
__name2(pubOrder, "pubOrder");
async function handleListOrders(env, identity, url) {
  await staffIdentity(env, identity, "ordersPanel", "view");
  const site = await siteData(env);
  const rows = await env.DB.prepare("SELECT * FROM full_orders ORDER BY id DESC LIMIT 200").all();
  const out4 = [];
  for (const order of rows.results || []) {
    if (identity.role !== "owner") {
      const emp = identity.employee || (await employeeRecords(env)).find((e) => String(e.id) === String(identity.id));
      const lines = await resolveItems(env, site, itemsOf(order));
      const ok2 = componentsOf(lines).every((c) => employeeAllows(emp, "ordersPanel", "view", c));
      if (!ok2) continue;
    }
    out4.push(staffOrderView(order));
  }
  return Response.json({ ok: true, orders: out4 });
}
__name(handleListOrders, "handleListOrders");
__name2(handleListOrders, "handleListOrders");
async function handleGetOrder(env, identity, id, url) {
  const order = await getOrder(env, id);
  const site = await siteData(env);
  const lines = await resolveItems(env, site, itemsOf(order));
  const p = payloadOf(order);
  const guestToken = String(url && url.searchParams.get("guestToken") || "");
  const ownCustomer = identity && identity.role === "customer" && order.customer_id != null && String(order.customer_id) === String(identity.customerId);
  if (ownCustomer) {
    const events2 = await env.DB.prepare("SELECT actor,action,from_status,to_status,note,created_at FROM full_order_events WHERE order_id=? ORDER BY id").bind(order.id).all();
    return Response.json({ ok: true, order: customerOrderView(order, lines, site, events2.results || []) });
  }
  if (p.guest && p.guestToken && guestToken && guestToken === String(p.guestToken)) {
    return Response.json({ ok: true, order: guestOrderView(order) });
  }
  await staffIdentity(env, identity, "ordersPanel", "view", componentsOf(lines));
  const events = await env.DB.prepare("SELECT actor,action,from_status,to_status,note,created_at FROM full_order_events WHERE order_id=? ORDER BY id").bind(order.id).all();
  return Response.json({ ok: true, order: staffOrderView(order), events: events.results || [] });
}
__name(handleGetOrder, "handleGetOrder");
__name2(handleGetOrder, "handleGetOrder");
async function handleMyOrders(env, identity) {
  if (!identity || identity.role !== "customer") throw new ApiError(401, "auth_required");
  const cid = String(identity.customerId);
  const rows = await env.DB.prepare(
    "SELECT * FROM full_orders WHERE customer_id=? ORDER BY id DESC LIMIT 200"
  ).bind(cid).all();
  const site = await siteData(env);
  const out4 = [];
  const list = rows.results || [];
  const eventsByOrder = /* @__PURE__ */ new Map();
  if (list.length) {
    const marks = list.map(() => "?").join(",");
    const ev = await env.DB.prepare("SELECT order_id,actor,action,from_status,to_status,note,created_at FROM full_order_events WHERE order_id IN (" + marks + ") ORDER BY id").bind(...list.map((o) => o.id)).all();
    for (const e of ev.results || []) {
      const k = String(e.order_id);
      if (!eventsByOrder.has(k)) eventsByOrder.set(k, []);
      eventsByOrder.get(k).push(e);
    }
  }
  for (const o of list) {
    const lines = await resolveItems(env, site, itemsOf(o));
    out4.push(customerOrderView(o, lines, site, eventsByOrder.get(String(o.id)) || []));
  }
  return Response.json({ ok: true, orders: out4 });
}
__name(handleMyOrders, "handleMyOrders");
__name2(handleMyOrders, "handleMyOrders");
async function addressesTable(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS customer_addresses (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_id TEXT NOT NULL, label TEXT NOT NULL, data TEXT NOT NULL, created_at INTEGER NOT NULL)").run();
}
__name(addressesTable, "addressesTable");
__name2(addressesTable, "addressesTable");
function safeAddressJson(raw) {
  try {
    const v = JSON.parse(raw || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
__name(safeAddressJson, "safeAddressJson");
__name2(safeAddressJson, "safeAddressJson");
async function handleAddresses(request, env, identity) {
  if (!identity || identity.role !== "customer") throw new ApiError(401, "auth_required");
  const cid = String(identity.customerId);
  const noStore = { "cache-control": "no-store" };
  await addressesTable(env);
  if (request.method === "GET") {
    const rows = await env.DB.prepare("SELECT id,label,data,created_at FROM customer_addresses WHERE customer_id=? ORDER BY id DESC LIMIT 20").bind(cid).all();
    const addresses = (rows.results || []).map((r) => ({ id: r.id, label: r.label, values: safeAddressJson(r.data), createdAt: r.created_at }));
    return Response.json({ ok: true, addresses }, { headers: noStore });
  }
  const body2 = await request.json().catch(() => null);
  if (!body2 || typeof body2 !== "object") throw new ApiError(400, "bad_request");
  const clean4 = /* @__PURE__ */ __name2((v) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 160), "clean");
  if (body2.action === "delete") {
    const id = Number(body2.id);
    if (!Number.isInteger(id)) throw new ApiError(400, "bad_id");
    await env.DB.prepare("DELETE FROM customer_addresses WHERE id=? AND customer_id=?").bind(id, cid).run();
    return Response.json({ ok: true }, { headers: noStore });
  }
  const label2 = clean4(body2.label).slice(0, 80);
  if (!label2) throw new ApiError(400, "label_required");
  const values = body2.values && typeof body2.values === "object" ? body2.values : {};
  const data = {};
  for (const key of ["checkoutGovernorate", "checkoutCity", "checkoutArea", "checkoutStreet", "checkoutBuilding", "checkoutFloor", "checkoutApartment", "checkoutLandmark"]) data[key] = clean4(values[key]);
  const json3 = JSON.stringify(data);
  const existing = await env.DB.prepare("SELECT id FROM customer_addresses WHERE customer_id=? AND label=?").bind(cid, label2).first();
  if (existing) {
    await env.DB.prepare("UPDATE customer_addresses SET data=?, created_at=? WHERE id=? AND customer_id=?").bind(json3, Date.now(), existing.id, cid).run();
    return Response.json({ ok: true, id: existing.id }, { headers: noStore });
  }
  const count = await env.DB.prepare("SELECT COUNT(*) n FROM customer_addresses WHERE customer_id=?").bind(cid).first();
  if (count && Number(count.n) >= 8) throw new ApiError(400, "too_many_addresses");
  const inserted = await env.DB.prepare("INSERT INTO customer_addresses (customer_id,label,data,created_at) VALUES (?,?,?,?)").bind(cid, label2, json3, Date.now()).run();
  return Response.json({ ok: true, id: inserted.meta ? inserted.meta.last_row_id : null }, { headers: noStore });
}
__name(handleAddresses, "handleAddresses");
__name2(handleAddresses, "handleAddresses");
function invoiceOf(order) {
  const p = payloadOf(order);
  const itemsSubtotal = Array.isArray(p.items) ? p.items.reduce((sum, x) => sum + moneyNumber(x && x.price) * (Number(x && x.quantity) || 1), 0) : 0;
  return {
    // Older or imported payloads may carry items and a total without an explicit
    // subtotal; fall back to the item lines so the invoice never shows 0 against a total.
    subtotal: moneyNumber(p.subtotal) || itemsSubtotal,
    voucherDiscount: moneyNumber(p.voucherDiscount),
    giftDiscount: moneyNumber(p.giftDiscount),
    pointDiscount: moneyNumber(p.pointDiscount),
    offerDiscount: moneyNumber(p.offerDiscount),
    metroDiscount: moneyNumber(p.metroDiscount),
    shipping: moneyNumber(p.shipping),
    giftWrapFee: moneyNumber(p.giftWrapFee),
    total: order.total != null ? order.total : moneyNumber(p.total),
    usedPoints: usedPointsOf(order),
    pointsEarned: order.points_earned || 0,
    appliedOffers: Array.isArray(p.appliedOffers) ? p.appliedOffers : []
  };
}
__name(invoiceOf, "invoiceOf");
__name2(invoiceOf, "invoiceOf");
function staffOrderView(order) {
  const p = payloadOf(order);
  return {
    ...pubOrder(order, true),
    phone: p.phone || null,
    secondaryPhone: p.secondaryPhone || null,
    email: p.email || null,
    address: p.address || null,
    addressDetails: p.addressDetails || null,
    delivery: p.delivery || null,
    rentalDetails: p.rentalDetails || null,
    invoice: invoiceOf(order)
  };
}
__name(staffOrderView, "staffOrderView");
__name2(staffOrderView, "staffOrderView");
var displayActorOf = /* @__PURE__ */ __name2((raw) => {
  const s = String(raw || "");
  if (!s || s === "owner" || s.startsWith("employee")) return "\u0627\u0644\u0625\u062F\u0627\u0631\u0629";
  if (s.startsWith("customer")) return "\u0627\u0644\u0639\u0645\u064A\u0644";
  return s;
}, "displayActorOf");
var isoStampOf = /* @__PURE__ */ __name2((v) => {
  const s = String(v || "");
  if (!s) return null;
  return s.includes("T") ? s : s.replace(" ", "T") + "Z";
}, "isoStampOf");
var orderStatusHistoryOf = /* @__PURE__ */ __name2((events) => (Array.isArray(events) ? events : []).filter((e) => e && (e.action === "status" || e.to_status) && String(e.from_status || "") !== "" && String(e.from_status || "") !== String(e.to_status || "")).map((e) => ({ at: isoStampOf(e.created_at), from: e.from_status || "", to: e.to_status || "", actor: displayActorOf(e.actor), note: e.note || "" })), "orderStatusHistoryOf");
function customerOrderView(order, lines, site, events) {
  const p = payloadOf(order);
  return {
    id: order.id,
    number: p.number || null,
    kind: p.kind || "purchase",
    status: order.status,
    payment: p.payment || null,
    paymentStatus: order.payment_status || p.paymentStatus || null,
    customer: p.customer || null,
    phone: p.phone || null,
    address: p.address || null,
    addressDetails: p.addressDetails || null,
    delivery: p.delivery || null,
    items: itemsOf(order).map((i) => ({ id: i.id, title: i.title, quantity: i.quantity, price: i.price, type: i.type })),
    invoice: invoiceOf(order),
    allowedStatuses: statusListFor(site, groupOf(order, lines)),
    rentalSettlement: p.rentalSettlement || null,
    createdAt: p.createdAt || (order.created_at ? order.created_at.replace(" ", "T") + (/[Z+]/.test(order.created_at) ? "" : "Z") : null),
    statusHistory: orderStatusHistoryOf(events),
    paymentReviewHistory: (Array.isArray(p.paymentReviewHistory) ? p.paymentReviewHistory : []).map((e) => ({ action: e.action || "", at: e.at || null, actor: displayActorOf(e.actor), reason: e.reason || "" }))
  };
}
__name(customerOrderView, "customerOrderView");
__name2(customerOrderView, "customerOrderView");
function guestOrderView(order) {
  const p = payloadOf(order);
  return {
    id: order.id,
    number: p.number || null,
    kind: p.kind || "purchase",
    status: order.status,
    customer: p.customer || null,
    delivery: p.delivery || null,
    items: itemsOf(order).map((i) => ({ id: i.id, title: i.title, quantity: i.quantity, price: i.price, type: i.type })),
    total: order.total != null ? order.total : moneyNumber(p.total),
    createdAt: p.createdAt || (order.created_at ? order.created_at.replace(" ", "T") + (/[Z+]/.test(order.created_at) ? "" : "Z") : null)
  };
}
__name(guestOrderView, "guestOrderView");
__name2(guestOrderView, "guestOrderView");
function requiresAccountForProduct(product) {
  const kind = String(product?.type || product?.category || "").trim().toLowerCase();
  return /pdf|e[- ]?book|epub|audio|audiobook|library card|digital|صوتي|رقمي|الكتروني|إلكتروني|استعارة|borrow|rental/.test(kind);
}
__name(requiresAccountForProduct, "requiresAccountForProduct");
__name2(requiresAccountForProduct, "requiresAccountForProduct");
function cartRequiresAccount(items = [], lookup) {
  return Array.isArray(items) && items.some((item) => requiresAccountForProduct(typeof lookup === "function" ? lookup(item.id) : item));
}
__name(cartRequiresAccount, "cartRequiresAccount");
__name2(cartRequiresAccount, "cartRequiresAccount");
async function sha256Hex(str) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
__name(sha256Hex, "sha256Hex");
__name2(sha256Hex, "sha256Hex");
async function findOrderByIdem(env, scopedKey) {
  const row = await env.DB.prepare(
    "SELECT * FROM full_orders WHERE json_extract(payload,'$.clientOrderId')=? LIMIT 1"
  ).bind(scopedKey).first();
  return row || null;
}
__name(findOrderByIdem, "findOrderByIdem");
__name2(findOrderByIdem, "findOrderByIdem");
async function idemReplay(env, site, scopedKey, intentHash, cid) {
  const existing = await findOrderByIdem(env, scopedKey);
  if (!existing) return null;
  if (String(payloadOf(existing).clientIntentHash || "") !== intentHash) {
    throw new ApiError(409, "idempotency_mismatch", { reason: "same key, different order body" });
  }
  const exLines = await resolveItems(env, site, itemsOf(existing));
  return await createOrderResponse(env, site, existing, exLines, true, cid);
}
__name(idemReplay, "idemReplay");
__name2(idemReplay, "idemReplay");
async function createOrderResponse(env, site, order, lines, replay, cid) {
  const stock = {};
  for (const l of lines.filter((x) => x.tracked)) {
    const row = await env.DB.prepare("SELECT stock FROM full_inventory WHERE product_id=?").bind(l.id).first();
    stock[l.id] = row ? Number(row.stock) : null;
  }
  let pointsBalance = null;
  if (cid) {
    const r = await env.DB.prepare("SELECT points FROM full_customers WHERE id=?").bind(cid).first();
    pointsBalance = r ? Number(r.points) : null;
  }
  const payload = payloadOf(order);
  const body2 = {
    ok: true,
    replay: !!replay,
    id: order.id,
    number: payload.number || null,
    order: customerOrderView(order, lines, site),
    snapshot: { stock, pointsBalance }
  };
  if (!cid && payload.guestToken) body2.guestToken = payload.guestToken;
  return Response.json(body2, { status: replay ? 200 : 201 });
}
__name(createOrderResponse, "createOrderResponse");
__name2(createOrderResponse, "createOrderResponse");
async function handleCheckoutSession(env, request) {
  const cookie = request.headers.get("cookie") || "";
  const m = cookie.match(/(?:^|;\s*)raf_guest=([^;]+)/);
  let guestId = null;
  if (m) {
    const raw = decodeURIComponent(m[1]);
    const i = raw.lastIndexOf(".");
    if (i > 0) {
      const value = raw.slice(0, i);
      if (await hmacB64(env.SESSION_SECRET || "", value) === raw.slice(i + 1)) guestId = value;
    }
  }
  const fresh = !guestId;
  if (fresh) guestId = crypto.randomUUID();
  const sig = await hmacB64(env.SESSION_SECRET || "", guestId);
  const cookieVal = encodeURIComponent(guestId + "." + sig);
  return Response.json({ ok: true, guestId, fresh }, {
    headers: { "set-cookie": "raf_guest=" + cookieVal + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000" }
  });
}
__name(handleCheckoutSession, "handleCheckoutSession");
__name2(handleCheckoutSession, "handleCheckoutSession");
async function handleCreateOrder(env, identity, request, ctx) {
  const b = await request.json().catch(() => ({}));
  let cid = null;
  if (identity) {
    if (identity.role !== "customer") throw new ApiError(403, "staff_cannot_checkout");
    cid = String(identity.customerId || "");
    if (!cid) throw new ApiError(401, "auth_required");
  } else {
    const cookie = request.headers.get("cookie") || "";
    if (/(?:^|;\s*)(raf_admin|raf_employee|raf_cust)=/.test(cookie)) throw new ApiError(401, "auth_invalid");
  }
  const siteRow2 = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
  const siteText = siteRow2 ? String(siteRow2.value) : null;
  if (siteText == null) throw new ApiError(409, "commerce_missing");
  let site = {};
  try {
    site = JSON.parse(siteText);
  } catch {
    site = {};
  }
  const rawItems = Array.isArray(b.items) ? b.items : [];
  if (!rawItems.length) throw new ApiError(400, "empty_cart");
  if (rawItems.length > 50) throw new ApiError(400, "cart_too_large");
  const merged = /* @__PURE__ */ new Map();
  for (const it of rawItems) {
    const id = String(it && it.id || "");
    if (!id) throw new ApiError(400, "bad_item");
    const q = Number(it && it.quantity);
    if (!Number.isInteger(q) || q < 1 || q > 99) throw new ApiError(400, "bad_quantity", { id });
    merged.set(id, (merged.get(id) || 0) + q);
  }
  for (const [id, q] of merged) if (q > 99) throw new ApiError(400, "bad_quantity", { id });
  const items = [...merged].map(([id, quantity]) => ({ id, quantity }));
  const customer = String(b.customer || "").trim().slice(0, 120);
  const phone = String(b.phone || "").trim().slice(0, 20);
  if (!customer) throw new ApiError(400, "customer_required");
  if (!phone) throw new ApiError(400, "phone_required");
  const delivery = String(b.delivery || "").trim();
  const address = String(b.address || "").trim().slice(0, 200);
  if (delivery && delivery !== "\u0627\u0633\u062A\u0644\u0627\u0645 \u0645\u0646 \u0627\u0644\u0645\u0643\u062A\u0628\u0629" && !address) throw new ApiError(400, "address_required");
  const addressDetails = b.addressDetails && typeof b.addressDetails === "object" ? JSON.parse(JSON.stringify(b.addressDetails)) : String(b.addressDetails || "");
  const payment = String(b.payment || "").trim();
  if (!payment) throw new ApiError(400, "payment_required");
  if (/test/i.test(payment) || b.testPaymentResult != null) throw new ApiError(400, "test_payment_not_allowed");
  if (b.libraryCardCode || b.punchReward || b.punchDiscount) {
    throw new ApiError(409, "unverifiable_discount", { reason: "library/punch programs have no server-side source" });
  }
  const privateReceiptId = env.STAGING_RECEIPTS === "1" && payOnline({ payment }) ? String(b.privateReceiptId || "") : null;
  const privateScope = receiptScope(identity, ctx?.guestId);
  if (env.STAGING_RECEIPTS === "1" && payOnline({ payment }) && !privateReceiptId) throw new ApiError(400, "missing_private_receipt");
  if (env.STAGING_RECEIPTS === "1" && b.paymentProof) throw new ApiError(400, "missing_private_receipt");
  const kind = b.kind === "borrow" ? "borrow" : "purchase";
  const giftWrap = b.giftWrap ? { note: String(b.giftWrap && b.giftWrap.note || "").slice(0, 200) } : null;
  const voucherCode = String(b.voucherCode || "").toUpperCase().trim();
  const giftCardCode = String(b.giftCardCode || "").toUpperCase().trim();
  const idem = String(b.idempotencyKey || "").trim().slice(0, 80);
  let scopedKey = null, intentHash = null;
  if (idem) {
    let scope;
    if (cid) scope = "c:" + cid;
    else {
      const guestId = String(ctx && ctx.guestId || "").trim().slice(0, 80);
      if (!guestId) throw new ApiError(401, "guest_session_required");
      scope = "g:" + guestId;
    }
    intentHash = await sha256Hex(JSON.stringify({
      items,
      customer,
      phone,
      delivery,
      address,
      addressDetails,
      payment,
      voucherCode,
      giftCardCode,
      usedPoints: Math.max(0, Math.floor(Number(b.usedPoints) || 0)),
      giftWrap,
      kind,
      privateReceiptId,
      rentalDocs: b.rentalDocs && typeof b.rentalDocs === "object" ? { customer: String(b.rentalDocs.customer || ""), guarantor: String(b.rentalDocs.guarantor || "") } : null
    }));
    scopedKey = scope + ":" + idem;
    const replay = await idemReplay(env, site, scopedKey, intentHash, cid);
    if (replay) return replay;
  }
  if (privateReceiptId) await requireReceipt(env, privateReceiptId, privateScope, ApiError);
  const lines = await resolveItems(env, site, items);
  const unknown = lines.find((l) => l.unknown || l.product?.archivedAt);
  if (unknown) throw new ApiError(409, "unknown_product", { id: unknown.id });
  const lookup = /* @__PURE__ */ __name2((id) => {
    const l = lines.find((x) => x.id === String(id));
    return l && l.product || {};
  }, "lookup");
  if (!cid && cartRequiresAccount(items, lookup)) throw new ApiError(401, "account_required");
  const rentalLines = lines.filter((l) => /استعارة|rental|borrow/i.test(String(l.type || "")) || /استعارة|rental|borrow/i.test(String(l.product && (l.product.type || l.product.category) || "")));
  let rentalDocs = null;
  if (rentalLines.length) {
    if (!cid) throw new ApiError(401, "account_required");
    const scope = rentalScope(identity);
    if (!scope) throw new ApiError(401, "auth_required");
    const docs = b.rentalDocs && typeof b.rentalDocs === "object" ? b.rentalDocs : {};
    const customerDoc = String(docs.customer || "").trim();
    const guarantorDoc = String(docs.guarantor || "").trim();
    if (!customerDoc || !guarantorDoc) throw new ApiError(400, "rental_docs_required");
    await requireRentalDoc(env, customerDoc, scope, "customer", ApiError);
    await requireRentalDoc(env, guarantorDoc, scope, "guarantor", ApiError);
    rentalDocs = { customer: customerDoc, guarantor: guarantorDoc };
  }
  const synthetic = {
    id: 0,
    customer_id: cid,
    status: STATUS_NEW,
    payload: JSON.stringify({
      accountId: cid,
      phone,
      delivery,
      voucherCode,
      giftCardCode,
      usedPoints: Math.max(0, Math.floor(Number(b.usedPoints) || 0)),
      giftWrap
    })
  };
  const allOrders = (await env.DB.prepare("SELECT id,status,payload FROM full_orders").all()).results || [];
  const t = await checkoutTotalsServer(env, site, synthetic, lines, allOrders);
  if (b.expectedTotal != null && Math.abs(Number(b.expectedTotal) - t.total) > 0.5) {
    throw new ApiError(409, "total_mismatch", { serverTotal: t.total });
  }
  if (t.used > 0 && cid) {
    const bal = await env.DB.prepare("SELECT points FROM full_customers WHERE id=?").bind(cid).first();
    if (!bal || Number(bal.points) < t.used) throw new ApiError(409, "points_insufficient");
  }
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const payload = {
    number: "ER-" + String(Date.now()).slice(-7),
    createdAt: nowIso,
    customer,
    phone,
    phoneCountryCode: String(b.phoneCountryCode || "+20"),
    secondaryPhone: String(b.secondaryPhone || ""),
    email: String(b.email || "").slice(0, 120),
    accountId: cid,
    accountUsername: null,
    guest: !cid,
    ...cid ? {} : { guestToken: crypto.randomUUID() },
    address,
    addressDetails,
    delivery,
    payment,
    paymentStatus: payOnline({ payment }) ? PAYMENT_PENDING_REVIEW : PAYMENT_COD,
    kind,
    ...privateReceiptId ? { paymentProof: "private:" + privateReceiptId, paymentProofName: "\u0625\u064A\u0635\u0627\u0644 \u0627\u062E\u062A\u0628\u0627\u0631\u064A \u0627\u0635\u0637\u0646\u0627\u0639\u064A" } : {},
    ...rentalDocs ? { rentalDocs, rentalDetails: { nationalIdPhoto: "/api/p3/rental-docs/" + rentalDocs.customer, guarantorIdPhoto: "/api/p3/rental-docs/" + rentalDocs.guarantor } } : {},
    inventoryMode: "server-v1",
    inventoryState: "committed",
    inventoryCommittedAt: nowIso,
    items: lines.map((l) => ({
      id: l.id,
      title: l.product && (l.product.title || l.product.name) || l.id,
      quantity: l.qty,
      price: l.price,
      type: l.type
    })),
    subtotal: t.subtotal,
    voucherCode: t.consumeVoucher ? voucherCode : "",
    giftCardCode: t.gift ? giftCardCode : "",
    voucherDiscount: t.parts.voucherDiscount,
    giftDiscount: t.parts.giftDiscount,
    pointDiscount: t.parts.pointDiscount,
    appliedOffers: (t.selectedOffers || []).map((s) => ({
      offerId: s.offerId,
      name: s.name,
      kind: s.kind,
      discountAmount: s.discount,
      items: s.units
    })),
    giftWrap,
    offerDiscount: t.offerDiscount,
    metroDiscount: t.metroDiscount,
    shippingBeforeMetro: t.baseShipping,
    shipping: t.shipping,
    giftWrapFee: t.giftWrapFee,
    total: t.total,
    usedPoints: t.used,
    discounts: money2(t.parts.voucherDiscount + t.parts.giftDiscount + t.parts.pointDiscount + t.offerDiscount + t.metroDiscount),
    status: STATUS_NEW,
    ...idem ? { clientOrderId: scopedKey, clientIntentHash: intentHash } : {}
  };
  const actor = cid ? "customer:" + cid : "guest";
  const tracked = lines.filter((l) => l.tracked);
  let created = null;
  for (let attempt = 0; attempt < 3 && !created; attempt++) {
    const maxRow = await env.DB.prepare("SELECT COALESCE(MAX(id),0) AS m FROM full_orders").first();
    const newId = Number(maxRow.m) + 1;
    const stmts = [];
    if (privateReceiptId) stmts.push(...receiptClaim(env, privateReceiptId, privateScope, newId, assertStmt));
    if (rentalDocs) {
      const rScope = rentalScope(identity);
      stmts.push(...rentalDocClaim(env, rentalDocs.customer, rScope, newId, assertStmt));
      stmts.push(...rentalDocClaim(env, rentalDocs.guarantor, rScope, newId, assertStmt));
    }
    stmts.push(env.DB.prepare(
      "INSERT INTO full_orders (id,status,customer_phone,payload,customer_id,order_type,total,server_subtotal,points_earned,points_redeemed,effects_applied,payment_status,transition_id) VALUES (?,?,?,?,?,?,?,?,0,0,0,?,?)"
    ).bind(newId, STATUS_NEW, phone, JSON.stringify(payload), cid, kind, t.total, t.subtotal, payload.paymentStatus, crypto.randomUUID()));
    for (const l of tracked) {
      stmts.push(env.DB.prepare("UPDATE full_inventory SET stock=stock-?,updated_at=datetime('now'),updated_by=? WHERE product_id=?").bind(l.qty, actor, l.id));
      stmts.push(assertStmt(env, "stock", "(SELECT stock FROM full_inventory WHERE product_id=?) < 0", l.id));
      stmts.push(stockLogStmt(env, l.id, -l.qty, "order_reserve", actor, "order:" + newId + ":reserve"));
    }
    stmts.push(eventStmt(env, newId, actor, "created", null, STATUS_NEW, "server checkout", "order:" + newId + ":create"));
    stmts.push(assertStmt(env, "site", "NOT EXISTS (SELECT 1 FROM full_kv WHERE key='el3rab-v2-site-data' AND value=?)", siteText));
    try {
      await runBatch(env, stmts, { stockLines: tracked, kv: { key: "el3rab-v2-site-data", expected: siteText } });
      created = await getOrder(env, newId);
    } catch (e) {
      if (e instanceof ApiError) throw e;
      const msg = String(e && e.message || "");
      if (msg.includes("UNIQUE")) {
        if (idem) {
          const replay = await idemReplay(env, site, scopedKey, intentHash, cid);
          if (replay) return replay;
        }
        continue;
      }
      throw e;
    }
  }
  if (!created) throw new ApiError(409, "order_conflict");
  return await createOrderResponse(env, site, created, lines, false, cid);
}
__name(handleCreateOrder, "handleCreateOrder");
__name2(handleCreateOrder, "handleCreateOrder");
async function handleInventoryList(env, identity) {
  await staffIdentity(env, identity, "booksPanel", "view");
  const rows = await env.DB.prepare("SELECT * FROM full_inventory ORDER BY updated_at DESC LIMIT 1000").all();
  return Response.json({ ok: true, inventory: rows.results || [] });
}
__name(handleInventoryList, "handleInventoryList");
__name2(handleInventoryList, "handleInventoryList");
async function handleInventoryUpsert(env, identity, request) {
  const b = await request.json().catch(() => ({}));
  const id = String(b.productId || b.id || "").trim();
  if (!id) throw new ApiError(400, "id_required");
  const existing = await env.DB.prepare("SELECT * FROM full_inventory WHERE product_id=?").bind(id).first();
  const newType = String(b.type || existing && existing.type || "\u0648\u0631\u0642\u064A");
  const typesToCheck = existing && existing.type !== newType ? [existing.type, newType] : [newType];
  await staffIdentity(env, identity, "booksPanel", existing ? "edit" : "create", typesToCheck);
  const actor = actorOf(identity);
  const price = moneyNumber(b.price), stock = Math.max(0, Math.floor(Number(b.stock) || 0));
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO full_inventory (product_id,sku,title,type,price,stock,updated_by) VALUES (?,?,?,?,?,?,?)
      ON CONFLICT(product_id) DO UPDATE SET sku=excluded.sku,title=excluded.title,type=excluded.type,price=excluded.price,stock=excluded.stock,updated_at=datetime('now'),updated_by=excluded.updated_by`).bind(id, String(b.sku || existing && existing.sku || ""), String(b.title || existing && existing.title || id), newType, price, stock, actor),
    ...existing ? [] : [env.DB.prepare("INSERT INTO full_inventory_log (product_id,delta,stock_after,reason,actor) VALUES (?,?,?,?,?)").bind(id, stock, stock, "upsert_create", actor)]
  ]);
  const row = await env.DB.prepare("SELECT * FROM full_inventory WHERE product_id=?").bind(id).first();
  return Response.json({ ok: true, product: row });
}
__name(handleInventoryUpsert, "handleInventoryUpsert");
__name2(handleInventoryUpsert, "handleInventoryUpsert");
async function handleInventoryAdjust(env, identity, request) {
  const b = await request.json().catch(() => ({}));
  const id = String(b.productId || b.id || "").trim();
  const delta = Math.trunc(Number(b.delta) || 0);
  if (!id || !delta) throw new ApiError(400, "bad_adjustment");
  const existing = await env.DB.prepare("SELECT * FROM full_inventory WHERE product_id=?").bind(id).first();
  if (!existing) throw new ApiError(404, "not_found");
  await staffIdentity(env, identity, "booksPanel", "edit", [existing.type]);
  const actor = actorOf(identity);
  try {
    await env.DB.batch([
      env.DB.prepare("UPDATE full_inventory SET stock=stock+?,updated_at=datetime('now'),updated_by=? WHERE product_id=?").bind(delta, actor, id),
      assertStmt(env, "stock", "(SELECT stock FROM full_inventory WHERE product_id=?) < 0", id),
      env.DB.prepare("INSERT INTO full_inventory_log (product_id,delta,stock_after,reason,actor) SELECT ?,?,stock,?,? FROM full_inventory WHERE product_id=?").bind(id, delta, String(b.reason || "manual_adjust").slice(0, 60), actor, id)
    ]);
  } catch (e) {
    if (String(e && e.message || "").includes(ASSERT)) throw new ApiError(409, "insufficient_stock");
    throw e;
  }
  const row = await env.DB.prepare("SELECT stock FROM full_inventory WHERE product_id=?").bind(id).first();
  return Response.json({ ok: true, productId: id, stock: row.stock });
}
__name(handleInventoryAdjust, "handleInventoryAdjust");
__name2(handleInventoryAdjust, "handleInventoryAdjust");
var MAX_MEDIA = 10 * 1024 * 1024;
var MIME_BY_MAGIC = [
  { mime: "image/png", bytes: [137, 80, 78, 71] },
  { mime: "image/jpeg", bytes: [255, 216, 255] },
  { mime: "image/webp", bytes: [82, 73, 70, 70] },
  { mime: "image/gif", bytes: [71, 73, 70, 56] }
];
function sniffImage(bytes) {
  for (const m of MIME_BY_MAGIC) if (m.bytes.every((b, i) => bytes[i] === b)) return m.mime;
  return null;
}
__name(sniffImage, "sniffImage");
__name2(sniffImage, "sniffImage");
async function handleMediaUpload(env, identity, request) {
  if (!identity || identity.role !== "owner") throw new ApiError(identity ? 403 : 401, identity ? "owner_only" : "auth_required");
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.length) throw new ApiError(400, "empty");
  if (bytes.length > MAX_MEDIA) throw new ApiError(413, "too_large");
  const mime = sniffImage(bytes);
  if (!mime) throw new ApiError(415, "unsupported_type");
  const id = crypto.randomUUID().replace(/-/g, "");
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  await env.DB.prepare("INSERT INTO full_media (id,name,mime,size,data,uploaded_by) VALUES (?,?,?,?,unhex(?),?)").bind(id, String(request.headers.get("x-name") || "image").slice(0, 120), mime, bytes.length, hex, actorOf(identity)).run();
  return Response.json({ ok: true, id, url: "/api/p3/media/" + id, mime, size: bytes.length });
}
__name(handleMediaUpload, "handleMediaUpload");
__name2(handleMediaUpload, "handleMediaUpload");
async function handleMediaGet(env, id) {
  const row = await env.DB.prepare("SELECT mime, hex(data) AS hexdata, size FROM full_media WHERE id=?").bind(id).first();
  if (!row) throw new ApiError(404, "not_found");
  const hex = row.hexdata || "";
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  return new Response(bytes, { headers: { "content-type": row.mime, "content-length": String(row.size), "cache-control": "public, max-age=31536000, immutable" } });
}
__name(handleMediaGet, "handleMediaGet");
__name2(handleMediaGet, "handleMediaGet");
async function handleMediaDelete(env, identity, id) {
  if (!identity || identity.role !== "owner") throw new ApiError(identity ? 403 : 401, identity ? "owner_only" : "auth_required");
  await env.DB.prepare("DELETE FROM full_media WHERE id=?").bind(id).run();
  return Response.json({ ok: true });
}
__name(handleMediaDelete, "handleMediaDelete");
__name2(handleMediaDelete, "handleMediaDelete");
var FULL_FILE_PREFIX = "full-file:";
var FULL_FILE_MAX_BYTES = 25 * 1024 * 1024;
var DIGITAL_POSITIVE = /* @__PURE__ */ new Set(["\u062A\u0645 \u0627\u0644\u062A\u0623\u0643\u064A\u062F", "\u062C\u0627\u0631\u064A \u0627\u0644\u0634\u062D\u0646", "\u062A\u0645 \u0627\u0644\u062A\u0633\u0644\u064A\u0645", "\u0645\u0643\u062A\u0645\u0644"]);
var DIGITAL_APPROVED = /* @__PURE__ */ new Set([PAYMENT_APPROVED_BY_ADMIN, "\u062A\u0645 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062F\u0641\u0639"]);
function digitalReleased(payload) {
  const online = String(payload?.payment || "") !== "\u0627\u0644\u062F\u0641\u0639 \u0639\u0646\u062F \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645";
  if (!online) return false;
  const verified = Boolean(payload?.paymentVerifiedAt) || DIGITAL_APPROVED.has(String(payload?.paymentStatus || ""));
  return verified && DIGITAL_POSITIVE.has(String(payload?.status || "")) && !payload?.paymentRejectedAt;
}
__name(digitalReleased, "digitalReleased");
__name2(digitalReleased, "digitalReleased");
async function handleBookFullUpload(env, identity, productId, request) {
  if (!env.BOOKS) throw new ApiError(501, "storage_not_configured");
  const site = await siteData(env);
  const products = Array.isArray(site.products) ? site.products : [];
  const product = products.find((p) => String(p.id) === String(productId));
  if (!product) throw new ApiError(404, "not_found");
  const kind = String(new URL(request.url).searchParams.get("kind") || "pdf");
  if (!["pdf", "audio"].includes(kind)) throw new ApiError(400, "bad_kind");
  await staffIdentity(env, identity, "booksPanel", "edit", [componentOfType(product.type)]);
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.length) throw new ApiError(400, "empty_file");
  if (bytes.length > FULL_FILE_MAX_BYTES) throw new ApiError(413, "file_too_large", { maxMb: Math.round(FULL_FILE_MAX_BYTES / 1048576) });
  if (kind === "pdf" && String.fromCharCode.apply(null, bytes.slice(0, 5)) !== "%PDF-") throw new ApiError(400, "not_a_pdf");
  const key = FULL_FILE_PREFIX + kind + ":" + productId;
  const mime = kind === "pdf" ? "application/pdf" : "audio/mpeg";
  await env.BOOKS.put(key, bytes, { metadata: { mime, size: bytes.length, uploadedAt: (/* @__PURE__ */ new Date()).toISOString(), kind } });
  const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
  if (!row) throw new ApiError(409, "commerce_missing");
  const fresh = JSON.parse(row.value);
  const freshProducts = Array.isArray(fresh.products) ? fresh.products : [];
  const target = freshProducts.find((p) => String(p.id) === String(productId));
  if (!target) throw new ApiError(404, "not_found");
  const url = "/api/p3/owned-digital/" + encodeURIComponent(productId) + (kind === "audio" ? "?kind=audio" : "");
  if (kind === "pdf") target.fullPdfSource = url;
  else target.fullAudioSource = url;
  const newText = JSON.stringify(fresh);
  const changed = await env.DB.prepare("UPDATE full_kv SET value=?, updated_at=datetime('now') WHERE key='el3rab-v2-site-data' AND value=?").bind(newText, row.value).run();
  if (!changed.meta || !changed.meta.changes) throw new ApiError(409, "catalog_conflict");
  return Response.json({ ok: true, productId, kind, size: bytes.length, url });
}
__name(handleBookFullUpload, "handleBookFullUpload");
__name2(handleBookFullUpload, "handleBookFullUpload");
async function handleReadingInfo(env, identity, productId, request) {
  if (!env.BOOKS) throw new ApiError(501, "storage_not_configured");
  if (!identity || identity.role !== "customer") throw new ApiError(401, "auth_required");
  const cid = String(identity.customerId || "");
  if (!cid) throw new ApiError(401, "auth_required");
  const rows = await env.DB.prepare("SELECT * FROM full_orders WHERE customer_id=? ORDER BY id DESC LIMIT 200").bind(cid).all();
  let allowed = false;
  for (const row of rows.results || []) {
    let payload;
    try {
      payload = JSON.parse(row.payload || "{}");
    } catch {
      continue;
    }
    const items = Array.isArray(payload.items) ? payload.items : [];
    if (!items.some((it) => String(it.id) === String(productId))) continue;
    if (!digitalReleased(payload)) continue;
    allowed = true;
    break;
  }
  if (!allowed) throw new ApiError(403, "not_entitled");
  const raw = await env.BOOKS.get("full-file:readflag:" + productId);
  let info = null;
  if (raw) {
    try {
      info = JSON.parse(raw);
    } catch {
      info = {};
    }
  }
  const pagesRaw = await env.BOOKS.get("pagesflag:" + productId);
  let pages = 0;
  if (pagesRaw) {
    try {
      pages = Number(JSON.parse(pagesRaw).n) || 0;
    } catch {
      pages = 0;
    }
  }
  return Response.json({
    ok: true,
    optimized: Boolean(raw),
    pages,
    originalBytes: info && Number(info.o) ? Number(info.o) : null,
    readingBytes: info && Number(info.r) ? Number(info.r) : null,
    originalUrl: "/api/p3/owned-digital/" + encodeURIComponent(productId) + "?kind=original"
  });
}
__name(handleReadingInfo, "handleReadingInfo");
__name2(handleReadingInfo, "handleReadingInfo");
function booksStore(env) {
  return String(env.STORAGE_MODE || "") === "r2" && env.BOOKS_R2 ? env.BOOKS_R2 : env.BOOKS;
}
__name(booksStore, "booksStore");
__name2(booksStore, "booksStore");
async function storeGet(env, key, type) {
  const store = booksStore(env);
  if (!store) return null;
  const value = await store.get(key, type);
  if (value === null || value === void 0) return null;
  if (type === "arrayBuffer" && value && typeof value !== "object") return null;
  if (type === "arrayBuffer" && value && value.body && typeof value.arrayBuffer === "function") return await value.arrayBuffer();
  return value;
}
__name(storeGet, "storeGet");
__name2(storeGet, "storeGet");
function b64FromBuffer(buf) {
  const bytes = new Uint8Array(buf);
  let out4 = "";
  const chunk = 32768;
  for (let i = 0; i < bytes.length; i += chunk) {
    out4 += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(out4);
}
__name(b64FromBuffer, "b64FromBuffer");
__name2(b64FromBuffer, "b64FromBuffer");
function bufferFromB64(b642) {
  const raw = atob(b642);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes.buffer;
}
__name(bufferFromB64, "bufferFromB64");
__name2(bufferFromB64, "bufferFromB64");
async function readPackedPage(env, productId, pageNo) {
  if (String(env.BOOKS_PACK || "") !== "1") return null;
  let pack = null;
  try {
    pack = await storeGet(env, "pack:" + productId, "json");
  } catch {
    pack = null;
  }
  if (!pack || !Array.isArray(pack.p)) return null;
  const one = pack.p[Math.trunc(pageNo) - 1];
  if (!one) return null;
  try {
    return bufferFromB64(one);
  } catch {
    return null;
  }
}
__name(readPackedPage, "readPackedPage");
__name2(readPackedPage, "readPackedPage");
async function packBookPages(env, productId, dryRun) {
  if (!env.BOOKS) throw new ApiError(501, "storage_not_configured");
  const pagesRaw = await env.BOOKS.get("pagesflag:" + productId);
  let n = 0;
  if (pagesRaw) {
    try {
      n = Number(JSON.parse(pagesRaw).n) || 0;
    } catch {
      n = 0;
    }
  }
  if (!n) throw new ApiError(404, "no_pages");
  const pages = [];
  let bytes = 0;
  for (let i = 1; i <= n; i++) {
    const buf = await env.BOOKS.get("page:" + productId + ":" + i, "arrayBuffer");
    if (!buf) throw new ApiError(409, "page_missing:" + i);
    bytes += buf.byteLength || 0;
    pages.push(b64FromBuffer(buf));
  }
  const payload = JSON.stringify({ v: 1, n, bytes, at: (/* @__PURE__ */ new Date()).toISOString(), p: pages });
  if (!dryRun) {
    if (String(env.BOOKS_PACK || "") !== "1") throw new ApiError(409, "pack_disabled");
    await env.BOOKS.put("pack:" + productId, payload);
  }
  return { pages: n, rawBytes: bytes, packedBytes: payload.length, wrote: !dryRun };
}
__name(packBookPages, "packBookPages");
__name2(packBookPages, "packBookPages");
async function handleOwnedDigital(env, identity, productId, request) {
  if (!env.BOOKS) throw new ApiError(501, "storage_not_configured");
  if (!identity || identity.role !== "customer") throw new ApiError(401, "auth_required");
  const cid = String(identity.customerId || "");
  if (!cid) throw new ApiError(401, "auth_required");
  const kind = String(new URL(request.url).searchParams.get("kind") || "pdf");
  if (!["pdf", "audio", "original"].includes(kind)) throw new ApiError(400, "bad_kind");
  const rows = await env.DB.prepare("SELECT * FROM full_orders WHERE customer_id=? ORDER BY id DESC LIMIT 200").bind(cid).all();
  let allowed = false;
  for (const row of rows.results || []) {
    let payload;
    try {
      payload = JSON.parse(row.payload || "{}");
    } catch {
      continue;
    }
    const items = Array.isArray(payload.items) ? payload.items : [];
    if (!items.some((it) => String(it.id) === String(productId))) continue;
    if (!digitalReleased(payload)) continue;
    allowed = true;
    break;
  }
  if (!allowed) throw new ApiError(403, "not_entitled");
  const pageNo = Number(new URL(request.url).searchParams.get("page") || 0);
  if (Number.isFinite(pageNo) && pageNo > 0) {
    const packed = await readPackedPage(env, productId, pageNo);
    if (packed) return new Response(packed, { status: 200, headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=600", "x-content-type-options": "nosniff", "x-raf-source": "packed" } });
    const img = await storeGet(env, "page:" + productId + ":" + Math.trunc(pageNo), "arrayBuffer");
    if (!img) throw new ApiError(404, "page_missing");
    return new Response(img, {
      status: 200,
      headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=600", "x-content-type-options": "nosniff" }
    });
  }
  const wantOriginal = kind === "original";
  const key = FULL_FILE_PREFIX + (wantOriginal ? "pdf" : kind) + ":" + productId;
  let servedKey = key;
  if (kind === "pdf" && !wantOriginal) {
    const flag = await env.BOOKS.get("full-file:readflag:" + productId);
    if (flag) servedKey = "full-file:read:" + productId;
  }
  const entry = await env.BOOKS.getWithMetadata(servedKey, "arrayBuffer");
  if (!entry || !entry.value) throw new ApiError(404, "file_missing");
  const mime = entry.metadata && entry.metadata.mime || (kind === "pdf" ? "application/pdf" : "application/octet-stream");
  const buf = entry.value;
  const size = buf.byteLength || 0;
  const uploadedAt = entry.metadata && entry.metadata.uploadedAt || "2026-01-01T00:00:00.000Z";
  const etag = '"' + productId + "-" + size + "-" + String(uploadedAt).replace(/[^0-9]/g, "").slice(0, 14) + '"';
  const base = {
    "content-type": mime,
    "cache-control": "private, no-cache",
    "x-content-type-options": "nosniff",
    "accept-ranges": "bytes",
    "etag": etag,
    "last-modified": new Date(uploadedAt).toUTCString()
  };
  if (wantOriginal) base["content-disposition"] = 'attachment; filename="' + productId + '.pdf"';
  const range = servedKey === key ? String(request.headers.get("range") || "").trim() : "";
  const m = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (m && size && !(m[1] === "" && m[2] === "")) {
    let start, end;
    if (m[1] === "") {
      const tail = Number(m[2]);
      start = Math.max(0, size - tail);
      end = size - 1;
    } else {
      start = Number(m[1]);
      end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
    }
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) {
      return new Response(null, { status: 416, headers: { ...base, "content-range": "bytes */" + size, "content-length": "0" } });
    }
    const part = buf.slice(start, end + 1);
    return new Response(part, { status: 206, headers: { ...base, "content-length": String(part.byteLength), "content-range": "bytes " + start + "-" + end + "/" + size } });
  }
  return new Response(buf, { status: 200, headers: { ...base, "content-length": String(size) } });
}
__name(handleOwnedDigital, "handleOwnedDigital");
__name2(handleOwnedDigital, "handleOwnedDigital");
async function handlePhase3(request, env, ctx = {}) {
  const url = new URL(request.url);
  const p = url.pathname;
  if (!p.startsWith("/api/p3/")) return null;
  try {
    const identity = ctx.identity !== void 0 ? ctx.identity : await resolveIdentity(request, env);
    if (p === "/api/p3/rental-docs" || p.startsWith("/api/p3/rental-docs/")) return await handleRentalDoc(request, env, ctx, { ApiError, assertStmt, authorizeOrder: /* @__PURE__ */ __name2(async (id) => {
      const order = await getOrder(env, id);
      const site = await siteData(env);
      const lines = await resolveItems(env, site, itemsOf(order));
      await staffIdentity(env, ctx.identity, "ordersPanel", "view", componentsOf(lines));
    }, "authorizeOrder") });
    if (p === "/api/p3/private-receipts" || p.startsWith("/api/p3/private-receipts/")) return await handleReceipt(request, env, ctx, { ApiError, assertStmt, authorizeOrder: /* @__PURE__ */ __name2(async (id) => {
      const order = await getOrder(env, id);
      const site = await siteData(env);
      const lines = await resolveItems(env, site, itemsOf(order));
      await staffIdentity(env, identity, "ordersPanel", "view", componentsOf(lines));
    }, "authorizeOrder") });
    let ffd = p.match(/^\/api\/p3\/books\/([\w-]{1,120})\/full-file$/);
    if (ffd && request.method === "POST") return await handleBookFullUpload(env, identity, ffd[1], request);
    ffd = p.match(/^\/api\/p3\/owned-digital\/([\w-]{1,120})$/);
    if (ffd && request.method === "GET") return await handleOwnedDigital(env, identity, ffd[1], request);
    ffd = p.match(/^\/api\/p3\/books\/([\w-]{1,120})\/pack-pages$/);
    if (ffd && request.method === "POST") {
      const who = await resolveIdentity(request, env);
      if (!who || !["owner", "employee"].includes(who.role)) throw new ApiError(403, "staff_only");
      const dryRun = String(new URL(request.url).searchParams.get("dry") || "1") !== "0";
      return Response.json({ ok: true, ...await packBookPages(env, ffd[1], dryRun) });
    }
    ffd = p.match(/^\/api\/p3\/books\/([\w-]{1,120})\/reading-info$/);
    if (ffd && request.method === "GET") return await handleReadingInfo(env, identity, ffd[1], request);
    if (p === "/api/p3/catalog/command" && request.method === "POST") return await handleCatalog(request, env, identity, { ApiError, staffIdentity, componentOfType, assertStmt, stockLogStmt });
    if (p === "/api/p3/ping") return Response.json({ ok: true, phase: 3, version: 3 });
    if (p === "/api/p3/checkout-session" && request.method === "GET") return await handleCheckoutSession(env, request);
    if (p === "/api/p3/orders" && request.method === "GET") return await handleListOrders(env, identity, url);
    if (p === "/api/p3/orders" && request.method === "POST") return await handleCreateOrder(env, identity, request, ctx);
    if (p === "/api/p3/my/orders" && request.method === "GET") return await handleMyOrders(env, identity);
    if (p === "/api/p3/addresses") return await handleAddresses(request, env, identity);
    let m = p.match(/^\/api\/p3\/orders\/(\d+)$/);
    if (m && request.method === "GET") return await handleGetOrder(env, identity, m[1], url);
    m = p.match(/^\/api\/p3\/orders\/(\d+)\/status$/);
    if (m && request.method === "POST") return await handleOrderStatus(env, identity, m[1], request);
    m = p.match(/^\/api\/p3\/orders\/(\d+)\/payment-review$/);
    if (m && request.method === "POST") return await handlePaymentReview(env, identity, m[1], request);
    m = p.match(/^\/api\/p3\/orders\/(\d+)\/payment-resubmit$/);
    if (m && request.method === "POST") return await handlePaymentResubmit(env, identity, m[1], request, ctx);
    if (p === "/api/p3/inventory" && request.method === "GET") return await handleInventoryList(env, identity);
    if (p === "/api/p3/inventory/upsert" && request.method === "POST") return await handleInventoryUpsert(env, identity, request);
    if (p === "/api/p3/inventory/adjust" && request.method === "POST") return await handleInventoryAdjust(env, identity, request);
    if (p === "/api/p3/media" && request.method === "POST") return await handleMediaUpload(env, identity, request);
    m = p.match(/^\/api\/p3\/media\/([A-Za-z0-9_-]+)$/);
    if (m && request.method === "GET") return await handleMediaGet(env, m[1]);
    if (m && request.method === "DELETE") return await handleMediaDelete(env, identity, m[1]);
    return Response.json({ ok: false, error: "not_found" }, { status: 404 });
  } catch (e) {
    if (e instanceof ApiError) return Response.json({ ok: false, error: e.error, ...e.extra ? { detail: e.extra } : {} }, { status: e.status });
    return Response.json({ ok: false, error: "internal" }, { status: 500 });
  }
}
__name(handlePhase3, "handlePhase3");
__name2(handlePhase3, "handlePhase3");
var _internals = {
  employeeAllows,
  normalizeMatrix,
  resolveIdentity,
  componentOfType,
  productDiscountValue,
  productPrice,
  cartCharge,
  checkoutTotalsServer,
  earnedPointsFor,
  discountsCalculate,
  shippingFor,
  rentalSettlement,
  lateFine,
  normalizeTiers,
  payOnline,
  payVerified,
  payCanApprove,
  payServerApproved,
  statusListFor,
  validateTransition,
  sniffImage,
  requiresAccountForProduct,
  cartRequiresAccount,
  invoiceOf,
  customerOrderView,
  guestOrderView,
  staffOrderView,
  PAYMENT_APPROVED_BY_ADMIN,
  PAYMENT_REJECTED_RECEIPT,
  PAYMENT_PENDING_REVIEW,
  POSITIVE,
  CANCEL,
  STATUS
};
var TABLE = "full_bargains";
var OPEN = ["pending", "countered"];
var MAX_OPEN_MS = 14 * 864e5;
var schemaReady = false;
async function ensureSchema3(env) {
  if (schemaReady) return;
  const statements = [
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ${TABLE} (
      id TEXT PRIMARY KEY, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      product_id TEXT NOT NULL, product_title TEXT,
      list_price REAL NOT NULL, offer_price REAL NOT NULL, points INTEGER NOT NULL DEFAULT 0,
      note TEXT, customer_id TEXT, customer_name TEXT, phone TEXT, client_hash TEXT,
      status TEXT NOT NULL,
      counter_price REAL, counter_points INTEGER, counter_note TEXT, counter_items TEXT,
      agreed_price REAL, agreed_points INTEGER, agreed_items TEXT, voucher_code TEXT,
      messages TEXT, decided_at TEXT)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS full_bargains_client ON ${TABLE} (client_hash, created_at)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS full_bargains_status ON ${TABLE} (status, created_at)`)
  ];
  for (const statement of statements) await statement.run();
  for (const column of ["counter_discount REAL", "counter_extra_mode TEXT"]) {
    try {
      await env.DB.prepare(`ALTER TABLE ${TABLE} ADD COLUMN ${column}`).run();
    } catch (_) {
    }
  }
  schemaReady = true;
}
__name(ensureSchema3, "ensureSchema3");
__name2(ensureSchema3, "ensureSchema");
function fail(status, error, message, extra) {
  return Response.json({ ok: false, error, message, ...extra || {} }, { status, headers: { "cache-control": "no-store" } });
}
__name(fail, "fail");
__name2(fail, "fail");
function ok(body2) {
  return Response.json({ ok: true, ...body2 }, { headers: { "cache-control": "no-store" } });
}
__name(ok, "ok");
__name2(ok, "ok");
function parse(text, fallback) {
  try {
    const value = JSON.parse(text || "");
    return value == null ? fallback : value;
  } catch {
    return fallback;
  }
}
__name(parse, "parse");
__name2(parse, "parse");
function money(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}
__name(money, "money");
__name2(money, "money");
function dayFromNow(days) {
  return new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
}
__name(dayFromNow, "dayFromNow");
__name2(dayFromNow, "dayFromNow");
function iso() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
__name(iso, "iso");
__name2(iso, "iso");
async function sha256hex(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
__name(sha256hex, "sha256hex");
__name2(sha256hex, "sha256hex");
async function rateLimit(env, key, limit, windowSec) {
  try {
    const now = Math.floor(Date.now() / 1e3);
    const row = await env.DB.prepare("SELECT hits,reset_at FROM full_ratelimit WHERE k=?").bind(key).first();
    if (!row || Number(row.reset_at) <= now) {
      await env.DB.prepare("INSERT INTO full_ratelimit (k,hits,reset_at) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET hits=1,reset_at=?").bind(key, 1, now + windowSec, now + windowSec).run();
      return { limited: false };
    }
    const count = Number(row.hits) + 1;
    await env.DB.prepare("UPDATE full_ratelimit SET hits=? WHERE k=?").bind(count, key).run();
    return { limited: count > limit };
  } catch {
    return { limited: false };
  }
}
__name(rateLimit, "rateLimit");
__name2(rateLimit, "rateLimit");
async function siteRow(env) {
  const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
  if (!row) return null;
  const site = parse(row.value, null);
  return site ? { site, text: row.value } : null;
}
__name(siteRow, "siteRow");
__name2(siteRow, "siteRow");
function productOf(site, id) {
  const list = Array.isArray(site?.products) ? site.products : [];
  return list.find((p) => String(p.id) === String(id)) || null;
}
__name(productOf, "productOf");
__name2(productOf, "productOf");
function displayPrice(site, product) {
  if (!product) return 0;
  try {
    return Math.max(0, Math.round(_internals.productPrice(product, site)));
  } catch {
    return Math.max(0, Math.round(Number(product.price) || 0));
  }
}
__name(displayPrice, "displayPrice");
__name2(displayPrice, "displayPrice");
function publicOffer(row, extra) {
  return {
    id: row.id,
    productId: row.product_id,
    productTitle: row.product_title || "",
    listPrice: Number(row.list_price) || 0,
    offerPrice: Number(row.offer_price) || 0,
    points: Number(row.points) || 0,
    note: row.note || "",
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    counter: row.counter_price == null ? null : {
      price: Number(row.counter_price) || 0,
      discount: Number(row.counter_discount) || 0,
      extraMode: row.counter_extra_mode === "customer" ? "customer" : "admin",
      points: Number(row.counter_points) || 0,
      note: row.counter_note || "",
      items: parse(row.counter_items, [])
    },
    agreed: row.agreed_price == null ? null : {
      price: Number(row.agreed_price) || 0,
      points: Number(row.agreed_points) || 0,
      items: parse(row.agreed_items, []),
      voucherCode: row.voucher_code || ""
    },
    messages: parse(row.messages, []),
    ...extra || {}
  };
}
__name(publicOffer, "publicOffer");
__name2(publicOffer, "publicOffer");
function voucherOf(site, code) {
  const list = site?.commerce && Array.isArray(site.commerce.vouchers) ? site.commerce.vouchers : [];
  return list.find((v) => String(v.code || "").toUpperCase() === String(code || "").toUpperCase()) || null;
}
__name(voucherOf, "voucherOf");
__name2(voucherOf, "voucherOf");
function newCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return "FSAL-" + [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
}
__name(newCode, "newCode");
__name2(newCode, "newCode");
async function issueVoucher(env, row, items, agreedPrice) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const current = await siteRow(env);
    if (!current) return { error: "commerce_missing" };
    const site = current.site;
    const eligible = items.reduce((sum, item) => sum + displayPrice(site, productOf(site, item.id) || {}), 0);
    const amount = money(eligible - agreedPrice);
    if (!(amount > 0)) return { voucher: null };
    const voucher = {
      code: newCode(),
      type: "amount",
      value: amount,
      remaining: 1,
      usageCount: 0,
      usedBy: [],
      active: true,
      expiry: dayFromNow(30),
      ...row.customer_id ? { accountId: row.customer_id } : {},
      productIds: items.map((item) => String(item.id)),
      note: ("\u0641\u0635\u0627\u0644 \xB7 " + String(row.product_title || "")).slice(0, 80),
      source: "bargain:" + row.id,
      createdAt: iso()
    };
    site.commerce = site.commerce || {};
    site.commerce.vouchers = [...site.commerce.vouchers || [], voucher];
    const changed = await env.DB.prepare("UPDATE full_kv SET value=?,updated_at=datetime('now') WHERE key='el3rab-v2-site-data' AND value=?").bind(JSON.stringify(site), current.text).run();
    if (changed.meta && changed.meta.changes) return { voucher };
  }
  return { error: "commerce_changed" };
}
__name(issueVoucher, "issueVoucher");
__name2(issueVoucher, "issueVoucher");
async function agree(env, row, price, points, items, actor) {
  const issued = await issueVoucher(env, row, items, price);
  if (issued.error) return { error: issued.error };
  const now = iso();
  const messages = [...parse(row.messages, []), { by: actor, at: now, kind: "agreed", price: money(price), points: Number(points) || 0, items }];
  await env.DB.prepare(`UPDATE ${TABLE} SET status='agreed', agreed_price=?, agreed_points=?, agreed_items=?, voucher_code=?, messages=?, decided_at=?, updated_at=? WHERE id=? AND status IN ('pending','countered')`).bind(money(price), Number(points) || 0, JSON.stringify(items), issued.voucher ? issued.voucher.code : "", JSON.stringify(messages), now, now, row.id).run();
  const fresh = await env.DB.prepare(`SELECT * FROM ${TABLE} WHERE id=?`).bind(row.id).first();
  if (!fresh || fresh.status !== "agreed") return { error: "closed" };
  return { row: fresh, voucher: issued.voucher };
}
__name(agree, "agree");
__name2(agree, "agree");
function itemsFor(site, ids) {
  return ids.map((id) => {
    const product = productOf(site, id);
    return { id: String(id), title: String(product?.title || id).slice(0, 200), price: displayPrice(site, product || {}) };
  });
}
__name(itemsFor, "itemsFor");
__name2(itemsFor, "itemsFor");
var RULES_KEY = "raf-bargain-rules-p148";
var RULES_DEF = { autoAcceptMinPct: 0, counterHours: 0, quick: [] };
async function readRules(env) {
  try {
    const r = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(RULES_KEY).first();
    const v = r ? parse(r.value, null) : null;
    if (!v || typeof v !== "object") return { ...RULES_DEF };
    return { autoAcceptMinPct: Math.max(0, Math.min(100, Number(v.autoAcceptMinPct) || 0)), counterHours: Math.max(0, Math.min(720, Number(v.counterHours) || 0)), quick: Array.isArray(v.quick) ? v.quick.map((x) => String(x).slice(0, 200)).filter(Boolean).slice(0, 12) : [] };
  } catch (_) {
    return { ...RULES_DEF };
  }
}
__name(readRules, "readRules");
__name2(readRules, "readRules");
async function rulesHandler(request, env, identity) {
  const staff = ["owner", "employee"].includes(identity?.role);
  if (!staff) return fail(403, "forbidden", "\u0645\u0634 \u0645\u0633\u0645\u0648\u062D.");
  if (request.method === "GET") return ok({ rules: await readRules(env) });
  if (identity.role !== "owner") return fail(403, "forbidden", "\u0627\u0644\u0645\u0627\u0644\u0643 \u0641\u0642\u0637 \u064A\u063A\u064A\u0651\u0631 \u0627\u0644\u0642\u0648\u0627\u0639\u062F.");
  const body2 = await request.json().catch(() => null);
  if (!body2) return fail(400, "bad_request", "\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0646\u0627\u0642\u0635\u0629.");
  const rules = {
    autoAcceptMinPct: Math.max(0, Math.min(100, Math.floor(Number(body2.autoAcceptMinPct) || 0))),
    counterHours: Math.max(0, Math.min(720, Math.floor(Number(body2.counterHours) || 0))),
    quick: (Array.isArray(body2.quick) ? body2.quick : []).map((x) => String(x).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 200)).filter(Boolean).slice(0, 12)
  };
  await env.DB.prepare("INSERT INTO full_kv(key,value,updated_at) VALUES(?,?,datetime('now')) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").bind(RULES_KEY, JSON.stringify(rules)).run();
  return ok({ rules });
}
__name(rulesHandler, "rulesHandler");
__name2(rulesHandler, "rulesHandler");
async function createOffer(request, env, identity) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rl = await rateLimit(env, "bargain:" + ip, 20, 3600);
  if (rl.limited) return fail(429, "too_many", "\u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A \u0628\u0639\u062F \u0634\u0648\u064A\u0629.");
  const body2 = await request.json().catch(() => null);
  if (!body2) return fail(400, "bad_request", "\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0646\u0627\u0642\u0635\u0629.");
  const clientToken = String(body2.clientToken || "").trim();
  if (clientToken.length < 12 || clientToken.length > 120) return fail(400, "bad_client", "\u062D\u062F\u0651\u062B \u0627\u0644\u0635\u0641\u062D\u0629 \u0648\u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A.");
  const productId = String(body2.productId || "").trim().slice(0, 200);
  const offer = money(body2.offerPrice);
  const points = Math.max(0, Math.min(1e6, Math.floor(Number(body2.points) || 0)));
  const name = String(body2.name || "").trim().slice(0, 80);
  const phone = String(body2.phone || "").replace(/\D/g, "").slice(0, 11);
  const note = String(body2.note || "").trim().slice(0, 400);
  if (name.length < 2) return fail(400, "name", "\u0627\u0643\u062A\u0628 \u0627\u0633\u0645\u0643.");
  if (!/^01\d{9}$/.test(phone)) return fail(400, "phone", "\u0627\u0643\u062A\u0628 \u0631\u0642\u0645 \u0645\u0648\u0628\u0627\u064A\u0644 \u0645\u0635\u0631\u064A \u0635\u062D\u064A\u062D (11 \u0631\u0642\u0645 \u064A\u0628\u062F\u0623 \u0628\u0640 01).");
  const current = await siteRow(env);
  if (!current) return fail(409, "commerce_missing", "\u0627\u0644\u0645\u0648\u0642\u0639 \u0645\u0634 \u062C\u0627\u0647\u0632\u060C \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A.");
  const site = current.site;
  const product = productOf(site, productId);
  if (!product || product.archivedAt || product.cartOnly) return fail(404, "product", "\u0627\u0644\u0643\u062A\u0627\u0628 \u0645\u0634 \u0645\u062A\u0627\u062D \u0644\u0644\u0641\u0635\u0627\u0644.");
  const list = displayPrice(site, product);
  if (!(offer > 0)) return fail(400, "price", "\u0627\u0643\u062A\u0628 \u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u0644\u064A \u0639\u0627\u064A\u0632 \u062A\u062F\u0641\u0639\u0647.");
  if (offer >= list) return fail(400, "price_high", "\u0633\u0639\u0631\u0643 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0623\u0642\u0644 \u0645\u0646 \u0633\u0639\u0631 \u0627\u0644\u0643\u062A\u0627\u0628 (" + list + " \u062C.\u0645).");
  const hash = await sha256hex(clientToken);
  const customerId = identity?.role === "customer" ? identity.customerId : null;
  const existing = await env.DB.prepare(`SELECT * FROM ${TABLE} WHERE product_id=? AND status IN ('pending','countered') AND (client_hash=? OR (customer_id IS NOT NULL AND customer_id=?)) ORDER BY created_at DESC LIMIT 1`).bind(productId, hash, customerId || "").first();
  if (existing) return fail(409, "already_open", "\u0639\u0646\u062F\u0643 \u0637\u0644\u0628 \u0641\u0635\u0627\u0644 \u0645\u0641\u062A\u0648\u062D \u0639\u0644\u0649 \u0627\u0644\u0643\u062A\u0627\u0628 \u062F\u0647.", { offer: publicOffer(existing) });
  const now = iso();
  const row = {
    id: "brg-" + crypto.randomUUID(),
    created_at: now,
    updated_at: now,
    product_id: productId,
    product_title: String(product.title || "").slice(0, 200),
    list_price: list,
    offer_price: offer,
    points,
    note,
    customer_id: customerId,
    customer_name: name,
    phone,
    client_hash: hash,
    status: "pending",
    messages: JSON.stringify([{ by: "customer", at: now, kind: "offer", price: offer, points, note }])
  };
  await env.DB.prepare(`INSERT INTO ${TABLE} (id,created_at,updated_at,product_id,product_title,list_price,offer_price,points,note,customer_id,customer_name,phone,client_hash,status,messages)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(row.id, row.created_at, row.updated_at, row.product_id, row.product_title, row.list_price, row.offer_price, row.points, row.note, row.customer_id, row.customer_name, row.phone, row.client_hash, row.status, row.messages).run();
  const rules = await readRules(env);
  if (rules.autoAcceptMinPct > 0 && offer >= list * rules.autoAcceptMinPct / 100) {
    const auto = await agree(env, row, offer, points, itemsFor(site, [row.product_id]), "auto");
    if (!auto.error) {
      const o = publicOffer(auto.row);
      if (auto.voucher) {
        o.voucher = auto.voucher;
        o.voucherRemaining = Number(auto.voucher.remaining) || 0;
      }
      return ok({ offer: o, auto: true });
    }
  }
  return ok({ offer: publicOffer(row) });
}
__name(createOffer, "createOffer");
__name2(createOffer, "createOffer");
async function listMine(request, env, identity) {
  const url = new URL(request.url);
  const token = String(url.searchParams.get("token") || "").trim();
  const customerId = identity?.role === "customer" ? identity.customerId : null;
  if (token.length < 12 && !customerId) return fail(400, "bad_client", "\u062D\u062F\u0651\u062B \u0627\u0644\u0635\u0641\u062D\u0629 \u0648\u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A.");
  const hash = token.length >= 12 ? await sha256hex(token) : "";
  const rows = (await env.DB.prepare(`SELECT * FROM ${TABLE} WHERE (client_hash=? AND ?<>'') OR (customer_id IS NOT NULL AND customer_id=?) ORDER BY created_at DESC LIMIT 40`).bind(hash, hash, customerId || "").all()).results;
  const current = await siteRow(env);
  const site = current?.site || {};
  const offers = rows.map((row) => {
    const offer = publicOffer(row);
    if (offer.agreed && offer.agreed.voucherCode) {
      const voucher = voucherOf(site, offer.agreed.voucherCode);
      if (voucher) {
        offer.voucher = voucher;
        offer.voucherRemaining = Number(voucher.remaining) || 0;
      }
    }
    return offer;
  });
  return ok({ offers });
}
__name(listMine, "listMine");
__name2(listMine, "listMine");
async function listStaff(request, env, identity) {
  if (!["owner", "employee"].includes(identity?.role)) return fail(403, "forbidden", "\u0645\u0634 \u0645\u0633\u0645\u0648\u062D.");
  const rows = (await env.DB.prepare(`SELECT * FROM ${TABLE} ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'countered' THEN 1 WHEN 'agreed' THEN 2 ELSE 3 END, created_at DESC LIMIT 150`).all()).results;
  const current = await siteRow(env);
  const site = current?.site || {};
  const offers = rows.map((row) => {
    const offer = publicOffer(row, { customerName: row.customer_name || "", phone: row.phone || "", customerId: row.customer_id || "" });
    if (offer.agreed && offer.agreed.voucherCode) {
      const voucher = voucherOf(site, offer.agreed.voucherCode);
      offer.voucherRemaining = voucher ? Number(voucher.remaining) || 0 : 0;
    }
    return offer;
  });
  return ok({ offers });
}
__name(listStaff, "listStaff");
__name2(listStaff, "listStaff");
async function staffAction(request, env, identity, id) {
  if (!["owner", "employee"].includes(identity?.role)) return fail(403, "forbidden", "\u0645\u0634 \u0645\u0633\u0645\u0648\u062D.");
  const body2 = await request.json().catch(() => null);
  if (!body2) return fail(400, "bad_request", "\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0646\u0627\u0642\u0635\u0629.");
  const row = await env.DB.prepare(`SELECT * FROM ${TABLE} WHERE id=?`).bind(id).first();
  if (!row) return fail(404, "not_found", "\u0637\u0644\u0628 \u0627\u0644\u0641\u0635\u0627\u0644 \u0645\u0634 \u0645\u0648\u062C\u0648\u062F.");
  if (!OPEN.includes(row.status)) return fail(409, "closed", "\u0627\u0644\u0637\u0644\u0628 \u0645\u0642\u0641\u0648\u0644 \u0628\u0627\u0644\u0641\u0639\u0644.");
  const action = String(body2.action || "");
  const now = iso();
  const messages = parse(row.messages, []);
  const current = await siteRow(env);
  if (!current) return fail(409, "commerce_missing", "\u0627\u0644\u0645\u0648\u0642\u0639 \u0645\u0634 \u062C\u0627\u0647\u0632\u060C \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A.");
  const site = current.site;
  if (action === "reject") {
    messages.push({ by: "staff", at: now, kind: "rejected", note: String(body2.note || "").slice(0, 400) });
    await env.DB.prepare(`UPDATE ${TABLE} SET status='rejected', messages=?, decided_at=?, updated_at=? WHERE id=?`).bind(JSON.stringify(messages), now, now, id).run();
    return ok({ offer: publicOffer(await env.DB.prepare(`SELECT * FROM ${TABLE} WHERE id=?`).bind(id).first()) });
  }
  if (action === "counter") {
    const price = money(body2.price);
    const discount = Math.max(0, money(body2.discount));
    const extraMode = String(body2.extraMode || "") === "customer" ? "customer" : "admin";
    const points = Math.max(0, Math.min(1e6, Math.floor(Number(body2.points) || 0)));
    const note = String(body2.note || "").trim().slice(0, 400);
    const extraId = String(body2.extraProductId || "").trim();
    if (!(price > 0)) return fail(400, "price", "\u0627\u0643\u062A\u0628 \u0627\u0644\u0633\u0639\u0631 \u0641\u064A \u0627\u0644\u0639\u0631\u0636 \u0627\u0644\u062A\u0627\u0646\u064A.");
    if (discount >= price) return fail(400, "discount", "\u0627\u0644\u062E\u0635\u0645 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646 \u0623\u0642\u0644 \u0645\u0646 \u0627\u0644\u0633\u0639\u0631.");
    if (price > Number(row.list_price)) return fail(400, "price_high", "\u0627\u0644\u0639\u0631\u0636 \u0627\u0644\u062A\u0627\u0646\u064A \u0623\u0639\u0644\u0649 \u0645\u0646 \u0633\u0639\u0631 \u0627\u0644\u0643\u062A\u0627\u0628.");
    const ids = [row.product_id];
    if (extraMode !== "customer" && extraId && extraId !== row.product_id) {
      const extra = productOf(site, extraId);
      if (!extra || extra.archivedAt || extra.cartOnly) return fail(404, "product", "\u0627\u0644\u0643\u062A\u0627\u0628 \u0627\u0644\u0625\u0636\u0627\u0641\u064A \u0645\u0634 \u0645\u062A\u0627\u062D.");
      ids.push(extraId);
    }
    const items = extraMode === "customer" ? [] : itemsFor(site, ids);
    messages.push({ by: "staff", at: now, kind: "counter", price, discount, points, note, items, extraMode });
    await env.DB.prepare(`UPDATE ${TABLE} SET status='countered', counter_price=?, counter_discount=?, counter_extra_mode=?, counter_points=?, counter_note=?, counter_items=?, messages=?, updated_at=? WHERE id=?`).bind(price, discount, extraMode, points, note, JSON.stringify(items), JSON.stringify(messages), now, id).run();
    return ok({ offer: publicOffer(await env.DB.prepare(`SELECT * FROM ${TABLE} WHERE id=?`).bind(id).first()) });
  }
  if (action === "accept") {
    if (row.status !== "pending") return fail(409, "use_customer", "\u062F\u0647 \u0639\u0631\u0636 \u062A\u0627\u0646\u064A\u061B \u0627\u0644\u0639\u0645\u064A\u0644 \u0647\u0648 \u0627\u0644\u0644\u064A \u064A\u0648\u0627\u0641\u0642 \u0639\u0644\u064A\u0647.");
    const items = itemsFor(site, [row.product_id]);
    const result = await agree(env, row, Number(row.offer_price), Number(row.points) || 0, items, "staff");
    if (result.error) return fail(409, result.error, "\u0645\u0642\u062F\u0631\u0646\u0627\u0634 \u0646\u062D\u0641\u0638 \u0627\u0644\u0627\u062A\u0641\u0627\u0642\u060C \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A.");
    return ok({ offer: publicOffer(result.row, { voucherRemaining: result.voucher ? Number(result.voucher.remaining) : 0 }) });
  }
  return fail(400, "bad_action", "\u0625\u062C\u0631\u0627\u0621 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641.");
}
__name(staffAction, "staffAction");
__name2(staffAction, "staffAction");
async function customerAction(request, env, identity, id) {
  const body2 = await request.json().catch(() => null);
  if (!body2) return fail(400, "bad_request", "\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0646\u0627\u0642\u0635\u0629.");
  const token = String(body2.clientToken || "").trim();
  const hash = token.length >= 12 ? await sha256hex(token) : "";
  const customerId = identity?.role === "customer" ? identity.customerId : null;
  const row = await env.DB.prepare(`SELECT * FROM ${TABLE} WHERE id=?`).bind(id).first();
  if (!row) return fail(404, "not_found", "\u0637\u0644\u0628 \u0627\u0644\u0641\u0635\u0627\u0644 \u0645\u0634 \u0645\u0648\u062C\u0648\u062F.");
  const mine = hash && row.client_hash === hash || customerId && row.customer_id === customerId;
  if (!mine) return fail(403, "forbidden", "\u0627\u0644\u0637\u0644\u0628 \u062F\u0647 \u0645\u0634 \u0628\u062A\u0627\u0639\u0643.");
  const action = String(body2.action || "");
  const now = iso();
  const messages = parse(row.messages, []);
  const current = await siteRow(env);
  if (!current) return fail(409, "commerce_missing", "\u0627\u0644\u0645\u0648\u0642\u0639 \u0645\u0634 \u062C\u0627\u0647\u0632\u060C \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A.");
  const site = current.site;
  if (action === "withdraw" || action === "reject") {
    if (!OPEN.includes(row.status)) return fail(409, "closed", "\u0627\u0644\u0637\u0644\u0628 \u0645\u0642\u0641\u0648\u0644 \u0628\u0627\u0644\u0641\u0639\u0644.");
    if (action === "withdraw" && row.status !== "pending") return fail(409, "closed", "\u0627\u0644\u0637\u0644\u0628 \u0639\u0644\u064A\u0647 \u0639\u0631\u0636 \u0645\u0646 \u0627\u0644\u0625\u062F\u0627\u0631\u0629\u061B \u062A\u0642\u062F\u0631 \u062A\u0631\u0641\u0636\u0647.");
    const status = action === "withdraw" ? "withdrawn" : "rejected";
    messages.push({ by: "customer", at: now, kind: status, note: String(body2.note || "").slice(0, 400) });
    await env.DB.prepare(`UPDATE ${TABLE} SET status=?, messages=?, decided_at=?, updated_at=? WHERE id=?`).bind(status, JSON.stringify(messages), now, now, id).run();
    return ok({ offer: publicOffer(await env.DB.prepare(`SELECT * FROM ${TABLE} WHERE id=?`).bind(id).first()) });
  }
  if (action === "accept") {
    if (row.status !== "countered" || row.counter_price == null) return fail(409, "no_counter", "\u0645\u0641\u064A\u0634 \u0639\u0631\u0636 \u062A\u0627\u0646\u064A \u062A\u0648\u0627\u0641\u0642 \u0639\u0644\u064A\u0647.");
    const hours = (await readRules(env)).counterHours;
    if (hours > 0 && Date.now() - Date.parse(row.updated_at) > hours * 36e5) return fail(409, "expired", "\u0627\u0644\u0639\u0631\u0636 \u0627\u0644\u062A\u0627\u0646\u064A \u0627\u0646\u062A\u0647\u062A \u0645\u062F\u062A\u0647.");
    let items = parse(row.counter_items, []);
    if (row.counter_extra_mode === "customer") {
      const pickedId = String(body2.extraProductId || "").trim();
      const picked = pickedId && pickedId !== row.product_id ? productOf(site, pickedId) : null;
      if (!picked || picked.archivedAt || picked.cartOnly) return fail(400, "extra", "\u0627\u062E\u062A\u0627\u0631 \u0627\u0644\u0643\u062A\u0627\u0628 \u0627\u0644\u0625\u0636\u0627\u0641\u064A \u0627\u0644\u0644\u064A \u0639\u0627\u064A\u0632\u0647 \u0627\u0644\u0623\u0648\u0644.");
      items = itemsFor(site, [row.product_id, pickedId]);
    }
    if (!items.length) items = itemsFor(site, [row.product_id]);
    const finalPrice = money(Math.max(1, Number(row.counter_price) - Math.max(0, Number(row.counter_discount) || 0)));
    const result = await agree(env, row, finalPrice, Number(row.counter_points) || 0, items, "customer");
    if (result.error) return fail(409, result.error, "\u0645\u0642\u062F\u0631\u0646\u0627\u0634 \u0646\u062D\u0641\u0638 \u0627\u0644\u0627\u062A\u0641\u0627\u0642\u060C \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A.");
    const offer = publicOffer(result.row);
    if (result.voucher) {
      offer.voucher = result.voucher;
      offer.voucherRemaining = Number(result.voucher.remaining) || 0;
    }
    return ok({ offer });
  }
  return fail(400, "bad_action", "\u0625\u062C\u0631\u0627\u0621 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641.");
}
__name(customerAction, "customerAction");
__name2(customerAction, "customerAction");
async function handleBargain(request, env, identity) {
  const url = new URL(request.url);
  const p = url.pathname;
  await ensureSchema3(env);
  if (p === "/api/bargain/offers" && request.method === "POST") return createOffer(request, env, identity);
  if (p === "/api/bargain/offers" && request.method === "GET") {
    if (url.searchParams.get("scope") === "staff") return listStaff(request, env, identity);
    return listMine(request, env, identity);
  }
  if (p === "/api/bargain/rules" && (request.method === "GET" || request.method === "POST")) return rulesHandler(request, env, identity);
  let m = p.match(/^\/api\/bargain\/offers\/([A-Za-z0-9_-]{6,80})\/(staff|customer)$/);
  if (m && request.method === "POST") return m[2] === "staff" ? staffAction(request, env, identity, m[1]) : customerAction(request, env, identity, m[1]);
  return fail(404, "not_found", "\u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.");
}
__name(handleBargain, "handleBargain");
__name2(handleBargain, "handleBargain");
var DAY_OFFSET_MS = 2 * 3600 * 1e3;
function dayKey(offsetDays = 0) {
  const d = new Date(Date.now() + DAY_OFFSET_MS - offsetDays * 864e5);
  return d.toISOString().slice(0, 10);
}
__name(dayKey, "dayKey");
__name2(dayKey, "dayKey");
var BUMP = "INSERT INTO full_visits(day,hits,updated_at) VALUES(?,1,datetime('now')) ON CONFLICT(day) DO UPDATE SET hits=hits+1,updated_at=datetime('now')";
async function visitCommand(request, env, identity) {
  const headers2 = { "cache-control": "no-store" };
  if (request.method === "POST") {
    try {
      await env.DB.prepare(BUMP).bind(dayKey()).run();
    } catch (_) {
    }
    return new Response(null, { status: 204, headers: headers2 });
  }
  if (identity?.role !== "owner") return Response.json({ ok: false }, { status: 401, headers: headers2 });
  const today = dayKey();
  const weekStart = dayKey(6);
  const totalRow = await env.DB.prepare("SELECT COALESCE(SUM(hits),0) AS total FROM full_visits").first();
  const weekRow = await env.DB.prepare("SELECT COALESCE(SUM(hits),0) AS hits FROM full_visits WHERE day >= ?").bind(weekStart).first();
  const todayRow = await env.DB.prepare("SELECT hits FROM full_visits WHERE day = ?").bind(today).first();
  const rows = (await env.DB.prepare("SELECT day,hits FROM full_visits ORDER BY day DESC LIMIT 14").all()).results || [];
  return Response.json({
    ok: true,
    total: Number(totalRow?.total) || 0,
    today: Number(todayRow?.hits) || 0,
    week: Number(weekRow?.hits) || 0,
    days: rows.map((r) => ({ day: String(r.day), hits: Number(r.hits) || 0 }))
  }, { headers: headers2 });
}
__name(visitCommand, "visitCommand");
__name2(visitCommand, "visitCommand");
var PUBLIC_KEYS = ["el3rab-v2-site-data", "raf-public-bulletins-p127", "el3rab-v2-membership-plans"];
var SHARED_PRIVATE = ["el3rab-v2-orders", "el3rab-v2-customer-accounts", "el3rab-v2-points", "el3rab-v2-employee-accounts", "el3rab-v2-service-requests", "el3rab-v2-audit-log"];
async function sha256hex3(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
__name(sha256hex3, "sha256hex3");
__name2(sha256hex3, "sha256hex");
var PBKDF2_ITER = 1e5;
function b64(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}
__name(b64, "b64");
__name2(b64, "b64");
function unb64(s) {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
__name(unb64, "unb64");
__name2(unb64, "unb64");
async function pbkdf2Hash(pw, salt, iter) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, key, 256);
  return b64(bits);
}
__name(pbkdf2Hash, "pbkdf2Hash");
__name2(pbkdf2Hash, "pbkdf2Hash");
async function makePassRecord(pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return JSON.stringify({ algo: "pbkdf2", iter: PBKDF2_ITER, salt: b64(salt), hash: await pbkdf2Hash(pw, salt, PBKDF2_ITER) });
}
__name(makePassRecord, "makePassRecord");
__name2(makePassRecord, "makePassRecord");
var RESET_TTL_MS = 10 * 60 * 1e3;
var RESET_MAX_ATTEMPTS = 5;
function resetCode() {
  const b = new Uint8Array(4);
  crypto.getRandomValues(b);
  const n = (b[0] << 24 >>> 0) + (b[1] << 16) + (b[2] << 8) + b[3];
  return String(n % 1e6).padStart(6, "0");
}
__name(resetCode, "resetCode");
__name2(resetCode, "resetCode");
async function resetCodeHash(env, customerId, code) {
  return sha256hex3("reset|" + customerId + "|" + code + "|" + String(env.SESSION_SECRET || "").slice(0, 24));
}
__name(resetCodeHash, "resetCodeHash");
__name2(resetCodeHash, "resetCodeHash");
async function findResetCustomer(env, identity) {
  const id = String(identity || "").trim().toLowerCase();
  if (!id) return null;
  const row = await env.DB.prepare("SELECT * FROM full_customers WHERE username=? OR email=? OR phone=?").bind(id, id, id).first();
  if (row) return row;
  const digits2 = id.replace(/\D/g, "");
  if (digits2.length >= 7) {
    const byPhone = await env.DB.prepare("SELECT * FROM full_customers WHERE phone=?").bind(digits2).first();
    if (byPhone) return byPhone;
  }
  return null;
}
__name(findResetCustomer, "findResetCustomer");
__name2(findResetCustomer, "findResetCustomer");
async function verifyPassword(pw, stored) {
  try {
    const rec = JSON.parse(stored);
    if (rec && rec.algo === "pbkdf2" && rec.salt && rec.hash) {
      const h = await pbkdf2Hash(pw, unb64(rec.salt), rec.iter || PBKDF2_ITER);
      return { ok: h === rec.hash, upgrade: null };
    }
  } catch (e) {
  }
  let legacy = null;
  try {
    legacy = JSON.parse(stored);
  } catch (e) {
  }
  if (typeof legacy === "string" && /^[0-9a-f]{64}$/.test(legacy)) {
    if (await sha256hex3(pw) === legacy) return { ok: true, upgrade: await makePassRecord(pw) };
  }
  return { ok: false, upgrade: null };
}
__name(verifyPassword, "verifyPassword");
__name2(verifyPassword, "verifyPassword");
async function rateLimit2(env, key, limit, windowSec) {
  const now = Math.floor(Date.now() / 1e3);
  const row = await env.DB.prepare("SELECT hits,reset_at FROM full_ratelimit WHERE k=?").bind(key).first();
  if (!row || Number(row.reset_at) <= now) {
    await env.DB.prepare("INSERT INTO full_ratelimit (k,hits,reset_at) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET hits=1,reset_at=?").bind(key, 1, now + windowSec, now + windowSec).run();
    return { limited: false };
  }
  const count = Number(row.hits) + 1;
  await env.DB.prepare("UPDATE full_ratelimit SET hits=? WHERE k=?").bind(count, key).run();
  return { limited: count > limit, retryAfter: Number(row.reset_at) - now };
}
__name(rateLimit2, "rateLimit2");
__name2(rateLimit2, "rateLimit");
async function hmacKey(secret) {
  if (typeof secret !== "string" || secret.length < 16) throw new Error("session_not_configured");
  return crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
__name(hmacKey, "hmacKey");
__name2(hmacKey, "hmacKey");
async function sign(v, secret) {
  const k = await hmacKey(secret);
  const s = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(v));
  return v + "." + btoa(String.fromCharCode(...new Uint8Array(s)));
}
__name(sign, "sign");
__name2(sign, "sign");
async function verify(token, secret) {
  if (typeof secret !== "string" || secret.length < 16 || !token || !token.includes(".")) return false;
  try {
    const i = token.lastIndexOf("."), v = token.slice(0, i), sig = unb64(token.slice(i + 1));
    return await crypto.subtle.verify("HMAC", await hmacKey(secret), sig, new TextEncoder().encode(v));
  } catch {
    return false;
  }
}
__name(verify, "verify");
__name2(verify, "verify");
function sessionFrom(req) {
  if (/(?:^|;\s*)raf_cust=/.test(req.headers.get("Cookie") || "")) return null;
  if (/(?:^|;\s*)raf_employee=/.test(req.headers.get("Cookie") || "")) return null;
  const c = req.headers.get("Cookie") || "";
  const m = c.match(/raf_admin=([^;]+)/);
  return m ? m[1] : null;
}
__name(sessionFrom, "sessionFrom");
__name2(sessionFrom, "sessionFrom");
async function isAdmin(req, env) {
  const t = sessionFrom(req);
  if (!await verify(t, env.SESSION_SECRET)) return false;
  const parts = t.slice(0, t.lastIndexOf(".")).split(":");
  if (parts.length !== 2 || parts[0] !== "admin") return false;
  const at = Number(parts[1]);
  return Number.isFinite(at) && at <= Date.now() && Date.now() - at < 7 * 864e5;
}
__name(isAdmin, "isAdmin");
__name2(isAdmin, "isAdmin");
var MAINT_KEY = "raf-maintenance-p148";
var MAINT_CACHE = { at: 0, val: null };
async function maintenanceState(env) {
  if (env.MAINTENANCE === "1") return { enabled: true, until: "", message: "" };
  const now = Date.now();
  if (MAINT_CACHE.val && now - MAINT_CACHE.at < 15e3) return MAINT_CACHE.val;
  let val = { enabled: false, until: "", message: "" };
  try {
    const r = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(MAINT_KEY).first();
    if (r) {
      const v = JSON.parse(r.value) || {};
      val = { enabled: v.enabled === true, until: String(v.until || "").slice(0, 16), message: String(v.message || "").slice(0, 200) };
    }
  } catch (_) {
    val = { enabled: false, until: "", message: "" };
  }
  MAINT_CACHE = { at: now, val };
  return val;
}
__name(maintenanceState, "maintenanceState");
__name2(maintenanceState, "maintenanceState");
async function maintenancePage(env, url, st) {
  const asset = await env.ASSETS.fetch(new Request(new URL("/raf-maintenance.html", url.origin), { headers: { "accept": "text/html" } }));
  let html = await asset.text();
  html = html.replace("</head>", "<script>window.__RAF_MAINT__=" + JSON.stringify({ until: st.until, message: st.message }).replace(/</g, "\\u003c") + "<\/script></head>");
  return new Response(html, { status: 503, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "retry-after": "300" } });
}
__name(maintenancePage, "maintenancePage");
__name2(maintenancePage, "maintenancePage");
function custToken(req) {
  const c = req.headers.get("Cookie") || "";
  const m = c.match(/raf_cust=([^;]+)/);
  return m ? m[1] : null;
}
__name(custToken, "custToken");
__name2(custToken, "custToken");
async function custSession(req, env) {
  const t = custToken(req);
  if (!t) return null;
  const th = await sha256hex3(t);
  const row = await env.DB.prepare("SELECT customer_id,expires_at FROM full_cust_sessions WHERE token_hash=?").bind(th).first();
  if (!row || Number(row.expires_at) < Math.floor(Date.now() / 1e3)) return null;
  return row.customer_id;
}
__name(custSession, "custSession");
__name2(custSession, "custSession");
async function resolveAccessIdentity(request, env) {
  const cookies = request.headers.get("cookie") || "";
  if (/(?:^|;\s*)raf_cust=/.test(cookies)) {
    const id = await custSession(request, env);
    if (!id) return null;
    const row = await env.DB.prepare("SELECT id,blocked FROM full_customers WHERE id=?").bind(id).first();
    return row && !row.blocked ? { role: "customer", customerId: String(row.id) } : null;
  }
  const et = cookies.match(/(?:^|;\s*)raf_employee=([^;]*)/)?.[1];
  if (et !== void 0) {
    if (!await verify(et, env.SESSION_SECRET)) return null;
    const parts = et.slice(0, et.lastIndexOf(".")).split(":"), at = Number(parts[1]);
    if (![3, 4].includes(parts.length) || parts[0] !== "employee" || !Number.isFinite(at) || at > Date.now() || Date.now() - at >= 7 * 864e5) return null;
    const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-employee-accounts'").first();
    let employees = [];
    try {
      employees = JSON.parse(row?.value || "[]");
    } catch {
    }
    const employee = Array.isArray(employees) ? employees.find((e) => e.id === parts[2] && !e.blocked) : null;
    if (employee && (parts[3] && parts[3] !== await staffVersion(employee) || !parts[3] && (employee.passRecord || employee.authVersion))) return null;
    if (!employee) return null;
    const safe2 = safeEmployee(employee);
    return { role: "employee", employee: safe2 };
  }
  return await isAdmin(request, env) ? { role: "owner" } : null;
}
__name(resolveAccessIdentity, "resolveAccessIdentity");
__name2(resolveAccessIdentity, "resolveAccessIdentity");
function safeEmployee(employee) {
  const safe2 = { ...employee };
  delete safe2.passwordHash;
  delete safe2.passRecord;
  return safe2;
}
__name(safeEmployee, "safeEmployee");
__name2(safeEmployee, "safeEmployee");
async function staffCredentialOk(password, employee) {
  return employee.passRecord ? (await verifyPassword(password, employee.passRecord)).ok : await sha256hex3(password) === employee.passwordHash;
}
__name(staffCredentialOk, "staffCredentialOk");
__name2(staffCredentialOk, "staffCredentialOk");
async function staffVersion(employee) {
  return (await sha256hex3((employee.passRecord || employee.passwordHash || "") + ":" + (employee.authVersion || 0))).slice(0, 24);
}
__name(staffVersion, "staffVersion");
__name2(staffVersion, "staffVersion");
async function staffToken(employee, env) {
  return sign("employee:" + Date.now() + ":" + employee.id + ":" + await staffVersion(employee), env.SESSION_SECRET);
}
__name(staffToken, "staffToken");
__name2(staffToken, "staffToken");
async function staffCommand(request, env) {
  const who = await resolveAccessIdentity(request, env);
  if (who?.role !== "owner") return Response.json({ ok: false, error: "forbidden" }, { status: 403 });
  const key = "el3rab-v2-employee-accounts", row = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(key).first();
  let rows = [];
  try {
    rows = JSON.parse(row?.value || "[]");
  } catch {
  }
  if (!Array.isArray(rows)) return Response.json({ ok: false, error: "invalid_roster" }, { status: 409 });
  if (request.method === "GET") return Response.json({ ok: true, employees: rows.map(safeEmployee) }, { headers: { "cache-control": "no-store" } });
  const text = await request.text();
  if (text.length > 65536) return Response.json({ ok: false, error: "too_large" }, { status: 413 });
  let b;
  try {
    b = JSON.parse(text);
  } catch {
    return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  }
  const index = rows.findIndex((e) => e.id === b.id), existing = rows[index];
  if (b.action !== "create" && !existing) return Response.json({ ok: false, error: "not_found" }, { status: 404 });
  if (existing && b.expectedUpdatedAt !== (existing.updatedAt || null)) return Response.json({ ok: false, error: "staff_conflict" }, { status: 409 });
  if (b.action === "delete") rows.splice(index, 1);
  else if (b.action === "block") {
    existing.blocked = b.blocked !== false;
    existing.authVersion = Number(existing.authVersion || 0) + 1;
    existing.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  } else if (["create", "update"].includes(b.action)) {
    const name = String(b.name || "").trim(), username = String(b.username || "").trim().toLowerCase(), password = String(b.password || "");
    if (!name || name.length > 100 || !/^[-a-z0-9_.]{3,64}$/.test(username) || password.length > 128 || (!existing || password) && password.length < 8) return Response.json({ ok: false, error: "staff_fields" }, { status: 400 });
    if (rows.some((e) => e.username === username && e.id !== existing?.id)) return Response.json({ ok: false, error: "username_taken" }, { status: 409 });
    if (b.avatar && b.avatar !== existing?.avatar) return Response.json({ ok: false, error: "staff_avatar_pending" }, { status: 409 });
    const permissions = Array.isArray(b.permissions) ? [...new Set(b.permissions.filter((p) => typeof p === "string" && /^[a-zA-Z][a-zA-Z0-9]{0,70}$/.test(p)))].slice(0, 100) : [];
    if (!["full", "limited"].includes(b.accessMode) || b.accessMode === "limited" && !permissions.length) return Response.json({ ok: false, error: "staff_fields" }, { status: 400 });
    const matrix = {};
    for (const panel of permissions) {
      const r = b.permissionMatrix?.[panel];
      if (r) matrix[panel] = { actions: ["view", ...["create", "edit", "delete"].filter((a) => r.actions?.includes(a))], dataTypes: Array.isArray(r.dataTypes) ? r.dataTypes.filter((t) => typeof t === "string" && t.length < 50).slice(0, 20) : [] };
    }
    const saved = { ...existing || {}, id: existing?.id || "employee-" + crypto.randomUUID(), name, username, accessMode: b.accessMode, permissions, capabilities: Array.isArray(b.capabilities) ? b.capabilities.filter((c) => typeof c === "string" && c.length < 80).slice(0, 30) : [], permissionMatrix: b.accessMode === "full" ? {} : matrix, updatedAt: (/* @__PURE__ */ new Date()).toISOString(), createdAt: existing?.createdAt || (/* @__PURE__ */ new Date()).toISOString() };
    if (password) {
      saved.passRecord = await makePassRecord(password);
      delete saved.passwordHash;
    }
    if (existing) rows[index] = saved;
    else rows.push(saved);
  } else return Response.json({ ok: false, error: "bad_action" }, { status: 400 });
  const val = JSON.stringify(rows);
  let changed;
  if (row) changed = await env.DB.prepare("UPDATE full_kv SET value=?,updated_at=datetime('now') WHERE key=? AND value=?").bind(val, key, row.value).run();
  else changed = await env.DB.prepare("INSERT OR IGNORE INTO full_kv(key,value) VALUES(?,?)").bind(key, val).run();
  if (!changed.meta?.changes) return Response.json({ ok: false, error: "staff_conflict" }, { status: 409 });
  return Response.json({ ok: true, employees: rows.map(safeEmployee) });
}
__name(staffCommand, "staffCommand");
__name2(staffCommand, "staffCommand");
async function guestCheckoutContext(request, env) {
  const raw = (request.headers.get("cookie") || "").match(/(?:^|;\s*)raf_guest_checkout=([^;]+)/)?.[1];
  if (raw && await verify(raw, env.SESSION_SECRET)) {
    const [tag, at, id2] = raw.slice(0, raw.lastIndexOf(".")).split(":");
    if (tag === "guest" && /^[a-f0-9-]{36}$/.test(id2 || "") && Number.isFinite(Number(at)) && Number(at) <= Date.now() && Date.now() - Number(at) < 30 * 864e5) return { guestId: id2, cookie: null };
  }
  const id = crypto.randomUUID(), token = await sign("guest:" + Date.now() + ":" + id, env.SESSION_SECRET);
  return { guestId: id, cookie: "raf_guest_checkout=" + token + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000" };
}
__name(guestCheckoutContext, "guestCheckoutContext");
__name2(guestCheckoutContext, "guestCheckoutContext");
async function newCustSession(env, cid) {
  const t = b64(crypto.getRandomValues(new Uint8Array(32)).buffer);
  await env.DB.prepare("INSERT INTO full_cust_sessions (token_hash,customer_id,expires_at) VALUES (?,?,?)").bind(await sha256hex3(t), cid, Math.floor(Date.now() / 1e3) + 30 * 86400).run();
  return t;
}
__name(newCustSession, "newCustSession");
__name2(newCustSession, "newCustSession");
function custCookie(t) {
  return `raf_cust=${t}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`;
}
__name(custCookie, "custCookie");
__name2(custCookie, "custCookie");
function customerHeaders(token) {
  const headers2 = new Headers({ "content-type": "application/json" });
  headers2.append("set-cookie", custCookie(token));
  for (const name of ["raf_admin", "raf_employee"]) headers2.append("set-cookie", name + "=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
  return headers2;
}
__name(customerHeaders, "customerHeaders");
__name2(customerHeaders, "customerHeaders");
function pubCust(c) {
  return c ? { id: c.id, username: c.username, email: c.email, phone: c.phone, displayName: c.display_name, points: Number(c.points) || 0, blocked: !!c.blocked, createdAt: c.created_at } : null;
}
__name(pubCust, "pubCust");
__name2(pubCust, "pubCust");
async function rosterGet(env) {
  const r = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-customer-accounts'").first();
  try {
    return r ? JSON.parse(r.value) : [];
  } catch (e) {
    return [];
  }
}
__name(rosterGet, "rosterGet");
__name2(rosterGet, "rosterGet");
async function rosterUpsert(env, entry) {
  const roster = await rosterGet(env);
  const i = roster.findIndex((x) => x.id === entry.id || x.username === entry.username);
  const clean4 = Object.assign({}, entry);
  delete clean4.passwordHash;
  if (i >= 0) roster[i] = Object.assign({}, roster[i], clean4);
  else roster.push(clean4);
  await env.DB.prepare("INSERT INTO full_kv (key,value,updated_at) VALUES ('el3rab-v2-customer-accounts',?,datetime('now')) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=datetime('now')").bind(JSON.stringify(roster)).run();
  return roster;
}
__name(rosterUpsert, "rosterUpsert");
__name2(rosterUpsert, "rosterUpsert");
function refCode() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = crypto.getRandomValues(new Uint8Array(7));
  let s = "";
  for (const x of b) s += abc[x % abc.length];
  return "RAF" + s;
}
__name(refCode, "refCode");
__name2(refCode, "refCode");
async function refBindState(env, cid) {
  const c = await env.DB.prepare("SELECT id,referred_by FROM full_customers WHERE id=?").bind(cid).first();
  if (!c) return { ok: false };
  if (c.referred_by) return { ok: true, canBind: false, reason: "bound" };
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM full_orders WHERE customer_id=? AND status IN ('\u062A\u0645 \u0627\u0644\u062A\u0623\u0643\u064A\u062F','\u062C\u0627\u0631\u064A \u0627\u0644\u0634\u062D\u0646','\u062A\u0645 \u0627\u0644\u062A\u0633\u0644\u064A\u0645','\u0645\u0643\u062A\u0645\u0644')").bind(cid).first();
  if (n && Number(n.n) > 0) return { ok: true, canBind: false, reason: "has_order" };
  return { ok: true, canBind: true };
}
__name(refBindState, "refBindState");
__name2(refBindState, "refBindState");
function referralSettings(site) {
  const r = site && site.settings && site.settings.referrals || {};
  const n = /* @__PURE__ */ __name2((v, max) => Math.max(0, Math.min(max, Number(v) || 0)), "n");
  return { enabled: r.enabled === true, percent: n(r.percent, 100), minOrderTotal: n(r.minOrderTotal, 1e7), maxOrders: Math.trunc(n(r.maxOrders, 1e3)) };
}
__name(referralSettings, "referralSettings");
__name2(referralSettings, "referralSettings");
async function ensureRefCode(env, customerId, current) {
  if (current) return current;
  for (let i = 0; i < 6; i++) {
    const cand = refCode();
    const dupe = await env.DB.prepare("SELECT id FROM full_customers WHERE referral_code=?").bind(cand).first();
    if (dupe) continue;
    await env.DB.prepare("UPDATE full_customers SET referral_code=? WHERE id=?").bind(cand, customerId).run();
    return cand;
  }
  return "";
}
__name(ensureRefCode, "ensureRefCode");
__name2(ensureRefCode, "ensureRefCode");
async function applyPoints(env, customerId, delta, reason, ref, actor, idem) {
  delta = Math.trunc(Number(delta) || 0);
  if (!delta || Math.abs(delta) > 5e3) return { ok: false, error: "bad_delta" };
  if (idem) {
    const dupe = await env.DB.prepare("SELECT id FROM full_points_ledger WHERE idem=?").bind(String(idem)).first();
    if (dupe) {
      const c2 = await env.DB.prepare("SELECT points FROM full_customers WHERE id=?").bind(customerId).first();
      return { ok: true, balance: Number(c2?.points) || 0, dupe: true };
    }
  }
  const c = await env.DB.prepare("SELECT points FROM full_customers WHERE id=?").bind(customerId).first();
  if (!c) return { ok: false, error: "no_customer" };
  const next = (Number(c.points) || 0) + delta;
  if (next < 0) return { ok: false, error: "insufficient" };
  await env.DB.prepare("INSERT INTO full_points_ledger (customer_id,delta,reason,ref,actor,idem) VALUES (?,?,?,?,?,?)").bind(customerId, delta, String(reason || "").slice(0, 40), String(ref || "").slice(0, 80), String(actor || "").slice(0, 40), idem ? String(idem) : null).run();
  await env.DB.prepare("UPDATE full_customers SET points=? WHERE id=?").bind(next, customerId).run();
  const roster = await rosterGet(env);
  const i = roster.findIndex((x) => x.id === customerId);
  if (i >= 0) {
    roster[i].points = next;
    await env.DB.prepare("UPDATE full_kv SET value=?,updated_at=datetime('now') WHERE key='el3rab-v2-customer-accounts'").bind(JSON.stringify(roster)).run();
  }
  return { ok: true, balance: next };
}
__name(applyPoints, "applyPoints");
__name2(applyPoints, "applyPoints");
var BUNDLE_STATUS = {
  pending: "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0625\u062F\u0627\u0631\u0629",
  offered: "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0645\u0648\u0627\u0641\u0642\u0629 \u0627\u0644\u0639\u0645\u064A\u0644",
  accepted: "\u0648\u0627\u0641\u0642 \u0627\u0644\u0639\u0645\u064A\u0644 \u2014 \u0643\u0648\u062F \u062C\u0627\u0647\u0632",
  refused: "\u0631\u0641\u0636\u062A \u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0637\u0644\u0628",
  rejected: "\u0631\u0641\u0636 \u0627\u0644\u0639\u0645\u064A\u0644 \u0627\u0644\u0639\u0631\u0636"
};
async function bundleSchema(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS full_bundle_requests (id TEXT PRIMARY KEY, customer_id TEXT NOT NULL, username TEXT, customer TEXT, phone TEXT, payload TEXT NOT NULL, status TEXT NOT NULL, percent INTEGER DEFAULT 0, voucher_code TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_bundle_customer ON full_bundle_requests(customer_id, created_at)").run();
}
__name(bundleSchema, "bundleSchema");
__name2(bundleSchema, "bundleSchema");
function bundleItem(row) {
  let p = {};
  try {
    p = JSON.parse(row.payload || "{}");
  } catch (_) {
  }
  return {
    id: String(row.id),
    accountId: String(row.customer_id || ""),
    accountUsername: String(row.username || ""),
    customer: String(row.customer || ""),
    phone: String(row.phone || ""),
    details: { titles: Array.isArray(p.titles) ? p.titles : [], bookIds: Array.isArray(p.bookIds) ? p.bookIds : [], subtotal: Number(p.subtotal) || 0 },
    status: String(row.status || ""),
    proposedPercent: Number(row.percent) || 0,
    voucherCode: String(row.voucher_code || ""),
    createdAt: String(row.created_at || "")
  };
}
__name(bundleItem, "bundleItem");
__name2(bundleItem, "bundleItem");
function bundleCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return "RAF-BND-" + [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
}
__name(bundleCode, "bundleCode");
__name2(bundleCode, "bundleCode");
async function issueBundleVoucher(env, { customerId, requestId, percent, bookIds, titles }) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const current = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
    if (!current) return { error: "commerce_missing" };
    let site;
    try {
      site = JSON.parse(current.value);
    } catch (_) {
      return { error: "commerce_invalid" };
    }
    site.commerce = site.commerce || {};
    const list = Array.isArray(site.commerce.vouchers) ? site.commerce.vouchers : [];
    const existing = list.find((v) => String(v.source || "") === "bundle:" + requestId);
    if (existing) return { code: String(existing.code) };
    const code = bundleCode();
    const expiry = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
    const voucher = { code, type: "percent", value: Math.max(1, Math.min(70, Number(percent) || 0)), remaining: 1, usageCount: 0, usedBy: [], active: true, expiry, accountId: String(customerId), productIds: (bookIds || []).map(String), note: "\u062E\u0635\u0645 \u0645\u062C\u0645\u0648\u0639\u0629 \xB7 " + String((titles || []).join("\u060C ")).slice(0, 60), source: "bundle:" + requestId, createdAt: (/* @__PURE__ */ new Date()).toISOString() };
    site.commerce.vouchers = [...list, voucher];
    const changed = await env.DB.prepare("UPDATE full_kv SET value=?,updated_at=datetime('now') WHERE key='el3rab-v2-site-data' AND value=?").bind(JSON.stringify(site), current.value).run();
    if (changed.meta && changed.meta.changes) return { code };
  }
  return { error: "commerce_changed" };
}
__name(issueBundleVoucher, "issueBundleVoucher");
__name2(issueBundleVoucher, "issueBundleVoucher");
async function handleBundle(request, env, identity) {
  const noStore = { "cache-control": "no-store" };
  if (!identity) return Response.json({ ok: false, error: "unauthorized" }, { status: 401, headers: noStore });
  const staff = identity.role === "owner" || identity.role === "employee";
  const cid = identity.role === "customer" ? String(identity.customerId || "") : "";
  await bundleSchema(env);
  if (request.method === "GET") {
    const rows = staff ? await env.DB.prepare("SELECT * FROM full_bundle_requests ORDER BY created_at DESC LIMIT 200").all() : await env.DB.prepare("SELECT * FROM full_bundle_requests WHERE customer_id=? ORDER BY created_at DESC LIMIT 50").bind(cid).all();
    return Response.json({ ok: true, items: (rows.results || []).map(bundleItem) }, { headers: noStore });
  }
  if (request.method !== "POST") return Response.json({ ok: false, error: "method" }, { status: 405, headers: noStore });
  const text = await request.text();
  if (text.length > 2e4) return Response.json({ ok: false, error: "too_large" }, { status: 413, headers: noStore });
  let body2;
  try {
    body2 = JSON.parse(text);
  } catch {
    return Response.json({ ok: false, error: "bad_request" }, { status: 400, headers: noStore });
  }
  const action = String(body2.action || ""), now = (/* @__PURE__ */ new Date()).toISOString();
  if (action === "create") {
    if (!cid) return Response.json({ ok: false, error: "customer_only" }, { status: 403, headers: noStore });
    const titles = (Array.isArray(body2.titles) ? body2.titles : []).map((t) => String(t).slice(0, 160)).filter(Boolean).slice(0, 10);
    const bookIds = (Array.isArray(body2.bookIds) ? body2.bookIds : []).map((t) => String(t).slice(0, 80)).filter(Boolean).slice(0, 10);
    if (!titles.length) return Response.json({ ok: false, error: "empty_bundle" }, { status: 400, headers: noStore });
    const subtotal = Math.max(0, Number(body2.subtotal) || 0);
    const who = await env.DB.prepare("SELECT username,display_name,phone FROM full_customers WHERE id=?").bind(cid).first().catch(() => null);
    const id2 = "discount-bundle-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7);
    await env.DB.prepare("INSERT INTO full_bundle_requests (id,customer_id,username,customer,phone,payload,status,percent,voucher_code,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)").bind(id2, cid, String(who?.username || ""), String(body2.customer || who?.display_name || ""), String(body2.phone || who?.phone || ""), JSON.stringify({ titles, bookIds, subtotal }), BUNDLE_STATUS.pending, 0, null, now, now).run();
    const saved2 = await env.DB.prepare("SELECT * FROM full_bundle_requests WHERE id=?").bind(id2).first();
    return Response.json({ ok: true, item: bundleItem(saved2) }, { headers: noStore });
  }
  const id = String(body2.id || "");
  if (!id) return Response.json({ ok: false, error: "id" }, { status: 400, headers: noStore });
  const row = await env.DB.prepare("SELECT * FROM full_bundle_requests WHERE id=?").bind(id).first();
  if (!row) return Response.json({ ok: false, error: "not_found" }, { status: 404, headers: noStore });
  const own = String(row.customer_id || "") === cid;
  if (action === "propose" || action === "decline") {
    if (!staff) return Response.json({ ok: false, error: "forbidden" }, { status: 403, headers: noStore });
    if (action === "propose") {
      const percent = Math.max(1, Math.min(70, Math.trunc(Number(body2.percent) || 0)));
      if (!percent) return Response.json({ ok: false, error: "percent" }, { status: 400, headers: noStore });
      await env.DB.prepare("UPDATE full_bundle_requests SET percent=?,status=?,updated_at=? WHERE id=?").bind(percent, BUNDLE_STATUS.offered, now, id).run();
    } else {
      await env.DB.prepare("UPDATE full_bundle_requests SET status=?,updated_at=? WHERE id=?").bind(BUNDLE_STATUS.refused, now, id).run();
    }
  } else if (action === "accept") {
    if (!own) return Response.json({ ok: false, error: "forbidden" }, { status: 403, headers: noStore });
    let p = {};
    try {
      p = JSON.parse(row.payload || "{}");
    } catch (_) {
    }
    const percent = Number(row.percent) || 0;
    if (!percent) return Response.json({ ok: false, error: "no_offer" }, { status: 409, headers: noStore });
    let code = String(row.voucher_code || "");
    if (!code) {
      const issued = await issueBundleVoucher(env, { customerId: String(row.customer_id), requestId: id, percent, bookIds: p.bookIds || [], titles: p.titles || [] });
      if (issued.error) return Response.json({ ok: false, error: issued.error }, { status: 409, headers: noStore });
      code = issued.code;
      await env.DB.prepare("UPDATE full_bundle_requests SET status=?,voucher_code=?,updated_at=? WHERE id=?").bind(BUNDLE_STATUS.accepted, code, now, id).run();
    }
    return Response.json({ ok: true, code }, { headers: noStore });
  } else if (action === "reject") {
    if (!own) return Response.json({ ok: false, error: "forbidden" }, { status: 403, headers: noStore });
    await env.DB.prepare("UPDATE full_bundle_requests SET status=?,updated_at=? WHERE id=?").bind(BUNDLE_STATUS.rejected, now, id).run();
  } else if (action === "delete") {
    if (!staff) return Response.json({ ok: false, error: "forbidden" }, { status: 403, headers: noStore });
    await env.DB.prepare("DELETE FROM full_bundle_requests WHERE id=?").bind(id).run();
    for (let attempt = 0; attempt < 4; attempt++) {
      const current = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
      if (!current) break;
      let site;
      try {
        site = JSON.parse(current.value);
      } catch (_) {
        break;
      }
      const list = site.commerce && Array.isArray(site.commerce.vouchers) ? site.commerce.vouchers : [];
      const next = list.filter((v) => String(v.source || "") !== "bundle:" + id);
      if (next.length === list.length) break;
      site.commerce.vouchers = next;
      const changed = await env.DB.prepare("UPDATE full_kv SET value=?,updated_at=datetime('now') WHERE key='el3rab-v2-site-data' AND value=?").bind(JSON.stringify(site), current.value).run();
      if (changed.meta && changed.meta.changes) break;
    }
    return Response.json({ ok: true }, { headers: noStore });
  } else {
    return Response.json({ ok: false, error: "action" }, { status: 400, headers: noStore });
  }
  const saved = await env.DB.prepare("SELECT * FROM full_bundle_requests WHERE id=?").bind(id).first();
  return Response.json({ ok: true, item: bundleItem(saved) }, { headers: noStore });
}
__name(handleBundle, "handleBundle");
__name2(handleBundle, "handleBundle");
async function getSeed(env, admin = false, customerId = null) {
  const out4 = {};
  for (const k of PUBLIC_KEYS) {
    const r = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(k).first();
    if (r) {
      const value = JSON.parse(r.value);
      out4[k] = k === "raf-public-bulletins-p127" ? Array.isArray(value) ? value.filter((n) => n && n.visibility === "public").slice(-100) : [] : value;
    }
  }
  if (env.HOSTED_ORDERS === "1" && Array.isArray(out4["el3rab-v2-site-data"]?.products)) {
    const rows = await env.DB.prepare("SELECT product_id,stock FROM full_inventory").all();
    const stock = new Map((rows.results || []).map((r) => [String(r.product_id), Number(r.stock)]));
    out4["el3rab-v2-site-data"].products = out4["el3rab-v2-site-data"].products.map((p) => stock.has(String(p.id)) ? { ...p, stockQuantity: p.stockUnlimited === true ? null : stock.get(String(p.id)) } : p);
  }
  const catalog = out4["el3rab-v2-site-data"];
  if (catalog) {
    delete catalog.archivedProducts;
    delete catalog.catalogAudit;
    if (!admin && catalog.commerce) {
      const mine = customerId ? String(customerId) : "";
      catalog.commerce.vouchers = (Array.isArray(catalog.commerce.vouchers) ? catalog.commerce.vouchers : []).filter((v) => v && v.active !== false && (!v.accountId || String(v.accountId) === mine));
      catalog.commerce.giftCards = [];
    }
    catalog.products = await Promise.all((catalog.products || []).map(async (p) => ({ ...p, _catalogRevision: await catalogRevision(p) })));
  }
  return out4;
}
__name(getSeed, "getSeed");
__name2(getSeed, "getSeed");
async function serveSeeded(request, env, page, ctxAdminOverride, light) {
  const url = new URL(request.url);
  const asset = await env.ASSETS.fetch(new Request(new URL("/" + page, url.origin), { method: "GET", headers: request.headers, redirect: "follow" }));
  if (!asset.ok || !(asset.headers.get("content-type") || "").includes("text/html")) return asset;
  let html = await asset.text();
  const seed = await getSeed(env, page.startsWith("admin") && await isAdmin(request, env), await custSession(request, env));
  const isAdminPage = page.startsWith("admin");
  const adminContext = ctxAdminOverride === void 0 ? isAdminPage : Boolean(ctxAdminOverride);
  html = html.replace("</head>", '<link rel="stylesheet" href="/raf-desktop-compact.css?v=9"></head>');
  if (!isAdminPage) {
    const o = url.origin;
    html = html.replace("</head>", '<meta name="description" content="\u0639\u0644\u0649 \u0627\u0644\u0631\u0641: \u0645\u0643\u062A\u0628\u0629 \u0623\u0648\u0646\u0644\u0627\u064A\u0646 \u0644\u0634\u0631\u0627\u0621 \u0648\u062A\u0628\u0627\u062F\u0644 \u0648\u0627\u0633\u062A\u0639\u0627\u0631\u0629 \u0627\u0644\u0643\u062A\u0628\u060C \u0645\u0639 \u0628\u0627\u0642\u0627\u062A \u0648\u0628\u0637\u0627\u0642\u0627\u062A \u0647\u062F\u0627\u064A\u0627 \u0648\u062E\u062F\u0645\u0627\u062A \u0644\u0644\u0642\u0631\u0627\u0621."><meta property="og:type" content="website"><meta property="og:locale" content="ar_AR"><meta property="og:site_name" content="\u0639\u0644\u0649 \u0627\u0644\u0631\u0641"><meta property="og:title" content="\u0639\u0644\u0649 \u0627\u0644\u0631\u0641 \u2014 \u0645\u0643\u062A\u0628\u0629 \u0623\u0648\u0646\u0644\u0627\u064A\u0646"><meta property="og:description" content="\u0643\u062A\u0628 \u062C\u062F\u064A\u062F\u0629 \u0648\u0645\u0633\u062A\u0639\u0645\u0644\u0629 \u0648\u0627\u0633\u062A\u0639\u0627\u0631\u0629 \u0648\u0647\u062F\u0627\u064A\u0627 \u0648\u062E\u062F\u0645\u0627\u062A \u0644\u0644\u0642\u0631\u0627\u0621."><meta property="og:image" content="' + o + '/assets/cover-ar.png"><meta name="twitter:card" content="summary_large_image"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/assets/app-icon-192.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="\u0639\u0644\u0649 \u0627\u0644\u0631\u0641"></head>');
  }
  if (light) {
    html = html.replace(/<head[^>]*>/i, (m) => m + '<script>if(!/[?&]raf_test=1/.test(location.search))try{history.replaceState(history.state,"",location.pathname+(location.search?location.search+"&":"?")+"raf_test=1"+location.hash)}catch(e){}<\/script>').replace("</head>", '<style id="raf-test-light">*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}video{display:none!important}.admin-sidebar,.admin-body .admin-sidebar{overscroll-behavior:auto!important}</style></head>').replace(' src="/?page=home"', ' data-raf-light-src="/?page=home"');
  }
  const inject = "<script>window.__RAF_SEED__=" + JSON.stringify(seed).replace(/</g, "\\u003c") + ";window.__RAF_CTX__=" + JSON.stringify({ admin: adminContext, hostedOrders: env.HOSTED_ORDERS === "1" }) + ';<\/script><script src="/raf-sync-shim.js?v=orders1"><\/script><script src="/raf-hosted-api.js?v=1"><\/script><script src="/raf-hosted-orders.js?v=3"><\/script><script src="/raf-private-receipts.js?v=3" defer><\/script><script src="/raf-rental-docs.js?v=1" defer><\/script><script src="/raf-session-exit.js?v=1"><\/script><script src="/raf-accounts.js?v=ref1"><\/script><script src="/raf-identity-entry.js?v=2" defer><\/script><script src="/raf-perf.js" defer><\/script><script src="/raf-phone-hub.js?v=8" defer><\/script><script src="/raf-phone-step1.js?v=11" defer><\/script><script src="/raf-continuous-strips.js?v=2" defer><\/script><script src="/raf-phone-popups.js" defer><\/script><script src="/raf-phone-header.js?v=5" defer><\/script><script src="/raf-staff-profile.js?v=role3" defer><\/script><script src="/raf-floating-position.js?v=2" defer><\/script><script src="/raf-audio-single.js?v=1" defer><\/script>';
  const i = html.search(/<script[\s>]/i);
  if (i >= 0) html = html.slice(0, i) + inject + html.slice(i);
  else html = html.replace(/<head[^>]*>/i, (m) => m + inject);
  return new Response(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8" } });
}
__name(serveSeeded, "serveSeeded");
__name2(serveSeeded, "serveSeeded");
var worker_default = {
  async fetch(request, env, ctx) {
    try {
      return await this._fetch(request, env, ctx);
    } catch (e) {
      return Response.json({ ok: false, error: "internal" }, { status: 500 });
    }
  },
  async _fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;
    let decoded;
    try {
      decoded = decodeURIComponent(p);
    } catch {
      return new Response("Not found", { status: 404 });
    }
    if (/(?:^|\/)(?:_backups|_patches|tests|\.git|\.env)(?:\/|$)/i.test(decoded) || /\.(?:py|mjs|sql|log|bak|zip|tgz|tex)$/i.test(decoded) || /\/(?:README|CONTINUATION|MASTER-TO-DO|START-HERE|PATCH-\d)[^/]*\.(?:md|csv|txt)$/i.test(decoded)) return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
    if (p.startsWith("/api/") && !["GET", "HEAD", "OPTIONS"].includes(request.method) && (request.headers.has("origin") && request.headers.get("origin") !== url.origin || request.headers.get("sec-fetch-site") === "cross-site")) return Response.json({ ok: false, error: "origin" }, { status: 403 });
    if (p === "/__raf_test_config") return Response.json({ mode: "hosted", base: url.origin }, { headers: { "cache-control": "no-store" } });
    const testFrame = request.headers.get("x-raf-test") === "1";
    if (testFrame && p.startsWith("/api/")) return Response.json({ ok: false, error: "test_mode" }, { status: 403, headers: { "cache-control": "no-store" } });
    const testScreen = testFrame || url.searchParams.get("raf_test") === "1";
    if ((p === "/" || p === "/index.html") && url.searchParams.has("motion-preview") && /[?&]raf_test=1/.test(request.headers.get("referer") || "")) return new Response('<!doctype html><meta charset="utf-8"><title></title>', { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "vary": "Referer" } });
    if (request.method !== "OPTIONS" && !testScreen) {
      const maintOpen = p === "/raf-maintenance.html" || p === "/raf-maintenance" || p === "/raf-server-admin-login" || p === "/raf-maintenance.css" || p === "/api/b/maintenance" || p.startsWith("/api/access/") || p === "/admin" || p === "/admin.html" || p === "/raf-server-admin-login.html" || p.startsWith("/assets/") || p === "/favicon.ico" || p === "/manifest.webmanifest" || p === "/sw.js" || p === "/raf-offline-sw.js";
      if (!maintOpen) {
        const st = await maintenanceState(env);
        if (st.enabled && !await isAdmin(request, env)) return await maintenancePage(env, url, st);
      }
    }
    if (p === "/" || p === "/index.html") return serveSeeded(request, env, "index.html", void 0, testScreen || request.headers.get("sec-fetch-dest") === "iframe" && /[?&]raf_test=1/.test(request.headers.get("referer") || ""));
    if (testScreen && (p === "/admin" || p === "/admin.html")) return serveSeeded(request, env, "admin.html", false, true);
    if (p === "/admin" || p === "/admin.html") {
      const access = await this._fetch(new Request(new URL("/api/access/me", url.origin), { headers: request.headers }), env);
      const who = await access.json();
      if (!["owner", "employee"].includes(who.role)) return env.ASSETS.fetch(new Request(new URL("/raf-server-admin-login.html", url.origin)));
      return serveSeeded(request, env, "admin.html");
    }
    if (p.startsWith("/assets/") && request.method === "GET" && /[?&]raf_test=1/.test(request.headers.get("referer") || "")) {
      const dest = request.headers.get("sec-fetch-dest") || "";
      const lightHeaders = { "cache-control": "no-store", "vary": "Referer" };
      if (dest === "image") {
        const icon = p.match(/^\/assets\/ui-icons\/([^/]+\.(?:png|webp))$/i);
        if (icon) {
          const small = await env.ASSETS.fetch(new Request(new URL("/assets/ui-icons-small/" + icon[1], url.origin), { method: "GET" }));
          if (small.ok) return new Response(small.body, { status: 200, headers: { ...lightHeaders, "content-type": small.headers.get("content-type") || "image/png" } });
        }
        if (/\.(?:png|jpe?g|webp|gif|svg)$/i.test(p)) return new Response(Uint8Array.from(atob("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"), (c) => c.charCodeAt(0)), { status: 200, headers: { ...lightHeaders, "content-type": "image/gif" } });
      }
      if (dest === "video" || /\.mp4$/i.test(p)) return new Response("", { status: 404, headers: lightHeaders });
    }
    if (p.startsWith("/books/")) return bookLanding(request, env);
    if (p === "/api/b/admin/draft-rules") return handleDraftRules(request, env, await resolveAccessIdentity(request, env));
    if (p.startsWith("/api/b/admin/")) return handleAdminExtras(request, env, await resolveAccessIdentity(request, env));
    if (p === "/api/b/bundle" || p.startsWith("/api/b/bundle/")) return handleBundle(request, env, await resolveAccessIdentity(request, env));
    if (p.startsWith("/api/b/chat/")) return handleChat(request, env, await resolveAccessIdentity(request, env));
    if (p.startsWith("/api/b/reviews")) return handleReviews(request, env, await resolveAccessIdentity(request, env));
    if (p.startsWith("/api/b/loans/")) return handleLoans(request, env, await resolveAccessIdentity(request, env));
    if (p.startsWith("/api/b/account/")) return handleAccount(request, env, await resolveAccessIdentity(request, env));
    if (p === "/api/b/points" && request.method === "GET") {
      const noStore = { "cache-control": "no-store" };
      const cid = await custSession(request, env);
      if (!cid) return Response.json({ ok: false }, { status: 401, headers: noStore });
      const c = await env.DB.prepare("SELECT points FROM full_customers WHERE id=?").bind(cid).first();
      let rows = [];
      try {
        rows = (await env.DB.prepare("SELECT delta,reason,created_at FROM full_points_ledger WHERE customer_id=? ORDER BY id DESC LIMIT 100").bind(cid).all()).results;
      } catch (_) {
      }
      return Response.json({ ok: true, balance: Number(c && c.points) || 0, history: rows }, { headers: noStore });
    }
    if (p === "/api/b/game-values" && request.method === "GET") {
      const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key='raf-game-values-p194'").first().catch(() => null);
      let v = {};
      try {
        v = row ? JSON.parse(row.value) : {};
      } catch (_) {
      }
      return Response.json(v, { headers: { "cache-control": "no-store" } });
    }
    if (p === "/api/admin/game-values" && request.method === "POST") {
      if (!await isAdmin(request, env)) return Response.json({ ok: false }, { status: 401 });
      const b = await request.json().catch(() => null);
      const num = /* @__PURE__ */ __name2((x) => {
        const n = Number(x);
        return Number.isFinite(n) && n >= 0 && n <= 1e6 ? n : null;
      }, "num");
      const out4 = {};
      if (b && b.builder17) {
        const g = {}, src = b.builder17.g || {};
        for (const k of Object.keys(src)) {
          const n = num(src[k]);
          if (n === null) return Response.json({ ok: false, error: "bad_value", field: k }, { status: 400 });
          g[k] = n;
        }
        const stages = [];
        const st = Array.isArray(b.builder17.stages) ? b.builder17.stages : [];
        if (st.length > 30) return Response.json({ ok: false, error: "too_many_stages" }, { status: 400 });
        for (const r of st) {
          const o = {};
          for (const k of Object.keys(r || {})) {
            const n = num(r[k]);
            if (n === null) return Response.json({ ok: false, error: "bad_value", field: k }, { status: 400 });
            o[k] = n;
          }
          stages.push(o);
        }
        out4.builder17 = { g, stages };
      }
      await env.DB.prepare("INSERT INTO full_kv (key,value,updated_at) VALUES ('raf-game-values-p194',?,datetime('now')) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=datetime('now')").bind(JSON.stringify(out4)).run();
      return Response.json({ ok: true });
    }
    if (p === "/api/b/referral/bind" && request.method === "POST") {
      const noStore = { "cache-control": "no-store" };
      const cid = await custSession(request, env);
      if (!cid) return Response.json({ ok: false, error: "login", message: "\u0633\u062C\u0651\u0644 \u062F\u062E\u0648\u0644\u0643 \u0627\u0644\u0623\u0648\u0644 \u0639\u0634\u0627\u0646 \u062A\u0633\u062A\u062E\u062F\u0645 \u0643\u0648\u062F \u0627\u0644\u062F\u0639\u0648\u0629." }, { status: 401, headers: noStore });
      const b = await request.json().catch(() => null);
      const code = String(b && b.code || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24);
      if (!code) return Response.json({ ok: false, error: "empty", message: "\u0627\u0643\u062A\u0628 \u0643\u0648\u062F \u0627\u0644\u062F\u0639\u0648\u0629." }, { status: 400, headers: noStore });
      const st = await refBindState(env, cid);
      if (!st.ok) return Response.json({ ok: false, error: "login" }, { status: 401, headers: noStore });
      if (!st.canBind) return Response.json({ ok: false, error: st.reason, message: st.reason === "bound" ? "\u062D\u0633\u0627\u0628\u0643 \u0645\u0631\u0628\u0648\u0637 \u0628\u0643\u0648\u062F \u062F\u0639\u0648\u0629 \u0628\u0627\u0644\u0641\u0639\u0644." : "\u0643\u0648\u062F \u0627\u0644\u062F\u0639\u0648\u0629 \u0628\u064A\u062A\u0642\u0628\u0644 \u0628\u0633 \u0642\u0628\u0644 \u0623\u0648\u0644 \u0637\u0644\u0628 \u0645\u0624\u0643\u062F \u0639\u0644\u0649 \u062D\u0633\u0627\u0628\u0643." }, { status: 409, headers: noStore });
      const rr = await env.DB.prepare("SELECT id,blocked FROM full_customers WHERE referral_code=?").bind(code).first();
      if (!rr || rr.blocked) return Response.json({ ok: false, error: "invalid", message: "\u0643\u0648\u062F \u0627\u0644\u062F\u0639\u0648\u0629 \u062F\u0647 \u0645\u0634 \u0635\u062D\u064A\u062D. \u0631\u0627\u062C\u0639 \u0627\u0644\u0643\u0648\u062F \u0648\u062C\u0631\u0628 \u062A\u0627\u0646\u064A." }, { status: 404, headers: noStore });
      if (rr.id === cid) return Response.json({ ok: false, error: "self", message: "\u0645\u064A\u0646\u0641\u0639\u0634 \u062A\u0633\u062A\u062E\u062F\u0645 \u0643\u0648\u062F \u0627\u0644\u062F\u0639\u0648\u0629 \u0628\u062A\u0627\u0639\u0643." }, { status: 400, headers: noStore });
      await env.DB.prepare("UPDATE full_customers SET referred_by=? WHERE id=? AND (referred_by IS NULL OR referred_by='')").bind(rr.id, cid).run();
      try {
        await env.DB.prepare("INSERT INTO full_referrals (referrer_id,referred_id,code) VALUES (?,?,?)").bind(rr.id, cid, code).run();
      } catch (_) {
      }
      return Response.json({ ok: true, message: "\u062A\u0645 \u0631\u0628\u0637 \u0643\u0648\u062F \u0627\u0644\u062F\u0639\u0648\u0629. \u0627\u0644\u0646\u0642\u0627\u0637 \u0628\u062A\u062A\u062D\u0633\u0628 \u0644\u0645\u0627 \u0637\u0644\u0628\u0643 \u064A\u062A\u0623\u0643\u062F." }, { headers: noStore });
    }
    if (p === "/api/b/referral" && request.method === "GET") {
      const noStore = { "cache-control": "no-store" };
      const cid = await custSession(request, env);
      if (!cid) return Response.json({ ok: false }, { status: 401, headers: noStore });
      const c = await env.DB.prepare("SELECT id,username,display_name,referral_code FROM full_customers WHERE id=?").bind(cid).first();
      if (!c) return Response.json({ ok: false }, { status: 401, headers: noStore });
      const code = await ensureRefCode(env, cid, c.referral_code);
      let site = {};
      try {
        const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
        site = row ? JSON.parse(row.value) : {};
      } catch (_) {
      }
      let invites = [];
      try {
        invites = (await env.DB.prepare("SELECT r.referred_id, r.created_at, COALESCE(c.display_name,'') AS display_name, COALESCE(c.username,'') AS username, (SELECT COUNT(*) FROM full_referral_awards a WHERE a.referred_id=r.referred_id AND a.referrer_id=r.referrer_id) AS qualified, (SELECT COALESCE(SUM(points),0) FROM full_referral_awards a WHERE a.referred_id=r.referred_id AND a.referrer_id=r.referrer_id) AS points FROM full_referrals r LEFT JOIN full_customers c ON c.id=r.referred_id WHERE r.referrer_id=? ORDER BY r.id DESC LIMIT 200").bind(cid).all()).results || [];
      } catch (_) {
      }
      const bs = await refBindState(env, cid).catch(() => ({}));
      return Response.json({ ok: true, code, link: url.origin + "/?ref=" + code, canBind: !!bs.canBind, settings: referralSettings(site), invites: invites.map((r) => ({ name: r.display_name || r.username || "\u0642\u0627\u0631\u0626", qualified: Number(r.qualified) || 0, points: Number(r.points) || 0, joinedAt: r.created_at })) }, { headers: noStore });
    }
    if ((p === "/api/b/stats" || p === "/api/b/orders.csv") && request.method === "GET") {
      const noStore = { "cache-control": "no-store" };
      if (!await isAdmin(request, env)) return Response.json({ ok: false }, { status: 401, headers: noStore });
      const one = /* @__PURE__ */ __name2(async (sql, ...b) => {
        try {
          return await env.DB.prepare(sql).bind(...b).first();
        } catch (_) {
          return null;
        }
      }, "one");
      if (p === "/api/b/stats") {
        const orders = await one("SELECT COUNT(*) n FROM full_orders"), today = await one("SELECT COUNT(*) n FROM full_orders WHERE date(created_at)=date('now')"), cust = await one("SELECT COUNT(*) n FROM full_customers");
        let byStatus = [], low = [], reqNew = null;
        try {
          byStatus = (await env.DB.prepare("SELECT status,COUNT(*) n FROM full_orders GROUP BY status").all()).results;
        } catch (_) {
        }
        try {
          low = (await env.DB.prepare("SELECT product_id,title,stock FROM full_inventory WHERE stock<=3 ORDER BY stock ASC LIMIT 30").all()).results;
        } catch (_) {
        }
        reqNew = await one("SELECT COUNT(*) n FROM full_b_requests WHERE status='new'");
        return Response.json({ ok: true, orders: orders && orders.n, ordersToday: today && today.n, customers: cust && cust.n, byStatus, lowStock: low, newRequests: reqNew ? reqNew.n : 0 }, { headers: noStore });
      }
      let rows = [];
      try {
        rows = (await env.DB.prepare("SELECT id,created_at,status,customer_phone FROM full_orders ORDER BY id DESC LIMIT 5000").all()).results;
      } catch (_) {
      }
      const q = /* @__PURE__ */ __name2((v) => {
        let t = String(v == null ? "" : v);
        if (/^[=+\-@]/.test(t)) t = "'" + t;
        return '"' + t.replace(/"/g, '""') + '"';
      }, "q");
      const csv = "\uFEFFid,created_at,status,customer_phone\n" + rows.map((r) => [r.id, r.created_at, r.status, r.customer_phone].map(q).join(",")).join("\n");
      return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="orders.csv"', ...noStore } });
    }
    if (p === "/sitemap.xml" && request.method === "GET") {
      const seed = await getSeed(env, false, await custSession(request, env));
      let site = seed["el3rab-v2-site-data"];
      if (typeof site === "string") {
        try {
          site = JSON.parse(site);
        } catch (_) {
          site = {};
        }
      }
      const base = url.origin, esc = /* @__PURE__ */ __name2((v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;"), "esc");
      const urls = ["/", "/raf-play", "/raf-reader", "/raf-tools", "/raf-request"].map((u) => base + u);
      for (const b of (site && site.products || []).slice(0, 2e3)) {
        if (b && b.id && !/gift|sticker/i.test(String(b.type || "") + String(b.category || ""))) urls.push(base + bookPath(b));
      }
      return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.map((u) => "<url><loc>" + esc(u) + "</loc></url>").join("") + "</urlset>", { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
    }
    if (p === "/api/b/req" || p === "/api/b/req/done") {
      const KINDS2 = ["subscription", "cart_bargain", "challenge", "restock", "waitlist", "extend", "sell_used", "buyback", "rare_offer", "missing_book", "report_review", "student", "partner", "referral", "other"];
      const ensure = /* @__PURE__ */ __name2(() => env.DB.prepare("CREATE TABLE IF NOT EXISTS full_b_requests (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, ref TEXT, contact TEXT, note TEXT, status TEXT NOT NULL DEFAULT 'new', created_at INTEGER NOT NULL)").run(), "ensure");
      const noStore = { "cache-control": "no-store" };
      if (p === "/api/b/req" && request.method === "POST") {
        const ip = request.headers.get("CF-Connecting-IP") || "unknown";
        const rl = await rateLimit2(env, "breq:" + ip, 10, 600);
        if (rl.limited) return Response.json({ ok: false, error: "too_many" }, { status: 429, headers: noStore });
        const b = await request.json().catch(() => null);
        if (!b || typeof b !== "object") return Response.json({ ok: false, error: "bad_request" }, { status: 400, headers: noStore });
        const kind = String(b.kind || "");
        if (!KINDS2.includes(kind)) return Response.json({ ok: false, error: "bad_kind" }, { status: 400, headers: noStore });
        const cut = /* @__PURE__ */ __name2((v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n), "cut");
        const ref = cut(b.ref, 200), contact = cut(b.contact, 120), note = cut(b.note, 500);
        if (!ref && !note) return Response.json({ ok: false, error: "empty" }, { status: 400, headers: noStore });
        await ensure();
        await env.DB.prepare("INSERT INTO full_b_requests (kind,ref,contact,note,created_at) VALUES (?,?,?,?,?)").bind(kind, ref, contact, note, Date.now()).run();
        return Response.json({ ok: true }, { headers: noStore });
      }
      if (!await isAdmin(request, env)) return Response.json({ ok: false }, { status: 401, headers: noStore });
      await ensure();
      if (p === "/api/b/req" && request.method === "GET") {
        const rows = await env.DB.prepare("SELECT id,kind,ref,contact,note,status,created_at FROM full_b_requests ORDER BY id DESC LIMIT 300").all();
        return Response.json({ ok: true, requests: rows.results }, { headers: noStore });
      }
      if (p === "/api/b/req/done" && request.method === "POST") {
        const b = await request.json().catch(() => ({}));
        const id = Number(b.id);
        if (!Number.isInteger(id)) return Response.json({ ok: false }, { status: 400, headers: noStore });
        await env.DB.prepare("UPDATE full_b_requests SET status=? WHERE id=?").bind(b.status === "new" ? "new" : "done", id).run();
        return Response.json({ ok: true }, { headers: noStore });
      }
    }
    if (p === "/api/service-request" && request.method === "POST") {
      const noStore = { "cache-control": "no-store" };
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const rl = await rateLimit2(env, "svcreq:" + ip, 8, 600);
      if (rl.limited) return Response.json({ ok: false, error: "too_many" }, { status: 429, headers: noStore });
      const b = await request.json().catch(() => null);
      if (!b || typeof b !== "object") return Response.json({ ok: false, error: "bad_request" }, { status: 400, headers: noStore });
      const KEYS = ["reader-book-request", "rental-recommendation"];
      const serviceKey = String(b.serviceKey || "");
      if (!KEYS.includes(serviceKey)) return Response.json({ ok: false, error: "bad_service" }, { status: 400, headers: noStore });
      const cut = /* @__PURE__ */ __name2((v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n), "cut");
      const details = {};
      if (b.details && typeof b.details === "object") {
        for (const [k, v] of Object.entries(b.details)) {
          if (typeof v === "string") details[cut(k, 24)] = cut(v, 600);
          else if (typeof v === "number" && Number.isFinite(v)) details[cut(k, 24)] = v;
        }
      }
      const title = cut(details.title, 120), note = cut(details.note, 300);
      if (!title && !note) return Response.json({ ok: false, error: "empty" }, { status: 400, headers: noStore });
      const rec = { id: serviceKey + "-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7), serviceKey, type: serviceKey === "reader-book-request" ? "\u0645\u0627 \u064A\u0637\u0644\u0628\u0647 \u0627\u0644\u0642\u0631\u0627\u0621" : "\u062A\u0631\u0634\u064A\u062D \u0643\u062A\u0627\u0628 \u0644\u0644\u0627\u0633\u062A\u0639\u0627\u0631\u0629", customer: cut(b.customer, 80) || "\u0642\u0627\u0631\u0626", phone: cut(b.phone, 40), details, createdAt: (/* @__PURE__ */ new Date()).toISOString(), status: "\u062C\u062F\u064A\u062F", source: "public" };
      const KEY3 = "el3rab-v2-service-requests";
      const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(KEY3).first();
      let list = [];
      try {
        list = row ? JSON.parse(row.value) : [];
      } catch (_) {
        list = [];
      }
      if (!Array.isArray(list)) list = [];
      const before = list.slice();
      list.push(rec);
      while (list.length > 600) list.shift();
      let payload = JSON.stringify(list);
      while (payload.length > 9e5 && list.length > 1) {
        list.shift();
        payload = JSON.stringify(list);
      }
      await env.DB.prepare("INSERT INTO full_kv (key,value,updated_at) VALUES (?,?,datetime('now')) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=datetime('now')").bind(KEY3, payload).run();
      try {
        await notifyServiceRequestChanges(env, before, list);
      } catch (_) {
      }
      return Response.json({ ok: true, id: rec.id }, { headers: noStore });
    }
    if (p === "/api/b/maintenance") {
      const noStore = { "cache-control": "no-store" };
      if (request.method === "GET") return Response.json({ ok: true, maintenance: await maintenanceState(env) }, { headers: { "cache-control": "public, max-age=15" } });
      if (request.method === "POST") {
        if (!await isAdmin(request, env)) return Response.json({ ok: false }, { status: 401, headers: noStore });
        const b = await request.json().catch(() => null);
        if (!b || typeof b !== "object") return Response.json({ ok: false, error: "bad_request" }, { status: 400, headers: noStore });
        const until = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(String(b.until || "")) ? String(b.until) : "";
        const val = JSON.stringify({ enabled: b.enabled === true, until, message: String(b.message || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 200) });
        await env.DB.prepare("INSERT INTO full_kv(key,value,updated_at) VALUES(?,?,datetime('now')) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").bind(MAINT_KEY, val).run();
        MAINT_CACHE = { at: 0, val: null };
        return Response.json({ ok: true, maintenance: JSON.parse(val) }, { headers: noStore });
      }
    }
    if (p === "/api/b/season") {
      const KEY3 = "raf-season-p148", DEF = { enabled: false, manual: "", seasons: [{ key: "ramadan", from: "", to: "" }, { key: "winter", from: "", to: "" }] };
      const read = /* @__PURE__ */ __name2(async () => {
        try {
          const r = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(KEY3).first();
          const v = r && JSON.parse(r.value);
          return v && typeof v === "object" ? v : DEF;
        } catch (_) {
          return DEF;
        }
      }, "read");
      if (request.method === "GET") return Response.json({ ok: true, season: await read() }, { headers: { "cache-control": "public, max-age=30" } });
      if (request.method === "POST") {
        const noStore = { "cache-control": "no-store" };
        if (!await isAdmin(request, env)) return Response.json({ ok: false }, { status: 401, headers: noStore });
        const b = await request.json().catch(() => null);
        if (!b || typeof b !== "object") return Response.json({ ok: false, error: "bad_request" }, { status: 400, headers: noStore });
        const dt = /* @__PURE__ */ __name2((v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : "", "dt");
        const manual = ["ramadan", "winter"].includes(b.manual) ? b.manual : "";
        const seasons = ["ramadan", "winter"].map((k) => {
          const s = (Array.isArray(b.seasons) ? b.seasons : []).find((x) => x && x.key === k) || {};
          let f = dt(s.from), t = dt(s.to);
          if (!f || !t || f > t) {
            f = "";
            t = "";
          }
          return { key: k, from: f, to: t };
        });
        const wl = /* @__PURE__ */ __name2((k) => String(b.welcome && b.welcome[k] || "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, 160), "wl");
        const val = JSON.stringify({ enabled: b.enabled === true, manual, seasons, welcome: { ramadan: wl("ramadan"), winter: wl("winter") } });
        await env.DB.prepare("INSERT INTO full_kv(key,value,updated_at) VALUES(?,?,datetime('now')) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").bind(KEY3, val).run();
        return Response.json({ ok: true, season: JSON.parse(val) }, { headers: noStore });
      }
    }
    if (p === "/api/b/texts") {
      const KEY3 = "raf-notice-texts-p148", DEF = { sellerNotice: "", etaText: "" };
      const read = /* @__PURE__ */ __name2(async () => {
        try {
          const r = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(KEY3).first();
          const v = r && JSON.parse(r.value);
          return v && typeof v === "object" ? { sellerNotice: String(v.sellerNotice || "").slice(0, 300), etaText: String(v.etaText || "").slice(0, 300) } : DEF;
        } catch (_) {
          return DEF;
        }
      }, "read");
      if (request.method === "GET") return Response.json({ ok: true, texts: await read() }, { headers: { "cache-control": "public, max-age=60" } });
      if (request.method === "POST") {
        const noStore = { "cache-control": "no-store" };
        if (!await isAdmin(request, env)) return Response.json({ ok: false }, { status: 401, headers: noStore });
        const b = await request.json().catch(() => null);
        if (!b || typeof b !== "object") return Response.json({ ok: false }, { status: 400, headers: noStore });
        const cut = /* @__PURE__ */ __name2((v) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 300), "cut");
        const val = JSON.stringify({ sellerNotice: cut(b.sellerNotice), etaText: cut(b.etaText) });
        await env.DB.prepare("INSERT INTO full_kv(key,value,updated_at) VALUES(?,?,datetime('now')) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").bind(KEY3, val).run();
        return Response.json({ ok: true, texts: JSON.parse(val) }, { headers: noStore });
      }
    }
    if (p === "/api/b/gift/admin" || p === "/api/b/gift/open") {
      const noStore = { "cache-control": "no-store" };
      const SK = "raf-gift-extras-p148";
      const settings = /* @__PURE__ */ __name2(async () => {
        try {
          const r = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(SK).first();
          const v = r ? JSON.parse(r.value) : {};
          return { linkEnabled: v.linkEnabled === true, voiceEnabled: v.voiceEnabled === true, sharedEnabled: v.sharedEnabled === true, provider: String(v.provider || "").slice(0, 60) };
        } catch (_) {
          return { linkEnabled: false, voiceEnabled: false, sharedEnabled: false, provider: "" };
        }
      }, "settings");
      const ensure = /* @__PURE__ */ __name2(() => env.DB.prepare("CREATE TABLE IF NOT EXISTS full_gift_extras (code TEXT PRIMARY KEY, token TEXT UNIQUE, scheduled_at TEXT, voice_url TEXT, send_status TEXT NOT NULL DEFAULT 'none', resend_count INTEGER NOT NULL DEFAULT 0, opened_at TEXT, open_count INTEGER NOT NULL DEFAULT 0, scanned_at TEXT, shared_json TEXT, created_at TEXT)").run(), "ensure");
      const cards = /* @__PURE__ */ __name2(async () => {
        const r = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-site-data'").first();
        let s = {};
        try {
          s = JSON.parse(r.value);
        } catch (_) {
        }
        return s && s.commerce && s.commerce.giftCards || [];
      }, "cards");
      const findCard = /* @__PURE__ */ __name2(async (code) => (await cards()).find((g) => String(g.code || "").toUpperCase() === String(code || "").toUpperCase()), "findCard");
      const newToken = /* @__PURE__ */ __name2(() => {
        const a = new Uint8Array(18);
        crypto.getRandomValues(a);
        return [...a].map((x) => x.toString(16).padStart(2, "0")).join("");
      }, "newToken");
      if (p === "/api/b/gift/open" && request.method === "GET") {
        const st = await settings();
        if (!st.linkEnabled) return Response.json({ ok: false }, { status: 404, headers: noStore });
        const ip = request.headers.get("CF-Connecting-IP") || "unknown";
        const rl = await rateLimit2(env, "giftopen:" + ip, 60, 600);
        if (rl.limited) return Response.json({ ok: false }, { status: 429, headers: noStore });
        const t = String(url.searchParams.get("t") || "");
        if (!/^[a-f0-9]{36}$/.test(t)) return Response.json({ ok: false }, { status: 404, headers: noStore });
        await ensure();
        const row = await env.DB.prepare("SELECT * FROM full_gift_extras WHERE token=?").bind(t).first();
        if (!row) return Response.json({ ok: false }, { status: 404, headers: noStore });
        const card = await findCard(row.code);
        if (!card || card.active === false) return Response.json({ ok: false }, { status: 404, headers: noStore });
        const nowIso = (/* @__PURE__ */ new Date()).toISOString(), qr = url.searchParams.get("src") === "qr";
        await env.DB.prepare("UPDATE full_gift_extras SET open_count=open_count+1, opened_at=COALESCE(opened_at,?), scanned_at=CASE WHEN ? THEN COALESCE(scanned_at,?) ELSE scanned_at END WHERE token=?").bind(nowIso, qr ? 1 : 0, nowIso, t).run();
        let shared = [];
        if (st.sharedEnabled) {
          try {
            shared = JSON.parse(row.shared_json || "[]");
          } catch (_) {
          }
        }
        return Response.json({ ok: true, gift: { recipient: String(card.recipient || ""), sender: String(card.sender || ""), code: String(card.code || ""), balance: Number(card.balance) || 0, voiceUrl: st.voiceEnabled && /^https:\/\//.test(row.voice_url || "") ? row.voice_url : "", shared } }, { headers: noStore });
      }
      if (p === "/api/b/gift/admin") {
        if (!await isAdmin(request, env)) return Response.json({ ok: false }, { status: 401, headers: noStore });
        await ensure();
        if (request.method === "GET") {
          const rows = (await env.DB.prepare("SELECT * FROM full_gift_extras ORDER BY created_at DESC LIMIT 200").all()).results;
          const all = await cards();
          return Response.json({ ok: true, settings: await settings(), cards: all.slice(0, 300).map((g) => ({ code: g.code, recipient: g.recipient || "", balance: Number(g.balance) || 0 })), rows: rows.map((r) => ({ code: r.code, token: r.token, scheduledAt: r.scheduled_at || "", voiceUrl: r.voice_url || "", sendStatus: r.send_status, resendCount: r.resend_count, openedAt: r.opened_at || "", openCount: r.open_count, scannedAt: r.scanned_at || "", shared: (() => {
            try {
              return JSON.parse(r.shared_json || "[]");
            } catch (_) {
              return [];
            }
          })() })) }, { headers: noStore });
        }
        if (request.method === "POST") {
          const b = await request.json().catch(() => null);
          if (!b) return Response.json({ ok: false }, { status: 400, headers: noStore });
          if (b.action === "settings") {
            const val = JSON.stringify({ linkEnabled: b.linkEnabled === true, voiceEnabled: b.voiceEnabled === true, sharedEnabled: b.sharedEnabled === true, provider: String(b.provider || "").slice(0, 60) });
            await env.DB.prepare("INSERT INTO full_kv(key,value,updated_at) VALUES(?,?,datetime('now')) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").bind(SK, val).run();
            return Response.json({ ok: true, settings: await settings() }, { headers: noStore });
          }
          const card = await findCard(b.code);
          if (!card) return Response.json({ ok: false, error: "no_card" }, { status: 404, headers: noStore });
          const code = String(card.code).toUpperCase();
          let row = await env.DB.prepare("SELECT * FROM full_gift_extras WHERE code=?").bind(code).first();
          if (!row) {
            await env.DB.prepare("INSERT INTO full_gift_extras(code,token,created_at) VALUES(?,?,?)").bind(code, newToken(), (/* @__PURE__ */ new Date()).toISOString()).run();
            row = await env.DB.prepare("SELECT * FROM full_gift_extras WHERE code=?").bind(code).first();
          }
          if (b.action === "meta") {
            const sch = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(String(b.scheduledAt || "")) ? String(b.scheduledAt) : "";
            const voice = /^https:\/\/[^\s]{1,400}$/.test(String(b.voiceUrl || "")) ? String(b.voiceUrl) : "";
            const shared = (Array.isArray(b.shared) ? b.shared : []).slice(0, 20).map((x) => ({ name: String(x && x.name || "").replace(/[\u0000-\u001f]/g, " ").slice(0, 60), amount: Math.max(0, Number(x && x.amount) || 0) })).filter((x) => x.name);
            await env.DB.prepare("UPDATE full_gift_extras SET scheduled_at=?,voice_url=?,shared_json=?,send_status=? WHERE code=?").bind(sch, voice, JSON.stringify(shared), sch ? "scheduled-not-sent" : "none", code).run();
          } else if (b.action === "resend") {
            await env.DB.prepare("UPDATE full_gift_extras SET resend_count=resend_count+1, send_status='resend-requested-not-sent' WHERE code=?").bind(code).run();
          } else return Response.json({ ok: false }, { status: 400, headers: noStore });
          row = await env.DB.prepare("SELECT * FROM full_gift_extras WHERE code=?").bind(code).first();
          return Response.json({ ok: true, link: url.origin + "/raf-gift.html?t=" + row.token, sendStatus: row.send_status, resendCount: row.resend_count }, { headers: noStore });
        }
      }
    }
    if (p === "/api/b/roles") {
      const KEY3 = "raf-role-templates-p148", noStore = { "cache-control": "no-store" };
      if (!await isAdmin(request, env)) return Response.json({ ok: false }, { status: 401, headers: noStore });
      const read = /* @__PURE__ */ __name2(async () => {
        try {
          const r = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(KEY3).first();
          const v = r ? JSON.parse(r.value) : [];
          return Array.isArray(v) ? v : [];
        } catch (_) {
          return [];
        }
      }, "read");
      if (request.method === "GET") return Response.json({ ok: true, roles: await read() }, { headers: noStore });
      if (request.method === "POST") {
        const b = await request.json().catch(() => null);
        if (!b || !Array.isArray(b.roles)) return Response.json({ ok: false }, { status: 400, headers: noStore });
        const roles = b.roles.slice(0, 20).map((r) => ({ name: String(r && r.name || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 50), panels: (Array.isArray(r && r.panels) ? r.panels : []).filter((x) => typeof x === "string" && /^[a-zA-Z][a-zA-Z0-9]{0,70}$/.test(x)).slice(0, 100), actions: (Array.isArray(r && r.actions) ? r.actions : []).filter((a) => ["create", "edit", "delete"].includes(a)) })).filter((r) => r.name);
        await env.DB.prepare("INSERT INTO full_kv(key,value,updated_at) VALUES(?,?,datetime('now')) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").bind(KEY3, JSON.stringify(roles)).run();
        return Response.json({ ok: true, roles }, { headers: noStore });
      }
    }
    if (p === "/api/b/features") {
      const KEY3 = "raf-features-p148", noStore = { "cache-control": "no-store" };
      const DEF = { challenge: { enabled: false, books: 0, points: 0 }, subscription: { enabled: false, plans: [] }, cartBargain: { enabled: false }, cod: { enabled: false, template: "", provider: "" }, weeklyReport: { enabled: false, driveFolder: "" } };
      const clean4 = /* @__PURE__ */ __name2((v) => {
        v = v && typeof v === "object" ? v : {};
        const t = /* @__PURE__ */ __name2((x, n2) => String(x == null ? "" : x).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n2), "t");
        const n = /* @__PURE__ */ __name2((x, m) => Math.max(0, Math.min(m, Math.floor(Number(x) || 0))), "n");
        return {
          challenge: { enabled: !!(v.challenge && v.challenge.enabled), books: n(v.challenge && v.challenge.books, 100), points: n(v.challenge && v.challenge.points, 1e6) },
          subscription: { enabled: !!(v.subscription && v.subscription.enabled), plans: (Array.isArray(v.subscription && v.subscription.plans) ? v.subscription.plans : []).slice(0, 6).map((x) => ({ name: t(x && x.name, 60), borrows: n(x && x.borrows, 100), price: n(x && x.price, 1e6) })).filter((x) => x.name) },
          cartBargain: { enabled: !!(v.cartBargain && v.cartBargain.enabled) },
          cod: { enabled: !!(v.cod && v.cod.enabled), template: t(v.cod && v.cod.template, 300), provider: t(v.cod && v.cod.provider, 60) },
          weeklyReport: { enabled: !!(v.weeklyReport && v.weeklyReport.enabled), driveFolder: t(v.weeklyReport && v.weeklyReport.driveFolder, 200) }
        };
      }, "clean");
      const read = /* @__PURE__ */ __name2(async () => {
        try {
          const r = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(KEY3).first();
          return r ? clean4(JSON.parse(r.value)) : clean4(DEF);
        } catch (_) {
          return clean4(DEF);
        }
      }, "read");
      if (request.method === "GET") {
        const f = await read();
        const admin = await isAdmin(request, env);
        const pub = admin ? f : { challenge: f.challenge, subscription: f.subscription, cartBargain: f.cartBargain };
        return Response.json({ ok: true, features: pub }, { headers: admin ? noStore : { "cache-control": "public, max-age=60" } });
      }
      if (request.method === "POST") {
        if (!await isAdmin(request, env)) return Response.json({ ok: false }, { status: 401, headers: noStore });
        const b = await request.json().catch(() => null);
        if (!b) return Response.json({ ok: false }, { status: 400, headers: noStore });
        const f = clean4(b);
        await env.DB.prepare("INSERT INTO full_kv(key,value,updated_at) VALUES(?,?,datetime('now')) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").bind(KEY3, JSON.stringify(f)).run();
        return Response.json({ ok: true, features: f }, { headers: noStore });
      }
    }
    if (p === "/api/seed" && request.method === "GET") {
      const who = await resolveAccessIdentity(request, env);
      return Response.json(await getSeed(env, who?.role === "owner", who?.role === "customer" ? String(who.customerId || "") : null), { headers: { "cache-control": "no-store" } });
    }
    if (p === "/api/notes/event" && request.method === "POST") {
      const b = await request.json().catch(() => null);
      const id = String(b?.id || "");
      if (!/^[\w-]{1,120}$/.test(id) || !["view", "save"].includes(b?.action)) return Response.json({ ok: false }, { status: 400 });
      const r = await env.DB.prepare("SELECT value FROM full_kv WHERE key='raf-public-bulletins-p127'").first();
      let notes = [];
      try {
        notes = JSON.parse(r?.value || "[]");
      } catch {
      }
      if (!notes.some((n) => n.id === id && n.visibility === "public")) return Response.json({ ok: false }, { status: 404 });
      const cid = await custSession(request, env);
      if (b.action === "save") {
        if (!cid) return Response.json({ ok: false }, { status: 401 });
        await env.DB.prepare("INSERT OR IGNORE INTO full_note_saves (note_id,customer_id) VALUES (?,?)").bind(id, cid).run();
        return Response.json({ ok: true });
      }
      const visitor = (request.headers.get("cookie") || "").match(/raf_note_visit=([\w-]+)/)?.[1] || crypto.randomUUID();
      const hash = await sha256hex3((cid ? "customer:" + cid : "visitor:" + visitor) + env.SESSION_SECRET);
      await env.DB.prepare("INSERT OR IGNORE INTO full_note_views (note_id,visitor_hash,day,customer_id) VALUES (?,?,?,?)").bind(id, hash, (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), cid || null).run();
      return Response.json({ ok: true }, { headers: { "set-cookie": `raf_note_visit=${visitor}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000` } });
    }
    if (p === "/api/admin/notes/stats" && request.method === "GET") {
      if (!await isAdmin(request, env)) return Response.json({ ok: false }, { status: 403 });
      const views = (await env.DB.prepare("SELECT note_id,COUNT(*) AS views,COUNT(DISTINCT visitor_hash) AS visitors FROM full_note_views GROUP BY note_id").all()).results;
      const saves = (await env.DB.prepare("SELECT note_id,COUNT(*) AS saves FROM full_note_saves GROUP BY note_id").all()).results;
      return Response.json({ ok: true, views, saves });
    }
    if (p === "/api/orders" && request.method === "POST") {
      if (env.HOSTED_ORDERS === "1") return Response.json({ ok: false, error: "use_hosted_checkout" }, { status: 410 });
      const body2 = await request.json().catch(() => null);
      if (!body2 || !body2.payload) return Response.json({ ok: false, error: "bad request" }, { status: 400 });
      await env.DB.prepare("INSERT INTO full_orders (customer_phone,payload) VALUES (?,?)").bind(String(body2.phone || ""), JSON.stringify(body2.payload)).run();
      return Response.json({ ok: true });
    }
    if (p.startsWith("/api/bargain/")) return handleBargain(request, env, await resolveAccessIdentity(request, env));
    if (p === "/api/admin/settings" && ["GET", "POST"].includes(request.method)) return settingsCommand(request, env, await resolveAccessIdentity(request, env));
    if (p === "/api/admin/staff" && ["GET", "POST"].includes(request.method)) return staffCommand(request, env);
    if (p === "/api/staff/profile" && request.method === "POST") {
      const who = await resolveAccessIdentity(request, env);
      if (who?.role !== "employee") return Response.json({ ok: false }, { status: 401 });
      const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-employee-accounts'").first();
      let rows = [];
      try {
        rows = JSON.parse(row?.value || "[]");
      } catch {
      }
      const employee = Array.isArray(rows) ? rows.find((e) => e.id === who.employee.id && !e.blocked) : null;
      if (!employee) return Response.json({ ok: false }, { status: 401 });
      const b = await request.json().catch(() => ({}));
      if (b.password) {
        if (String(b.password).length < 8 || String(b.password).length > 128 || !await staffCredentialOk(String(b.currentPassword || ""), employee)) return Response.json({ ok: false, error: "current_password" }, { status: 400 });
        employee.passRecord = await makePassRecord(String(b.password));
        delete employee.passwordHash;
      }
      employee.name = String(b.name || employee.name || "").trim().slice(0, 100);
      employee.personalColors = { accent: /^#[a-f0-9]{6}$/i.test(b.accent || "") ? b.accent : "#31574b", background: /^#[a-f0-9]{6}$/i.test(b.background || "") ? b.background : "#fff9ee" };
      const changed = await env.DB.prepare("UPDATE full_kv SET value=?,updated_at=datetime('now') WHERE key='el3rab-v2-employee-accounts' AND value=?").bind(JSON.stringify(rows), row.value).run();
      if (!changed.meta?.changes) return Response.json({ ok: false, error: "changed_retry" }, { status: 409 });
      const safe2 = safeEmployee(employee);
      return Response.json({ ok: true, employee: safe2 }, { headers: b.password ? { "set-cookie": "raf_employee=" + await staffToken(employee, env) + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800" } : {} });
    }
    if (p === "/api/visit" && request.method === "POST") return visitCommand(request, env, null);
    if (p === "/api/visits" && request.method === "GET") return visitCommand(request, env, await resolveAccessIdentity(request, env));
    if (p === "/api/access/me") {
      const who = await resolveAccessIdentity(request, env);
      return who ? Response.json({ ok: true, ...who }, { headers: { "cache-control": "no-store" } }) : Response.json({ ok: false }, { status: 401, headers: { "cache-control": "no-store" } });
    }
    if (p === "/api/access/login" && request.method === "POST") {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const rl = await rateLimit2(env, "access:" + ip, 12, 600);
      if (rl.limited) return Response.json({ ok: false, error: "too_many_attempts" }, { status: 429 });
      const b = await request.json().catch(() => ({})), identity = String(b.identity || "").trim().toLowerCase(), pw = String(b.password || "");
      if (!pw) return Response.json({ ok: false }, { status: 401 });
      const uni = await env.DB.prepare("SELECT value FROM full_kv WHERE key='universal_enabled'").first();
      const master = false; // Staging override disabled in shared source.
      const ownerRecord = await env.DB.prepare("SELECT value FROM full_kv WHERE key='admin_pass_sha256'").first();
      if (!identity && !ownerRecord) return Response.json({ ok: false, error: "not_provisioned" }, { status: 503 });
      if (!identity && ownerRecord && (master || (await verifyPassword(pw, ownerRecord.value)).ok)) {
        const token = await sign("admin:" + Date.now(), env.SESSION_SECRET);
        const headers2 = new Headers({ "content-type": "application/json" });
        headers2.append("set-cookie", `raf_admin=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800`);
        headers2.append("set-cookie", "raf_employee=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
        headers2.append("set-cookie", "raf_cust=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
        return new Response(JSON.stringify({ ok: true, role: "owner" }), { headers: headers2 });
      }
      if (!identity) return Response.json({ ok: false }, { status: 401 });
      const c = await env.DB.prepare("SELECT * FROM full_customers WHERE username=? OR email=? OR phone=?").bind(identity, identity, identity).first();
      if (c && !c.blocked && (master || (await verifyPassword(pw, c.pass_record || "")).ok)) {
        const t = await newCustSession(env, c.id);
        return new Response(JSON.stringify({ ok: true, role: "customer", account: pubCust(c) }), { headers: customerHeaders(t) });
      }
      const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key='el3rab-v2-employee-accounts'").first();
      let employees = [];
      try {
        employees = JSON.parse(row?.value || "[]");
      } catch (_) {
      }
      const employee = employees.find((e) => String(e.username || "").toLowerCase() === identity);
      if (employee && !employee.blocked && (master || await staffCredentialOk(pw, employee))) {
        if (!master && !employee.passRecord) {
          const original = row.value;
          employee.passRecord = await makePassRecord(pw);
          delete employee.passwordHash;
          const changed = await env.DB.prepare("UPDATE full_kv SET value=? WHERE key='el3rab-v2-employee-accounts' AND value=?").bind(JSON.stringify(employees), original).run();
          if (!changed.meta?.changes) return Response.json({ ok: false, error: "staff_conflict" }, { status: 409 });
        }
        const safe2 = safeEmployee(employee);
        const token = await staffToken(employee, env);
        try {
          const dev = await Promise.resolve().then(() => (init_login_devices(), login_devices_exports));
          const job = dev.recordLogin(env, request, "staff:" + employee.id, "staff");
          if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(job);
          else await job;
        } catch (_) {
        }
        const headers2 = new Headers({ "content-type": "application/json" });
        headers2.append("set-cookie", `raf_employee=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800`);
        headers2.append("set-cookie", "raf_admin=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
        headers2.append("set-cookie", "raf_cust=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
        return new Response(JSON.stringify({ ok: true, role: "employee", employee: safe2 }), { headers: headers2 });
      }
      return Response.json({ ok: false, error: "invalid_login" }, { status: 401 });
    }
    if (p === "/api/admin/login" && request.method === "POST") {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const rl = await rateLimit2(env, "login:admin:" + ip, 8, 600);
      if (rl.limited) return Response.json({ ok: false, error: "too_many_attempts" }, { status: 429, headers: { "retry-after": String(rl.retryAfter) } });
      const body2 = await request.json().catch(() => ({}));
      const pw = String(body2.password || "");
      if (!pw) return Response.json({ ok: false }, { status: 401 });
      const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key='admin_pass_sha256'").first();
      if (!row) {
        return Response.json({ ok: false, error: "not_provisioned" }, { status: 503 });
      } else {
        const v = await verifyPassword(pw, row.value);
        let ok2 = v.ok;
        if (!ok2) {
          const uni = await env.DB.prepare("SELECT value FROM full_kv WHERE key='universal_enabled'").first();
          ok2 = false; // Staging override disabled in shared source.
        }
        if (!ok2) return Response.json({ ok: false }, { status: 401 });
        if (v.upgrade) await env.DB.prepare("UPDATE full_kv SET value=?,updated_at=datetime('now') WHERE key='admin_pass_sha256'").bind(v.upgrade).run();
      }
      const token = await sign("admin:" + Date.now(), env.SESSION_SECRET);
      try {
        const dev = await Promise.resolve().then(() => (init_login_devices(), login_devices_exports));
        const job = dev.recordLogin(env, request, "staff:owner", "staff");
        if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(job);
        else await job;
      } catch (_) {
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json", "set-cookie": `raf_admin=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800` } });
    }
    if (p === "/api/auth/signup" && request.method === "POST") {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const rl = await rateLimit2(env, "signup:" + ip, 10, 3600);
      if (rl.limited) return Response.json({ ok: false, error: "too_many_attempts" }, { status: 429, headers: { "retry-after": String(rl.retryAfter) } });
      const b = await request.json().catch(() => null);
      const username = String(b?.username || "").trim().toLowerCase(), email = String(b?.email || "").trim().toLowerCase(), phone = String(b?.phone || "").trim(), dn = String(b?.displayName || "").trim(), pw = String(b?.password || "");
      if (!username || !pw || pw.length < 8) return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
      const dupe = await env.DB.prepare("SELECT id FROM full_customers WHERE username=? OR (email!='' AND email=?) OR (phone!='' AND phone=?)").bind(username, email, phone).first();
      if (dupe) return Response.json({ ok: false, error: "taken" }, { status: 409 });
      const id = "reader-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7);
      await env.DB.prepare("INSERT INTO full_customers (id,username,email,phone,display_name,pass_record) VALUES (?,?,?,?,?,?)").bind(id, username, email, phone, dn, await makePassRecord(pw)).run();
      const refIn = String(b?.ref || "").trim().toUpperCase().slice(0, 20);
      if (refIn) {
        try {
          const rr = await env.DB.prepare("SELECT id,blocked FROM full_customers WHERE referral_code=?").bind(refIn).first();
          if (rr && !rr.blocked && rr.id !== id) {
            await env.DB.prepare("UPDATE full_customers SET referred_by=? WHERE id=?").bind(rr.id, id).run();
            await env.DB.prepare("INSERT INTO full_referrals (referrer_id,referred_id,code) VALUES (?,?,?)").bind(rr.id, id, refIn).run();
          }
        } catch (_) {
        }
      }
      await rosterUpsert(env, { id, username, email, phone, displayName: dn, points: 0, readingList: [], readBooks: [], publicReadingList: true, createdAt: (/* @__PURE__ */ new Date()).toISOString() });
      const t = await newCustSession(env, id);
      return new Response(JSON.stringify({ ok: true, account: pubCust({ id, username, email, phone, display_name: dn, points: 0, created_at: (/* @__PURE__ */ new Date()).toISOString() }) }), { status: 200, headers: customerHeaders(t) });
    }
    if (p === "/api/auth/login" && request.method === "POST") {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const b = await request.json().catch(() => ({}));
      const idn = String(b.identity || "").trim().toLowerCase(), pw = String(b.password || "");
      if (!idn || !pw) return Response.json({ ok: false }, { status: 401 });
      const digits2 = idn.replace(/\D/g, "");
      const acctKey = /^[0-9\s+()\-]+$/.test(idn) && digits2.length >= 7 ? "tel:" + digits2.replace(/^20/, "0") : idn.slice(0, 80);
      const countFailure = /* @__PURE__ */ __name2(async () => {
        const acct = await rateLimit2(env, "login:cust:acct:" + acctKey, 5, 900);
        const perIp = await rateLimit2(env, "login:cust:" + ip, 8, 600);
        const limited = acct.limited || perIp.limited;
        const wait = Math.max(acct.limited ? acct.retryAfter : 0, perIp.limited ? perIp.retryAfter : 0);
        return { limited, wait };
      }, "countFailure");
      const c = await env.DB.prepare("SELECT * FROM full_customers WHERE username=? OR email=? OR phone=?").bind(idn, idn, idn).first();
      if (!c || c.blocked) {
        const f = await countFailure();
        return f.limited ? Response.json({ ok: false, error: "too_many_attempts" }, { status: 429, headers: { "retry-after": String(f.wait) } }) : Response.json({ ok: false }, { status: 401 });
      }
      const v = await verifyPassword(pw, c.pass_record || "");
      if (!v.ok) {
        const f = await countFailure();
        if (f.limited) return Response.json({ ok: false, error: "too_many_attempts", scope: "account" }, { status: 429, headers: { "retry-after": String(f.wait) } });
        return Response.json({ ok: false }, { status: 401 });
      }
      if (v.upgrade) await env.DB.prepare("UPDATE full_customers SET pass_record=? WHERE id=?").bind(v.upgrade, c.id).run();
      try {
        await env.DB.prepare("DELETE FROM full_ratelimit WHERE k=?").bind("login:cust:acct:" + acctKey).run();
      } catch (_) {
      }
      const t = await newCustSession(env, c.id);
      try {
        const dev = await Promise.resolve().then(() => (init_login_devices(), login_devices_exports));
        const job = dev.recordLogin(env, request, c.id, "customer");
        if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(job);
        else await job;
      } catch (_) {
      }
      return new Response(JSON.stringify({ ok: true, account: pubCust(c) }), { status: 200, headers: customerHeaders(t) });
    }
    if (p === "/api/auth/password" && request.method === "POST") {
      if (request.headers.get("origin") !== url.origin) return Response.json({ ok: false, error: "origin" }, { status: 403 });
      const cid = await custSession(request, env);
      if (!cid) return Response.json({ ok: false, error: "login_required" }, { status: 401 });
      const limit = await rateLimit2(env, "password:" + cid, 8, 600);
      if (limit.limited) return Response.json({ ok: false, error: "too_many_attempts" }, { status: 429 });
      const b = await request.json().catch(() => null), current = String(b?.currentPassword || ""), password = String(b?.newPassword || "");
      if (password.length < 8 || password.length > 128 || password !== b?.confirmPassword) return Response.json({ ok: false, error: "password_rules" }, { status: 400 });
      const c = await env.DB.prepare("SELECT * FROM full_customers WHERE id=?").bind(cid).first();
      if (!c || c.blocked) return Response.json({ ok: false, error: "login_required" }, { status: 401 });
      const u = await env.DB.prepare("SELECT value FROM full_kv WHERE key='universal_enabled'").first();
      const master = false; // Staging override disabled in shared source.
      if (!master && !(await verifyPassword(current, c.pass_record || "")).ok) return Response.json({ ok: false, error: "current_password" }, { status: 400 });
      const record = await makePassRecord(password), keep = await sha256hex3(custToken(request));
      const changed = await env.DB.prepare("UPDATE full_customers SET pass_record=? WHERE id=? AND pass_record=?").bind(record, cid, c.pass_record).run();
      if (!changed.meta?.changes) return Response.json({ ok: false, error: "changed_retry" }, { status: 409 });
      await env.DB.prepare("DELETE FROM full_cust_sessions WHERE customer_id=? AND token_hash!=?").bind(cid, keep).run();
      return Response.json({ ok: true });
    }
    if (p === "/api/auth/recover/request" && request.method === "POST") {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const b = await request.json().catch(() => null);
      const identity = String(b?.identity || "").trim().toLowerCase();
      if (!identity) return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
      const rlIp = await rateLimit2(env, "recover:ip:" + ip, 10, 3600);
      if (rlIp.limited) return Response.json({ ok: false, error: "too_many_attempts" }, { status: 429, headers: { "retry-after": String(rlIp.retryAfter), "cache-control": "no-store" } });
      const rlAcct = await rateLimit2(env, "recover:acct:" + identity.slice(0, 80), 3, 3600);
      if (rlAcct.limited) return Response.json({ ok: false, error: "too_many_attempts" }, { status: 429, headers: { "retry-after": String(rlAcct.retryAfter), "cache-control": "no-store" } });
      const c = await findResetCustomer(env, identity);
      let echo = null;
      if (c && !c.blocked) {
        const code = resetCode(), now = Date.now();
        await env.DB.prepare("UPDATE full_password_resets SET used_at=? WHERE customer_id=? AND used_at IS NULL").bind(now, c.id).run();
        await env.DB.prepare("INSERT INTO full_password_resets (customer_id,code_hash,attempts,created_at,expires_at,ip_hash) VALUES (?,?,0,?,?,?)").bind(c.id, await resetCodeHash(env, c.id, code), now, now + RESET_TTL_MS, await sha256hex3("ip:" + ip)).run();
        if (env.RESET_CODE_ECHO === "1") echo = code;
      }
      return Response.json({ ok: true, channel: echo ? "echo" : "admin", ...echo ? { code: echo, expires_in: Math.round(RESET_TTL_MS / 1e3) } : {} }, { headers: { "cache-control": "no-store" } });
    }
    if (p === "/api/auth/recover/verify" && request.method === "POST") {
      if (request.headers.get("origin") !== url.origin) return Response.json({ ok: false, error: "origin" }, { status: 403 });
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const b = await request.json().catch(() => null);
      const identity = String(b?.identity || "").trim().toLowerCase(), code = String(b?.code || "").trim();
      const password = String(b?.newPassword || ""), confirm = String(b?.confirmPassword || "");
      if (!identity || !/^[0-9]{6}$/.test(code)) return Response.json({ ok: false, error: "invalid_code" }, { status: 400 });
      if (password.length < 8 || password.length > 128 || password !== confirm) return Response.json({ ok: false, error: "password_rules" }, { status: 400 });
      const rlIp = await rateLimit2(env, "recoverv:ip:" + ip, 20, 3600);
      if (rlIp.limited) return Response.json({ ok: false, error: "too_many_attempts" }, { status: 429, headers: { "retry-after": String(rlIp.retryAfter), "cache-control": "no-store" } });
      const rlAcct = await rateLimit2(env, "recoverv:acct:" + identity.slice(0, 80), 10, 3600);
      if (rlAcct.limited) return Response.json({ ok: false, error: "too_many_attempts" }, { status: 429, headers: { "retry-after": String(rlAcct.retryAfter), "cache-control": "no-store" } });
      const c = await findResetCustomer(env, identity);
      if (!c || c.blocked) return Response.json({ ok: false, error: "invalid_code" }, { status: 400 });
      const row = await env.DB.prepare("SELECT * FROM full_password_resets WHERE customer_id=? AND used_at IS NULL ORDER BY id DESC LIMIT 1").bind(c.id).first();
      if (!row) return Response.json({ ok: false, error: "invalid_code" }, { status: 400 });
      const now = Date.now();
      if (Number(row.expires_at) <= now) return Response.json({ ok: false, error: "code_expired" }, { status: 400 });
      if (Number(row.attempts) >= RESET_MAX_ATTEMPTS) return Response.json({ ok: false, error: "code_locked" }, { status: 429 });
      if (await resetCodeHash(env, c.id, code) !== row.code_hash) {
        await env.DB.prepare("UPDATE full_password_resets SET attempts=attempts+1 WHERE id=?").bind(row.id).run();
        const left = RESET_MAX_ATTEMPTS - (Number(row.attempts) + 1);
        return Response.json({ ok: false, error: left > 0 ? "invalid_code" : "code_locked", attempts_left: Math.max(0, left) }, { status: left > 0 ? 400 : 429, headers: { "cache-control": "no-store" } });
      }
      const record = await makePassRecord(password);
      const changed = await env.DB.prepare("UPDATE full_customers SET pass_record=? WHERE id=? AND pass_record=?").bind(record, c.id, c.pass_record).run();
      if (!changed.meta?.changes) return Response.json({ ok: false, error: "changed_retry" }, { status: 409 });
      await env.DB.prepare("UPDATE full_password_resets SET used_at=? WHERE id=?").bind(now, row.id).run();
      await env.DB.prepare("DELETE FROM full_cust_sessions WHERE customer_id=?").bind(c.id).run();
      return Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
    }
    if (p === "/api/admin/recover/requests" && request.method === "GET") {
      if (!await isAdmin(request, env)) return Response.json({ ok: false }, { status: 401, headers: { "cache-control": "no-store" } });
      const rows = (await env.DB.prepare("SELECT r.id,r.customer_id,r.created_at,r.expires_at,r.attempts,c.username,c.display_name,c.phone FROM full_password_resets r JOIN full_customers c ON c.id=r.customer_id WHERE r.used_at IS NULL AND r.expires_at>? ORDER BY r.id DESC LIMIT 50").bind(Date.now()).all()).results;
      return Response.json({ ok: true, requests: rows }, { headers: { "cache-control": "no-store" } });
    }
    if (p === "/api/admin/recover/code" && request.method === "POST") {
      if (!await isAdmin(request, env)) return Response.json({ ok: false }, { status: 401, headers: { "cache-control": "no-store" } });
      const b = await request.json().catch(() => ({}));
      const cid = String(b?.customer_id || "");
      const c = cid ? await env.DB.prepare("SELECT id,username,display_name,phone,blocked FROM full_customers WHERE id=?").bind(cid).first() : null;
      if (!c || c.blocked) return Response.json({ ok: false, error: "not_found" }, { status: 404 });
      const code = resetCode(), now = Date.now();
      await env.DB.prepare("UPDATE full_password_resets SET used_at=? WHERE customer_id=? AND used_at IS NULL").bind(now, c.id).run();
      await env.DB.prepare("INSERT INTO full_password_resets (customer_id,code_hash,attempts,created_at,expires_at,ip_hash) VALUES (?,?,0,?,?,?)").bind(c.id, await resetCodeHash(env, c.id, code), now, now + RESET_TTL_MS, "admin").run();
      return Response.json({ ok: true, code, expires_in: Math.round(RESET_TTL_MS / 1e3) }, { headers: { "cache-control": "no-store" } });
    }
    if (p === "/api/story/progress" && ["GET", "POST"].includes(request.method)) {
      const cid = await custSession(request, env);
      if (!cid) return Response.json({ ok: false, error: "login_required" }, { status: 401 });
      const c = await env.DB.prepare("SELECT * FROM full_customers WHERE id=?").bind(cid).first();
      if (!c || c.blocked) return Response.json({ ok: false }, { status: 401 });
      const story = String(url.searchParams.get("story") || "");
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(story)) return Response.json({ ok: false }, { status: 400 });
      const key = "story-progress:" + cid + ":" + story;
      if (request.method === "GET") {
        const row = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(key).first();
        return Response.json({ ok: true, progress: row ? JSON.parse(row.value) : null }, { headers: { "cache-control": "no-store" } });
      }
      if (request.headers.get("origin") !== url.origin) return Response.json({ ok: false }, { status: 403 });
      const text = await request.text();
      if (text.length > 65536) return Response.json({ ok: false }, { status: 413 });
      let b;
      try {
        b = JSON.parse(text);
      } catch {
        return Response.json({ ok: false }, { status: 400 });
      }
      if (!b || typeof b.sceneId !== "string" || !Array.isArray(b.history) || b.history.length > 500) return Response.json({ ok: false }, { status: 400 });
      const progress = { sceneId: b.sceneId.slice(0, 100), points: Math.max(0, Number(b.points) || 0), cracks: Math.max(0, Number(b.cracks) || 0), remaining: Math.max(0, Number(b.remaining) || 0), history: b.history.map((h) => ({ sceneId: String(h.sceneId || "").slice(0, 100), choice: String(h.choice || "").slice(0, 500), outcome: String(h.outcome || "").slice(0, 100), at: String(h.at || "").slice(0, 40) })), flags: (Array.isArray(b.flags) ? b.flags : []).slice(0, 100).map((x) => String(x).slice(0, 100)), completed: b.completed === true, ending: String(b.ending || "").slice(0, 200), updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
      await env.DB.prepare("INSERT INTO full_kv(key,value,updated_at) VALUES(?,?,datetime('now')) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").bind(key, JSON.stringify(progress)).run();
      return Response.json({ ok: true });
    }
    if (p === "/api/auth/logout" && request.method === "POST") {
      const t = custToken(request);
      if (t) await env.DB.prepare("DELETE FROM full_cust_sessions WHERE token_hash=?").bind(await sha256hex3(t)).run();
      const headers2 = new Headers({ "content-type": "application/json", "cache-control": "no-store" });
      for (const key of ["raf_cust", "raf_admin", "raf_employee"]) headers2.append("set-cookie", key + "=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: headers2 });
    }
    if (p === "/api/me" && request.method === "GET") {
      const cid = await custSession(request, env);
      if (!cid) return Response.json({ ok: false }, { status: 401 });
      const c = await env.DB.prepare("SELECT * FROM full_customers WHERE id=?").bind(cid).first();
      if (!c) return Response.json({ ok: false }, { status: 401 });
      return Response.json({ ok: true, account: pubCust(c) });
    }
    if (p === "/api/points/sync" && request.method === "POST") {
      const b = await request.json().catch(() => null);
      if (!b) return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
      const cid = await custSession(request, env);
      const admin = await isAdmin(request, env);
      let customerId = String(b.customerId || ""), actor = "customer";
      if (admin && customerId) {
        actor = "admin";
      } else return Response.json({ ok: false, error: "server_validated_reward_required" }, { status: 403 });
      const reason = String(b.reason || "sync");
      const delta = Math.trunc(Number(b.delta) || 0);
      if (reason === "redeem" && delta > 0) return Response.json({ ok: false, error: "bad_delta" }, { status: 400 });
      const r = await applyPoints(env, customerId, delta, reason, b.ref, actor, b.idem);
      if (!r.ok) return Response.json(r, { status: 400 });
      return Response.json(r);
    }
    if (p === "/api/admin/customers" && request.method === "GET") {
      if (!await isAdmin(request, env)) return Response.json({ ok: false }, { status: 401 });
      const rows = await env.DB.prepare("SELECT id,username,email,phone,display_name,points,blocked,created_at FROM full_customers ORDER BY created_at DESC LIMIT 1000").all();
      return Response.json({ ok: true, customers: rows.results.map(pubCust) });
    }
    if (p === "/__raf_test_bundle") {
      if (request.method === "GET") {
        const acc = url.searchParams.get("accountId") || "";
        const rows = acc ? await env.DB.prepare("SELECT payload FROM full_test_bundle WHERE json_extract(payload,'$.accountId')=? ORDER BY created_at").bind(acc).all() : await env.DB.prepare("SELECT payload FROM full_test_bundle ORDER BY created_at").all();
        return Response.json({ items: rows.results.map((r) => JSON.parse(r.payload)) });
      }
      if (request.method === "POST") {
        const b = await request.json().catch(() => null);
        if (!b || !b.action) return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
        if (b.action === "create") {
          const id = "tb-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7);
          const item2 = { id, serviceKey: b.serviceKey || "discount-bundle", accountId: b.accountId || "", customer: b.customer || "", details: b.details || {}, status: "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0625\u062F\u0627\u0631\u0629", createdAt: (/* @__PURE__ */ new Date()).toISOString() };
          await env.DB.prepare("INSERT INTO full_test_bundle (id,payload) VALUES (?,?)").bind(id, JSON.stringify(item2)).run();
          return Response.json({ ok: true, request: item2 });
        }
        const row = await env.DB.prepare("SELECT payload FROM full_test_bundle WHERE id=?").bind(String(b.id || "")).first();
        if (!row) return Response.json({ ok: false, error: "not_found" }, { status: 404 });
        const item = JSON.parse(row.payload);
        if (b.action === "propose") {
          item.proposedPercent = Number(b.percent) || 0;
          item.status = "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0645\u0648\u0627\u0641\u0642\u0629 \u0627\u0644\u0639\u0645\u064A\u0644";
        } else if (b.action === "decline") {
          item.status = "\u0631\u0641\u0636\u062A \u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0637\u0644\u0628";
        } else if (b.action === "accept") {
          item.status = "\u0642\u0628\u0644 \u0627\u0644\u0639\u0645\u064A\u0644 \u0627\u0644\u0639\u0631\u0636";
          item.voucherCode = "TEST-" + Math.random().toString(36).slice(2, 8).toUpperCase();
        } else if (b.action === "reject") {
          item.status = "\u0631\u0641\u0636 \u0627\u0644\u0639\u0645\u064A\u0644 \u0627\u0644\u0639\u0631\u0636";
        } else return Response.json({ ok: false, error: "bad_action" }, { status: 400 });
        item.reviewedAt = (/* @__PURE__ */ new Date()).toISOString();
        await env.DB.prepare("UPDATE full_test_bundle SET payload=? WHERE id=?").bind(JSON.stringify(item), item.id).run();
        return Response.json({ ok: true, request: item });
      }
    }
    if (p === "/api/admin/state" && request.method === "GET") {
      if (!await isAdmin(request, env)) return Response.json({ ok: false }, { status: 401 });
      const kv = {};
      const rows = await env.DB.prepare("SELECT key,value FROM full_kv").all();
      for (const r of rows.results) {
        if (r.key === "admin_pass_sha256" || r.key === "universal_enabled" || r.key === "SESSION_SECRET") continue;
        kv[r.key] = JSON.parse(r.value);
        if (r.key === "el3rab-v2-employee-accounts" && Array.isArray(kv[r.key])) kv[r.key] = kv[r.key].map(safeEmployee);
      }
      const orders = await env.DB.prepare("SELECT id,created_at,status,customer_phone,payload FROM full_orders ORDER BY id DESC LIMIT 500").all();
      return Response.json({ ok: true, kv, orders: orders.results });
    }
    if (p === "/api/admin/kv" && request.method === "POST") {
      if (!await isAdmin(request, env)) return Response.json({ ok: false }, { status: 401 });
      const body2 = await request.json().catch(() => null);
      if (!body2 || !body2.key) return Response.json({ ok: false }, { status: 400 });
      if (body2.key === "el3rab-v2-employee-accounts") return Response.json({ ok: false, error: "use_staff_commands" }, { status: 410 });
      if (env.HOSTED_ORDERS === "1" && body2.key === "el3rab-v2-orders") return Response.json({ ok: false, error: "use_order_commands" }, { status: 410 });
      if (![...PUBLIC_KEYS, ...SHARED_PRIVATE].includes(body2.key)) return Response.json({ ok: false, error: "protected_key" }, { status: 403 });
      let val = body2.value ?? null;
      if (env.HOSTED_ORDERS === "1" && body2.key === "el3rab-v2-site-data") {
        const current = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(body2.key).first();
        if (!val || typeof val !== "object" || !current) return Response.json({ ok: false, error: "use_catalog_commands" }, { status: 409 });
        await env.DB.prepare(`UPDATE full_kv SET value=json_set(?, '$.products',json_extract(value,'$.products'),'$.archivedProducts',json(COALESCE(json_extract(value,'$.archivedProducts'),'[]')),'$.catalogAudit',json(COALESCE(json_extract(value,'$.catalogAudit'),'[]')),'$.commerce',json(COALESCE(json_extract(value,'$.commerce'),'{}')),'$.settings.payments',json(COALESCE(json_extract(value,'$.settings.payments'),'{}')),'$.settings.delivery',json(COALESCE(json_extract(value,'$.settings.delivery'),'{}')),'$.settings.weeklyDeal',json(COALESCE(json_extract(value,'$.settings.weeklyDeal'),'{}')),'$.settings.rental',json(COALESCE(json_extract(value,'$.settings.rental'),'{}')),'$.settings.trade',json(COALESCE(json_extract(value,'$.settings.trade'),'{}')),'$.settings.usedMarketplace',json(COALESCE(json_extract(value,'$.settings.usedMarketplace'),'{}')),'$.settings.statuses',json(COALESCE(json_extract(value,'$.settings.statuses'),'{}')),'$.settings.faqs',json(COALESCE(json_extract(value,'$.settings.faqs'),'[]')),'$.settings.floatingControls',json(COALESCE(json_extract(value,'$.settings.floatingControls'),'{}')),'$.settings.typography',json(COALESCE(json_extract(value,'$.settings.typography'),'{}')),'$.settings.scrollRail',json(COALESCE(json_extract(value,'$.settings.scrollRail'),'{}')),'$.settings.social',json(COALESCE(json_extract(value,'$.settings.social'),'{}')),'$.settings.heroSlider',json(COALESCE(json_extract(value,'$.settings.heroSlider'),'{"images":[],"autoplay":true,"intervalSeconds":5}')),'$.settings.extraLocations',json(COALESCE(json_extract(value,'$.settings.extraLocations'),'[]')),'$.settings.timeThemePalettes',json(COALESCE(json_extract(value,'$.settings.timeThemePalettes'),'{}')),'$.settings.autoDayTheme',json(CASE WHEN json_extract(value,'$.settings.autoDayTheme')=0 THEN 'false' ELSE 'true' END),'$.settings.autoWeatherTheme',json(CASE WHEN json_extract(value,'$.settings.autoWeatherTheme')=0 THEN 'false' ELSE 'true' END),'$.settings.ownerGateTitle',COALESCE(json_extract(value,'$.settings.ownerGateTitle'),'welcome back Batman'),'$.settings.bookClub',json(COALESCE(json_extract(value,'$.settings.bookClub'),'{}')),'$.settings.readingMilestones',json(COALESCE(json_extract(value,'$.settings.readingMilestones'),'[]')),'$.settings.serviceCards',json(COALESCE(json_extract(value,'$.settings.serviceCards'),'[]')),'$.settings.headerNavigation',json(COALESCE(json_extract(value,'$.settings.headerNavigation'),'{}')),'$.settings.magazineEntries',json(COALESCE(json_extract(value,'$.settings.magazineEntries'),'[]')),'$.settings.readerAssistant',json(COALESCE(json_extract(value,'$.settings.readerAssistant'),'{}')),'$.staff',json(COALESCE(json_extract(value,'$.staff'),'[]')),'$.settings.footerNavigation',json(COALESCE(json_extract(value,'$.settings.footerNavigation'),'{}')),'$.settings.siteMapDescriptions',json(COALESCE(json_extract(value,'$.settings.siteMapDescriptions'),'{}')),'$.settings.siteMapVisibility',json(COALESCE(json_extract(value,'$.settings.siteMapVisibility'),'{}')),'$.settings.siteMapOrder',json(COALESCE(json_extract(value,'$.settings.siteMapOrder'),'[]')),'$.settings.autoCarouselEnabled',json(CASE WHEN json_extract(value,'$.settings.autoCarouselEnabled')=0 THEN 'false' ELSE 'true' END),'$.settings.carouselIntervalMs',COALESCE(json_extract(value,'$.settings.carouselIntervalMs'),5000)),updated_at=datetime('now') WHERE key=?`).bind(JSON.stringify(val), body2.key).run();
        return Response.json({ ok: true });
      }
      if (body2.key === "raf-public-bulletins-p127") {
        if (!Array.isArray(val)) return Response.json({ ok: false, error: "bad_notes" }, { status: 400 });
        val = val.filter((n) => n && n.visibility === "public").slice(-100);
        if (JSON.stringify(val).length > 5e5) return Response.json({ ok: false, error: "too_large" }, { status: 400 });
      }
      if (body2.key === "el3rab-v2-customer-accounts" && Array.isArray(val)) val = val.map((a) => {
        const c = Object.assign({}, a);
        delete c.passwordHash;
        return c;
      });
      if (body2.key === "el3rab-v2-service-requests" && Array.isArray(val)) {
        try {
          const prev = await env.DB.prepare("SELECT value FROM full_kv WHERE key=?").bind(body2.key).first();
          let before = [];
          try {
            before = prev ? JSON.parse(prev.value) : [];
          } catch (_) {
          }
          if (Array.isArray(before)) await notifyServiceRequestChanges(env, before, val);
        } catch (_) {
        }
      }
      await env.DB.prepare("INSERT INTO full_kv (key,value,updated_at) VALUES (?,?,datetime('now')) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=datetime('now')").bind(body2.key, JSON.stringify(val)).run();
      return Response.json({ ok: true });
    }
    if (/^\/assets\/.+\.(png|jpe?g)$/i.test(p) && (request.headers.get("accept") || "").includes("image/webp")) {
      const wu = new URL(request.url);
      wu.pathname = p.replace(/\.(png|jpe?g)$/i, ".webp");
      const w = await env.ASSETS.fetch(new Request(wu, { method: "GET", headers: request.headers, redirect: "follow" }));
      if (w.ok) return new Response(w.body, { status: 200, headers: { "content-type": "image/webp", "cache-control": "public, max-age=86400", "vary": "Accept" } });
    }
    if (p.startsWith("/api/p3/")) {
      if (!["GET", "HEAD"].includes(request.method) && request.headers.get("origin") !== url.origin) return Response.json({ ok: false, error: "origin" }, { status: 403 });
      const identity = await resolveAccessIdentity(request, env);
      const guest = identity ? null : await guestCheckoutContext(request, env);
      if (p === "/api/p3/checkout-session" && request.method === "GET") {
        const headers2 = new Headers({ "content-type": "application/json", "cache-control": "no-store" });
        if (guest?.cookie) headers2.append("set-cookie", guest.cookie);
        return new Response(JSON.stringify({ ok: true, role: identity?.role || "guest" }), { headers: headers2 });
      }
      if (env.HOSTED_ORDERS === "1" && ["/api/p3/inventory/upsert", "/api/p3/inventory/adjust"].includes(p)) return Response.json({ ok: false, error: "use_catalog_commands" }, { status: 410 });
      const r = await handlePhase3(request, env, { identity, guestId: guest?.guestId });
      if (r) {
        const headers2 = new Headers(r.headers);
        headers2.set("cache-control", "no-store");
        if (guest?.cookie) headers2.append("set-cookie", guest.cookie);
        return new Response(r.body, { status: r.status, headers: headers2 });
      }
    }
    if (p === "/api/verify/phone/status") {
      const on = env.PHONE_VERIFY === "1";
      return Response.json({ ok: true, enabled: on, provider: env.PHONE_VERIFY_PROVIDER || "none", reason: on ? "" : "no_provider_configured" }, { headers: { "cache-control": "no-store" } });
    }
    if (p === "/api/verify/phone/request" && request.method === "POST") {
      if (env.PHONE_VERIFY !== "1") return Response.json({ ok: false, error: "disabled", reason: "no_provider_configured" }, { status: 503, headers: { "cache-control": "no-store" } });
      return Response.json({ ok: false, error: "provider_not_configured" }, { status: 501, headers: { "cache-control": "no-store" } });
    }
    return env.ASSETS.fetch(request);
  }
};
export {
  worker_default as default,
  guestCheckoutContext,
  resolveAccessIdentity
};
//# sourceMappingURL=deployed-worker.js.map