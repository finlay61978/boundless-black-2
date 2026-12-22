// Boundless Black 2 server: serves the site and runs the rooms. No dependencies. Needs Node 18+.
// It never receives game files or saves: only names, teams, chat, trades and connection setup.
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const PORT = process.env.PORT || 8080, ROOT = path.join(__dirname, "public");
const MAX_PLAYERS = 6, MAX_ROOMS = 500, KEEP_ROOM = 30 * 60e3, KEEP_SEAT = 5 * 60e3, MAX_MSG = 64 * 1024;
const ORIGINS = (process.env.ALLOW_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml" };
const started = Date.now(), rooms = new Map(), perIp = new Map();
const rnd = n => Array.from(crypto.randomBytes(n), b => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[b % 31]).join("");
const clean = n => String(n ?? "").replace(/[^\p{L}\p{N} _.-]/gu, "").trim().slice(0, 16) || "Player";
const ICE = (() => { try { return JSON.parse(process.env.ICE_SERVERS || "null"); } catch { return null; } })();
const okTeam = t => Array.isArray(t) ? t.slice(0, 6).filter(m => m && typeof m === "object").map(m => ({ sp: m.sp | 0, lv: m.lv | 0, hp: m.hp | 0, mx: m.mx | 0, nick: String(m.nick ?? "").slice(0, 11), pid: m.pid >>> 0, ck: m.ck | 0, egg: !!m.egg })) : null;

/* ---- website ---- */
const server = http.createServer((q, r) => {
  let p; try { p = decodeURIComponent(q.url.split("?")[0]); } catch { r.writeHead(400).end(); return; }
  if (p === "/health") { r.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "no-store" }); r.end(JSON.stringify({ ok: true, app: "bb2", rooms: rooms.size })); return; }
  if (q.method !== "GET" && q.method !== "HEAD") { r.writeHead(405).end(); return; }
  const f = path.join(ROOT, p === "/" ? "index.html" : p);
  if (!f.startsWith(ROOT + path.sep)) { r.writeHead(404).end(); return; }
  fs.readFile(f, (e, d) => {
    if (e) { r.writeHead(404, { "content-type": "text/plain" }).end("Not found"); return; }
    r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream", "content-length": d.length, "cache-control": "no-cache", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "cross-origin-opener-policy": "same-origin", "cross-origin-embedder-policy": "credentialless", "cross-origin-resource-policy": "same-origin" });
    r.end(q.method === "HEAD" ? undefined : d);
  });
});

