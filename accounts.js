// Accounts, saved runs and cloud saves. No dependencies.
// With DATABASE_URL set it uses a Neon Postgres database over HTTPS; with DATA_FILE set, a JSON file (for testing or a home server).
// With neither, accounts are off and the site falls back to a name only, because anything kept in memory would be lost.
// Passwords are kept only as salted scrypt hashes, and sign-in cookies only as SHA-256 hashes.
"use strict";
const crypto = require("crypto"), fs = require("fs"), util = require("util");
const scrypt = util.promisify(crypto.scrypt), DAY = 864e5, KEEP = 90 * DAY;
const MAX_RUNS = 40, MAX_SAVE = 1.2e6, MAX_RUN = 90e3, MAX_USERS = +process.env.MAX_USERS || 200;
const sha = s => crypto.createHash("sha256").update(s).digest("hex");

function neon(url) {
  const host = new URL(url).hostname, spots = ["https://" + host.replace(/^[^.]+\./, "api.") + "/sql", "https://" + host + "/sql"]; let at = process.env.NEON_SQL_URL || null, set = null;
  const post = async (to, query, params) => fetch(to, { method: "POST", headers: { "content-type": "application/json", "Neon-Connection-String": url }, body: JSON.stringify({ query, params }), signal: AbortSignal.timeout(20000) });
  const raw = async (query, params = []) => {
    let r, last; for (const to of at ? [at] : spots) { try { r = await post(to, query, params); if (r.ok || r.status === 400) { at = to; break; } last = r.status; r = null; } catch (e) { last = e.name; } }
    if (!r) throw new Error("database unreachable: " + last);
    const j = await r.json(); if (!r.ok) throw Object.assign(new Error("database: " + String(j.message).slice(0, 200)), { code: j.code }); return j.rows || [];
  };
  const sql = async (q, ...p) => { set = set || (async () => { for (const t of [
    "create table if not exists bb2_users(id text primary key, name text not null, salt text not null, hash text not null, player text not null, made bigint not null)",
    "create table if not exists bb2_sessions(token text primary key, uid text not null, until bigint not null)",
    "create table if not exists bb2_runs(uid text not null, id text not null, data text not null, at bigint not null, primary key(uid,id))",
    "create table if not exists bb2_saves(uid text not null, id text not null, data text not null, path text not null, core text not null, at bigint not null, prev text, primary key(uid,id))"]) await raw(t); })().catch(e => { set = null; throw e; }); await set; return raw(q, p); };
  return {
    user: async id => (await sql("select * from bb2_users where id=$1", id))[0],
    count: async () => +(await sql("select count(*)::int as n from bb2_users"))[0].n,
    add: async u => (await sql("insert into bb2_users(id,name,salt,hash,player,made) values($1,$2,$3,$4,$5,$6) on conflict do nothing returning id", u.id, u.name, u.salt, u.hash, u.player, String(Date.now()))).length > 0,
    login: async (token, uid, until) => { await sql("insert into bb2_sessions(token,uid,until) values($1,$2,$3)", token, uid, String(until)); await sql("delete from bb2_sessions where until<$1", String(Date.now())); },
    who: async token => (await sql("select u.* from bb2_sessions s join bb2_users u on u.id=s.uid where s.token=$1 and s.until>$2", token, String(Date.now())))[0],
    logout: token => sql("delete from bb2_sessions where token=$1", token),
    runs: async uid => (await sql("select r.data, r.at, s.at as saved from bb2_runs r left join bb2_saves s on s.uid=r.uid and s.id=r.id where r.uid=$1 order by r.at desc", uid)).map(x => ({ data: x.data, saved: +x.saved || 0 })),
    putRun: (uid, id, data, at) => sql("insert into bb2_runs(uid,id,data,at) values($1,$2,$3,$4) on conflict(uid,id) do update set data=excluded.data, at=excluded.at", uid, id, data, String(at)),
    delRun: async (uid, id) => { await sql("delete from bb2_runs where uid=$1 and id=$2", uid, id); await sql("delete from bb2_saves where uid=$1 and id=$2", uid, id); },
    save: async (uid, id) => { const s = (await sql("select data,path,core,at from bb2_saves where uid=$1 and id=$2", uid, id))[0]; return s && { ...s, at: +s.at }; },
    putSave: (uid, id, s) => sql("insert into bb2_saves(uid,id,data,path,core,at) values($1,$2,$3,$4,$5,$6) on conflict(uid,id) do update set prev=bb2_saves.data, data=excluded.data, path=excluded.path, core=excluded.core, at=excluded.at", uid, id, s.data, s.path, s.core, String(s.at)),
  };
}
function file(name) {
  let D; try { D = JSON.parse(fs.readFileSync(name, "utf8")); } catch { D = { users: {}, sessions: {}, runs: {}, saves: {} }; }
  let t = null; const keep = () => { t = t || setTimeout(() => { t = null; fs.writeFileSync(name + ".tmp", JSON.stringify(D)); fs.renameSync(name + ".tmp", name); }, 200); }, own = (o, k) => Object.hasOwn(o, k) ? o[k] : undefined, K = (u, i) => u + "/" + i;
  return {
    user: async id => own(D.users, id), count: async () => Object.keys(D.users).length,
    add: async u => { if (own(D.users, u.id)) return false; D.users[u.id] = u; keep(); return true; },
    login: async (token, uid, until) => { D.sessions[token] = { uid, until }; keep(); },
    who: async token => { const s = own(D.sessions, token); return s && s.until > Date.now() ? own(D.users, s.uid) : undefined; },
    logout: async token => { delete D.sessions[token]; keep(); },
    runs: async uid => Object.entries(D.runs).filter(([k]) => k.startsWith(uid + "/")).sort((a, b) => b[1].at - a[1].at).map(([k, x]) => ({ data: x.data, saved: (D.saves[k] || {}).at || 0 })),
    putRun: async (uid, id, data, at) => { D.runs[K(uid, id)] = { data, at }; keep(); },
    delRun: async (uid, id) => { delete D.runs[K(uid, id)]; delete D.saves[K(uid, id)]; keep(); },
    save: async (uid, id) => own(D.saves, K(uid, id)),
    putSave: async (uid, id, s) => { const o = D.saves[K(uid, id)]; D.saves[K(uid, id)] = { ...s, prev: o && o.data }; keep(); },
  };
}