/* ---- websocket (RFC 6455, text messages only) ---- */
server.on("upgrade", (q, s) => {
  const key = q.headers["sec-websocket-key"], o = q.headers.origin || "", host = q.headers.host;
  let same = false; try { same = new URL(o).host === host; } catch {}
  if (q.url.split("?")[0] !== "/ws" || !key || !(same || ORIGINS.includes(o))) { s.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n"); return; }
  const ip = String(q.headers["x-forwarded-for"] || s.remoteAddress).split(",")[0].trim(), n = perIp.get(ip) || 0;
  if (n >= 20) { s.end("HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n"); return; }
  perIp.set(ip, n + 1);
  s.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + crypto.createHash("sha1").update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64") + "\r\n\r\n");
  s.setNoDelay(true);
  const c = { s, alive: true, budget: 60, bad: 0, room: null, id: null, closed: false }; socks.add(c);
  let buf = Buffer.alloc(0), parts = [], size = 0;
  const end = () => { if (c.closed) return; c.closed = true; socks.delete(c); const k = perIp.get(ip) - 1; k > 0 ? perIp.set(ip, k) : perIp.delete(ip); s.destroy(); gone(c); };
  c.end = end; s.on("close", end); s.on("error", end); s.on("end", end);
  s.on("data", d => {
    buf = buf.length ? Buffer.concat([buf, d]) : d;
    for (;;) {
      if (buf.length < 2) return;
      const fin = buf[0] & 128, op = buf[0] & 15; let len = buf[1] & 127, at = 2;
      if (!(buf[1] & 128)) return end();
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); at = 4; } else if (len === 127) return end();
      if (len > MAX_MSG) return end();
      if (buf.length < at + 4 + len) return;
      const m = buf.subarray(at, at + 4), b = Buffer.from(buf.subarray(at + 4, at + 4 + len)); for (let i = 0; i < len; i++) b[i] ^= m[i & 3];
      buf = buf.subarray(at + 4 + len); c.alive = true;
      if (op === 8) { frame(s, 8, b.subarray(0, 2)); return end(); }
      if (op === 9) { frame(s, 10, b); continue; } if (op === 10) continue;
      if (op !== 1 && op !== 0) return end();
      parts.push(b); size += len; if (size > MAX_MSG) return end();
      if (!fin) continue;
      const t = Buffer.concat(parts).toString("utf8"); parts = []; size = 0;
      if (--c.budget < 0) { if (++c.bad > 200) return end(); continue; }
      let j; try { j = JSON.parse(t); } catch { return end(); }
      if (j && typeof j === "object" && !Array.isArray(j)) { try { got(c, j); } catch (e) { console.error("message error", e.message); } }
      if (c.closed) return;
    }
  });
});
const socks = new Set();
function frame(s, op, b) { if (s.destroyed) return; const h = b.length < 126 ? Buffer.from([128 | op, b.length]) : b.length < 65536 ? Buffer.from([128 | op, 126, b.length >> 8, b.length & 255]) : (() => { const x = Buffer.alloc(10); x[0] = 128 | op; x[1] = 127; x.writeUInt32BE(b.length, 6); return x; })(); s.write(Buffer.concat([h, b])); }
const send = (c, m) => c && !c.closed && frame(c.s, 1, Buffer.from(JSON.stringify(m)));