const db = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : process.env.DATA_FILE ? file(process.env.DATA_FILE) : null;
/* slow down guessing: counts per address and per name, forgotten after 10 minutes */
const tries = new Map(); setInterval(() => { const n = Date.now(); for (const [k, v] of tries) if (n > v.until) tries.delete(k); }, 6e4).unref();
const limit = (k, max, ms = 6e5) => { const n = Date.now(); let v = tries.get(k); if (!v || n > v.until) tries.set(k, v = { n: 0, until: n + ms }); return ++v.n > max; };
class Bad extends Error { constructor(status, text) { super(text); this.status = status; } }
const body = q => new Promise((y, n) => { const c = []; let z = 0; q.on("data", d => { z += d.length; if (z > MAX_SAVE + 2e5) { n(new Bad(413, "That's too big.")); q.destroy(); } else c.push(d); }); q.on("end", () => { try { const j = JSON.parse(Buffer.concat(c).toString("utf8")); if (!j || typeof j !== "object") throw 0; y(j); } catch { n(new Bad(400, "Bad request.")); } }); q.on("error", n); });
const okId = id => { if (typeof id !== "string" || !/^bb2[\w-]{1,40}$/.test(id)) throw new Bad(400, "Bad run."); return id; };

async function handle(q, p, url, ip, reply) {
  const cookie = /(?:^|;\s*)bb2in=([\w-]{43})/.exec(q.headers.cookie || ""), token = cookie && sha(cookie[1]), secure = String(q.headers["x-forwarded-proto"] || "").startsWith("https") ? "; Secure" : "";
  const enter = async u => { const t = crypto.randomBytes(32).toString("base64url"); await db.login(sha(t), u.id, Date.now() + KEEP); reply(200, { user: { name: u.name, player: u.player } }, { "set-cookie": `bb2in=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${KEEP / 1000}${secure}` }); };
  if (!db) { if (p === "me") return reply(200, { accounts: false, user: null }); throw new Bad(503, "Accounts aren't switched on yet."); }
  if (q.method === "POST") { let ok = false; try { ok = new URL(q.headers.origin).host === q.headers.host; } catch {} if (!ok || !String(q.headers["content-type"]).startsWith("application/json")) throw new Bad(403, "Not allowed."); } else if (q.method !== "GET") throw new Bad(405, "Not allowed.");
  const post = q.method === "POST";
  if (post && (p === "signup" || p === "login")) {
    const b = await body(q), name = String(b.name ?? "").trim(), pass = String(b.pass ?? ""), id = name.toLowerCase();
    if (!/^[A-Za-z0-9_.-]{3,16}$/.test(name)) throw new Bad(400, "Names are 3 to 16 letters or numbers, with no spaces.");
    if (pass.length < 8 || pass.length > 200) throw new Bad(400, "Passwords need at least 8 characters.");
    if (p === "signup") {
      if (limit("new:" + ip, 10, 36e5)) throw new Bad(429, "Too many new accounts from here. Try again in an hour.");
      if (await db.user(id)) throw new Bad(409, "That name is taken. Pick another, or sign in if it's yours.");
      if (await db.count() >= MAX_USERS) throw new Bad(403, "This server is full.");
      const salt = crypto.randomBytes(16).toString("hex"), hash = (await scrypt(pass, salt, 32)).toString("hex"), player = /^[A-Z0-9]{10}$/.test(b.player) ? b.player : Array.from(crypto.randomBytes(10), x => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[x % 31]).join("");
      const u = { id, name, salt, hash, player }; if (!await db.add(u)) throw new Bad(409, "That name is taken. Pick another."); return enter(u);
    }
    if (limit("ip:" + ip, 30) || limit("as:" + id, 12)) throw new Bad(429, "Too many tries. Wait 10 minutes, then try again.");
    const u = await db.user(id), got = await scrypt(pass, u ? u.salt : "none", 32); /* the same work either way, so timing doesn't reveal which names exist */
    if (!u || !crypto.timingSafeEqual(got, Buffer.from(u.hash, "hex"))) throw new Bad(401, "That name and password don't match.");
    tries.delete("as:" + id); return enter(u);
  }
  const u = token ? await db.who(token) : null;
  if (p === "me") return reply(200, { accounts: true, user: u ? { name: u.name, player: u.player } : null });
  if (!u) throw new Bad(401, "Sign in first.");
  if (limit("use:" + u.id, 600)) throw new Bad(429, "Too many requests. Wait a few minutes.");
  if (post && p === "logout") { await body(q); await db.logout(token); return reply(200, {}, { "set-cookie": "bb2in=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" + secure }); }
  if (!post && p === "runs") return reply(200, { runs: (await db.runs(u.id)).map(x => ({ ...JSON.parse(x.data), saved: x.saved })) });
  if (post && p === "run") { const b = await body(q), id = okId(b.run && b.run.id), d = JSON.stringify(b.run); if (d.length > MAX_RUN) throw new Bad(413, "That run is too big to keep."); const l = await db.runs(u.id); if (l.length >= MAX_RUNS && !l.some(x => JSON.parse(x.data).id === id)) throw new Bad(409, "You have 40 saved runs, which is the most you can keep. Delete one first."); await db.putRun(u.id, id, d, +b.run.at || Date.now()); return reply(200, {}); }
  if (post && p === "forget") { const b = await body(q); await db.delRun(u.id, okId(b.id)); return reply(200, {}); }
  if (!post && p === "save") { const s = await db.save(u.id, okId(url.searchParams.get("id"))); return reply(200, s && s.at > (+url.searchParams.get("after") || 0) ? { data: s.data, path: s.path, core: s.core, at: s.at } : {}); }
  if (post && p === "save") { const b = await body(q), id = okId(b.id); if (typeof b.data !== "string" || b.data.length > MAX_SAVE || !/^[A-Za-z0-9+/]+=*$/.test(b.data) || !/^\/data\/saves\/[\w ./-]{1,90}$/.test(b.path) || b.path.includes("..") || !["melonds", "desmume2015"].includes(b.core)) throw new Bad(400, "Bad save.");
    const old = await db.save(u.id, id); if (old && old.at !== +b.base) throw new Bad(409, "newer"); /* another computer saved since this one last looked */
    const at = Date.now(); await db.putSave(u.id, id, { data: b.data, path: b.path, core: b.core, at }); return reply(200, { at }); }
  throw new Bad(404, "Not found.");
}
module.exports = (q, r, ip) => {
  const url = new URL(q.url, "http://x"), reply = (s, j, h = {}) => { if (r.headersSent) return; r.writeHead(s, { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff", ...h }); r.end(JSON.stringify(j)); };
  handle(q, url.pathname.slice(5), url, ip, reply).catch(e => { if (!(e instanceof Bad)) console.error("account error:", e.message); reply(e.status || 500, { error: e instanceof Bad ? e.message : "The account server isn't answering. Try again in a minute." }); });
};
module.exports.on = !!db;