/* ---- rooms ---- */
const all = (R, m) => { for (const p of R.people.values()) send(p.c, m); };
const roll = R => all(R, { t: "roll", r: Object.fromEntries([...R.people].map(([id, p]) => [id, { name: p.name, team: p.team, here: !!p.c, away: p.away, n: p.n }])) });
function seat(c, R, id) { const p = R.people.get(id); if (p.c && p.c !== c) { send(p.c, { t: "bye", x: "You joined this room from another window." }); const o = p.c; p.c = null; o.room = null; setTimeout(o.end, 200); } p.c = c; p.left = 0; p.n++; p.away = false; R.idle = 0; c.room = R; c.id = id; send(c, { t: "in", room: R.code, id, key: p.key, name: p.name, ice: ICE }); roll(R); for (const d of R.deals.values()) if (d.state === "commit") pushCommit(R, d); }
function gone(c) { const R = c.room, p = R && R.people.get(c.id); c.room = null; if (!p || p.c !== c) return; p.c = null; p.left = Date.now(); if (![...R.people.values()].some(x => x.c)) R.idle = Date.now(); for (const d of R.deals.values()) if (d.state !== "commit" && (d.a.id === c.id || d.b.id === c.id)) cancel(R, d, p.name + " lost connection"); roll(R); }
function drop(R, id) { const p = R.people.get(id); if (!p) return; for (const d of R.deals.values()) if (d.a.id === id || d.b.id === id) d.state === "commit" ? undo(R, d) : cancel(R, d, p.name + " left"); R.people.delete(id); all(R, { t: "note", x: p.name + " left" }); roll(R); }
function got(c, m) {
  if (m.t === "ping") return send(c, { t: "pong" });
  if (!c.room) {
    if (m.t !== "make" && m.t !== "join") return;
    let R;
    if (m.t === "make") { if (rooms.size >= MAX_ROOMS) return send(c, { t: "no", x: "The server is full right now. Try again later." }); let code; do code = rnd(8); while (rooms.has(code)); R = { code, people: new Map(), deals: new Map(), past: new Map(), idle: 0 }; rooms.set(code, R); }
    else {
      R = rooms.get(String(m.room).toUpperCase());
      /* after a restart or a nap the server has forgotten its rooms: players who were in one bring it back with their old seat */
      if (typeof m.id === "string" && /^[A-Z0-9]{12}$/.test(m.id) && typeof m.key === "string" && /^[A-Z0-9]{24}$/.test(m.key) && /^[A-Z0-9]{8}$/.test(String(m.room)) && Date.now() - started < 10 * 60e3) {
        if (!R && rooms.size < MAX_ROOMS) { R = { code: String(m.room), people: new Map(), deals: new Map(), past: new Map(), idle: 0, revived: true }; rooms.set(R.code, R); }
        if (R && R.revived && !R.people.has(m.id) && R.people.size < MAX_PLAYERS) { let name = clean(m.name); const names = new Set([...R.people.values()].map(p => p.name)); for (let i = 2, b = name; names.has(name); i++) name = b.slice(0, 13) + " " + i; R.people.set(m.id, { name, key: m.key, team: null, c: null, left: 0, away: false, n: 0 }); }
      }
      if (!R) { if (++c.bad > 8) return c.end(); return send(c, { t: "no", gone: true, x: "No room has that code. Check it, or make a new room." }); }
      const old = R.people.get(String(m.id)); if (old && typeof m.key === "string" && old.key === m.key) return seat(c, R, String(m.id));
    }
    if (R.people.size >= MAX_PLAYERS) { const w = [...R.people].filter(([, p]) => !p.c).sort((a, b) => a[1].left - b[1].left)[0]; if (!w) return send(c, { t: "no", x: "That room is full. Rooms hold 6 players." }); R.people.delete(w[0]); }
    let name = clean(m.name); const names = new Set([...R.people.values()].map(p => p.name)); for (let i = 2, b = name; names.has(name); i++) name = b.slice(0, 13) + " " + i;
    const id = rnd(12); R.people.set(id, { name, key: rnd(24), team: null, c: null, left: 0, away: false, n: 0 }); seat(c, R, id); all(R, { t: "note", x: name + " joined" }); return;
  }
  const R = c.room, me = R.people.get(c.id);
  if (m.t === "team") { me.team = okTeam(m.team); roll(R); }
  else if (m.t === "chat") { const x = String(m.x ?? "").slice(0, 300).trim(); if (x) all(R, { t: "chat", from: c.id, who: me.name, x }); }
  else if (m.t === "sig") { const to = R.people.get(String(m.to)); if (to && to.c && to !== me && m.d && typeof m.d === "object") send(to.c, { t: "sig", from: c.id, d: m.d }); }
  else if (m.t === "away") { me.away = !!m.v; roll(R); }
  else if (m.t === "deal") trade(R, c, me, m);
  else if (m.t === "leave") { const id = c.id; c.room = null; me.c = null; drop(R, id); if (!R.people.size) rooms.delete(R.code); }
}

/* ---- trades: agreed by both, collected from both, then written on both, or undone on both ---- */
const same = (x, y) => x && y && Number.isInteger(x.pid) && x.pid === y.pid && Number.isInteger(x.ck) && x.ck === y.ck;
const peer = (R, x) => R.people.get(x.id), other = (d, x) => x === d.a ? d.b : d.a;
const tell = (R, x, m) => { const p = peer(R, x); p && send(p.c, m); };
function finish(R, d, how) { R.past.set(d.id, how); if (R.past.size > 50) R.past.delete(R.past.keys().next().value); clearTimeout(d.timer); clearInterval(d.again); R.deals.delete(d.id); }
function cancel(R, d, why) { finish(R, d, "no"); for (const x of [d.a, d.b]) tell(R, x, { t: "deal", k: "no", id: d.id, why }); }
function undo(R, d) { finish(R, d, "undo"); for (const x of [d.a, d.b]) tell(R, x, { t: "deal", k: "undo", id: d.id, why: "The other player's game didn't answer, so the trade was undone." }); }
function pushCommit(R, d) { for (const x of [d.a, d.b]) if (!x.ok) tell(R, x, { t: "deal", k: "commit", id: d.id, data: other(d, x).data }); }
function trade(R, c, me, m) {
  if (m.k === "offer") {
    const to = R.people.get(String(m.to)), no = why => send(c, { t: "deal", k: "no", id: null, why });
    if (!to || !to.c || to === me) return no("That player isn't here right now.");
    if ([...R.deals.values()].some(d => [d.a.id, d.b.id].some(i => i === c.id || i === String(m.to)))) return no("One of you is already in a trade.");
    const x = m.give || {}, y = m.get || {}, okSlot = (t, s) => t && Number.isInteger(s.slot) && s.slot >= 0 && s.slot < t.length && same(t[s.slot], s);
    if (!okSlot(me.team, x) || !okSlot(to.team, y)) return no("One of the teams changed. Try again.");
    const d = { id: rnd(16), state: "ask", a: { id: c.id, slot: x.slot, mon: me.team[x.slot] }, b: { id: String(m.to), slot: y.slot, mon: to.team[y.slot] } };
    R.deals.set(d.id, d); d.timer = setTimeout(() => cancel(R, d, "The offer ran out of time."), 60000);
    send(c, { t: "deal", k: "wait", id: d.id, with: to.name, give: d.a.mon, get: d.b.mon });
    send(to.c, { t: "deal", k: "ask", id: d.id, with: me.name, give: d.b.mon, get: d.a.mon }); return;
  }
  const d = R.deals.get(String(m.id));
  if (m.k === "status") return d ? d.state === "commit" && pushCommit(R, d) : send(c, { t: "deal", k: R.past.get(String(m.id)) || "undo", id: m.id, why: "The connection dropped, so the trade was undone." });
  if (!d) return; const x = d.a.id === c.id ? d.a : d.b.id === c.id ? d.b : null; if (!x) return;
  if (m.k === "cancel" && d.state !== "commit") return cancel(R, d, me.name + (d.state === "ask" && x === d.b ? " said no" : " cancelled") + (m.why ? ": " + String(m.why).slice(0, 120) : "."));
  if (m.k === "accept" && d.state === "ask" && x === d.b) {
    d.state = "ready"; clearTimeout(d.timer); d.timer = setTimeout(() => cancel(R, d, "One of the games didn't answer in time."), 20000);
    for (const z of [d.a, d.b]) tell(R, z, { t: "deal", k: "ready", id: d.id, slot: z.slot, mon: z.mon, get: other(d, z).mon }); return;
  }
  if (m.k === "bytes" && d.state === "ready" && !x.data) {
    if (typeof m.data !== "string" || m.data.length !== 296 || Buffer.from(m.data, "base64").length !== 220) return cancel(R, d, "The trade data was damaged.");
    x.data = m.data; if (!other(d, x).data) return;
    d.state = "commit"; clearTimeout(d.timer); d.timer = setTimeout(() => undo(R, d), 15000); d.again = setInterval(() => pushCommit(R, d), 3000); pushCommit(R, d); return;
  }
  if (m.k === "applied" && d.state === "commit") { x.ok = true; if (other(d, x).ok) { finish(R, d, "done"); for (const z of [d.a, d.b]) tell(R, z, { t: "deal", k: "done", id: d.id }); } return; }
  if (m.k === "broken" && d.state === "commit") undo(R, d);
}
setInterval(() => { for (const c of socks) c.budget = Math.min(60, c.budget + 20); }, 1000).unref();
setInterval(() => { for (const c of socks) { if (!c.alive) { c.end(); continue; } c.alive = false; frame(c.s, 9, Buffer.alloc(0)); } }, 25000).unref();
setInterval(() => { const now = Date.now(); for (const R of rooms.values()) { if (R.idle && now - R.idle > KEEP_ROOM) { rooms.delete(R.code); continue; } if (!R.idle) for (const [id, p] of R.people) if (!p.c && now - p.left > KEEP_SEAT) drop(R, id); } }, 30000).unref();
server.listen(PORT, () => console.log("Boundless Black 2 server on port " + PORT));
