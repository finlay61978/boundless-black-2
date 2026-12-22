"use strict";
// The player on its own: real melonDS, our synthetic cartridge, no page. Run: node test/player.js [software|gl]
const fs = require("fs"), path = require("path"), os = require("os"), assert = require("assert"), { fork } = require("child_process");
const { Player, ROM } = require("../native/player"), { check } = require("../native/check"), { toSav } = require("../native/save"), win32 = require("../native/win32"), R = require("./rom/rom"), I = require("./input"), { nap } = I;
const vendor = path.join(__dirname, "../vendor"), sha = require("../vendor/melonDS.json").exe, mode = process.argv[2] || "software", MESA = process.env.MESA;
const make = root => new Player({ root, source: path.join(vendor, "melonDS.exe"), sha, win32 }), ID = "bb2-plain";
const res = [], ok = (n, x = "") => { res.push([n, x]); console.log("PASS", n, x); };
const wait = async (f, ms = 15000, what = f) => { for (const t = Date.now(); Date.now() - t < ms; await nap(50)) { const v = await f(); if (v) return v; } throw new Error("timed out: " + what); };
async function putRom(p, id) { const h = R.head(), z = new Uint8Array(8 << 20); await p.romBegin(id, ROM); for (let o = 0; o < ROM; o += z.length) { const b = Buffer.from(z); if (!o) h.copy(b); await p.romChunk(id, o, b); } await p.romEnd(id); }
const rate = async (p, s = 5) => { const a = R.stat(p.ram()).frame, t = performance.now(); await nap(s * 1000); return Math.round((R.stat(p.ram()).frame - a) / (performance.now() - t) * 1000); };
const code = p => { let n = 0; for (const r of win32.regions(p.game.h)) if (r.protect === 0x40 && r.size >= 1 << 20) { const b = win32.read(p.game.h, r.base, Math.min(r.size, 32 << 20)); for (let i = 0; i < b.length; i += 64) if (b[i]) n++; } return n * 64; };
async function crash() { const p = make(process.argv[3]); await p.start(ID, { gl: false }); process.send(p.game.c.pid); setInterval(() => {}, 1000); }
if (mode === "crash") return crash();
(async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "bb2 Zoë's ")), p = make(root), env = {};
  const theirs = path.join(process.env.LOCALAPPDATA, "melonDS"), had = fs.existsSync(theirs);
  let t = Date.now(); await p.install(); await putRom(p, ID); ok("512 MB game written through the checked file calls", (Date.now() - t) + " ms, folder " + path.basename(root));
  assert(await p.hasRom(ID)); assert(!await p.hasRom("bb2-other"));
  if (mode === "gl" && MESA) { for (const f of fs.readdirSync(MESA)) if (/\.dll$/i.test(f)) fs.copyFileSync(path.join(MESA, f), path.join(p.bin, f)); env.GALLIUM_DRIVER = "llvmpipe"; env.PATH = process.env.MESA_PATH + ";" + process.env.PATH; }
  p.onMessage = async g => { await nap(500); console.log("NOTE window text:", g.dead ? "exit code " + g.code : win32.windows(g.c.pid).map(x => win32.title(x) + " owner " + win32.owner(x) + JSON.stringify(win32.rect(x)))); I.shot("message-" + mode + "-" + g.gl); };
  const events = []; p.on("event", e => events.push(e)); p.want = { h: 768 };
  p.onPhase = x => console.log("NOTE", x, Date.now() - t, "ms"); t = Date.now(); let s = await p.start(ID, { gl: mode === "gl" ? undefined : false, env, scale: 4 }); ok("melonDS started", (Date.now() - t) + " ms, picture: " + s.renderer + (mode === "gl" ? " (asked for opengl)" : ""));
  const toml = fs.readFileSync(path.join(p.bin, "portable", "melonDS.toml"), "utf8"); assert(/\[JIT\][^[]*\nEnable = true/.test(toml));
  await wait(() => R.stat(p.ram()).frame > 120, 20000, "game running"); let st = R.stat(p.ram()); assert.equal(st.magic, R.MAGIC); ok("console memory found and read", JSON.stringify(st));
  t = performance.now(); for (let i = 0; i < 20; i++) p.ram(); ok("reading 4 MB of memory", ((performance.now() - t) / 20).toFixed(1) + " ms");
  p.origin = () => ({ x: 100, y: 0, w: 512, h: 740 }); p.show({ x: 0, y: 0, w: 480, h: 720 }); await nap(1200); const r = win32.rect(p.game.hwnd); assert.deepEqual(r, { x: 100, y: 0, w: 480, h: 720 }); I.shot("player-" + mode); ok("window has no title bar or menu and sits where asked", JSON.stringify(r));
  let f = await rate(p); ok("normal speed", f + " frames/s, title says " + p.game.fps); assert(f > 50 || mode === "gl");
  // team: find, swap, refuse
  let ram = p.ram(); const live = R.LIVE, a = ram.subarray(live + 8, live + 228), b = R.mon({ sp: 501, lv: 20, hp: 50, mx: 50, nick: "Traded", pid: 0x77778888 });
  assert(R.team(R.TEAM).subarray(0, 668).equals(ram.subarray(live, live + 668))); assert.equal(st.first, 0x1234ABCD);
  assert(!p.swap([live + 8], b, a)); assert(!p.swap([live + 8, live + 16], Buffer.from(a), b)); assert(p.ram().subarray(live + 8, live + 228).equals(a)); ok("a write with the wrong original bytes is refused and changes nothing");
  t = performance.now(); assert(p.swap([live + 8], Buffer.from(a), b)); const took = (performance.now() - t).toFixed(1); await wait(() => R.stat(p.ram()).first === 0x77778888, 3000, "running game sees the new entry"); ram = p.ram(); for (const c of R.COPIES) assert(ram.subarray(c + 8, c + 228).equals(a)); ok("team entry replaced while the game runs, save copies untouched", "frozen for " + took + " ms");
  // pause
  await p.pause(true); const f1 = R.stat(p.ram()).frame; await nap(800); assert.equal(R.stat(p.ram()).frame, f1); assert(p.status().paused); assert(p.swap([live + 8], b, Buffer.from(a))); await p.pause(false); await wait(() => R.stat(p.ram()).frame > f1 + 5, 3000, "resumed"); ok("pause stops between frames, writes work while paused, and it carries on after");
  // on-screen controller, all twelve buttons
  const BIT = [2, 2048, 4, 8, 64, 128, 32, 16, 1, 1024, 512, 256]; for (let i = 0; i < 12; i++) { p.button(i, true); await wait(() => R.stat(p.ram()).keys === BIT[i], 1500, "button " + i + " pressed, got " + R.stat(p.ram()).keys); p.button(i, false); await wait(() => R.stat(p.ram()).keys === 0, 1500, "button " + i + " released"); } ok("all 12 on-screen buttons press and release");
  // real keyboard and pen
  p.focus(); await nap(300); I.key(0x5A, true); I.key(0x25, true); await wait(() => R.stat(p.ram()).keys === 33, 2000, "real keys, got " + R.stat(p.ram()).keys + " front " + win32.same(win32.front(), p.game.hwnd)); I.key(0x5A, false); I.key(0x25, false); await wait(() => R.stat(p.ram()).keys === 0, 2000, "keys up"); ok("real keyboard reaches the game");
  await I.down(100 + 240, 360 + 180); await wait(() => R.stat(p.ram()).pen === 1, 2000, "pen down"); await nap(100); st = R.stat(p.ram()); I.up(); assert(Math.abs(st.x - 128) < 4 && Math.abs(st.y - 96) < 4, JSON.stringify(st)); ok("clicking the bottom screen touches it", "middle clicked, game saw " + st.x + "," + st.y); I.shot("player-touch-" + mode);
  await p.turbo(true); await nap(1500); f = await rate(p); ok("turbo (4 times, 240 asked)", f + " frames/s"); assert(f > 80 || mode === "gl"); await p.turbo(false); await nap(800); f = await rate(p, 3); assert(f < 75, "turbo off: " + f); ok("turbo off", f + " frames/s");
  // closing writes the save
  const c = p.game.c; t = Date.now(); assert(await p.stop()); assert.equal(c.exitCode, 0); const sv = fs.readFileSync(p.sav(ID)); assert.equal(sv.length, 524288); assert.equal(sv.readUInt32LE(0x104), 1); assert(events.some(e => e.t === "exit" && e.asked)); ok("closes itself and writes the save", (Date.now() - t) + " ms, exit code 0");
  assert(/Renderer = \d/.test(fs.readFileSync(path.join(p.bin, "portable", "melonDS.toml"), "utf8"))); console.log("melonDS's own settings after closing:", fs.readFileSync(path.join(p.bin, "portable", "melonDS.toml"), "utf8").match(/^(Renderer|UseGL|Enable|ScaleFactor) = .*$/gm).join("; "));
  assert.equal(fs.existsSync(theirs), had); ok("nothing written to the usual melonDS settings folder");
  // DeSmuME save restored
  const d = Buffer.concat([sv, Buffer.from("|<--Snip above here to create a raw sav by excluding this DeSmuME savedata footer:"), Buffer.alloc(24), Buffer.from("|-DESMUME SAVE-|")]); d.writeUInt32LE(41, 0x104); assert.equal(d.length, 524410); assert.equal(toSav(Buffer.alloc(10)), null); assert.equal(toSav(Buffer.alloc(600000)), null);
  await p.putSave(ID, d); assert(fs.readdirSync(p.saves).some(x => x.endsWith(".old"))); t = Date.now(); await p.start(ID, { gl: false, limit: false }); console.log("NOTE second start", Date.now() - t, "ms"); await wait(() => R.stat(p.ram()).frame > 60); assert.equal(R.stat(p.ram()).savedBefore, 41); await assert.rejects(p.putSave(ID, sv), /running/); await assert.rejects(p.start(ID), /running/); ok("a DeSmuME save is converted and loaded, the old save is kept, and none can be replaced mid-game");
  const g = await p.getSave(ID); assert.equal(g.bytes.readUInt32LE(0x104), 42); ok("save read while the game runs");
  await nap(1500); const on = await rate(p, 6), jit = code(p); await p.stop();
  await p.start(ID, { gl: false, limit: false, jit: false }); await wait(() => R.stat(p.ram()).frame > 60); await nap(1500); const off = await rate(p, 6), nojit = code(p); await p.stop();
  assert(jit > 4096 && jit > nojit * 4 && on > off * 1.2, [on, off, jit, nojit].join()); ok("fast code generation (JIT) is really on", "no speed limit: " + on + " frames/s with it, " + off + " without; generated code in memory: " + jit + " bytes with, " + nojit + " without");
  if (mode === "gl") { p.set({ simple: undefined }); await p.start(ID, { env, limit: false, scale: 4 }); await wait(() => R.stat(p.ram()).frame > 60, 60000); await nap(2000); ok("no speed limit, picture " + p.status().renderer, await rate(p, 6) + " frames/s"); await p.stop(); }
  // the app dying must not leave melonDS running
  const k = fork(__filename, ["crash", root]), pid = await new Promise((y, n) => { k.once("message", y); k.once("exit", () => n(new Error("crash helper died"))); }); k.kill("SIGKILL"); const gone = await wait(() => { try { process.kill(pid, 0); return false; } catch { return true; } }, 5000, "melonDS gone"); assert(gone); ok("if the app crashes, melonDS goes with it");
  // the page's arguments
  const u8 = n => new Uint8Array(n), good = [["start", [ID, 4]], ["place", [{ x: 0, y: 0, w: 5, h: 5 }]], ["place", [null]], ["swap", [[8], u8(220), u8(220)]], ["button", [11, true]], ["ram", []]]; for (const [n, x] of good) check(n, x);
  const evil = [["start", ["../../x", 4]], ["start", ["bb2-a\\b", 4]], ["start", ["bb2-a.exe", 4]], ["start", [{ toString: () => ID }, 4]], ["start", [ID, 99]], ["start", [ID, "4"]], ["romBegin", [ID, 5]], ["romBegin", [ID, ROM * 2]], ["romChunk", [ID, -1, u8(9)]], ["romChunk", [ID, 0, "text"]], ["romChunk", [ID, 0, u8((16 << 20) + 1)]], ["getSave", ["C:\\x"]], ["putSave", [ID, u8(5)]], ["putSave", [ID, u8(4e6)]], ["swap", [[8], u8(219), u8(220)]], ["swap", [[4194300], u8(220), u8(220)]], ["swap", [[-4], u8(220), u8(220)]], ["swap", [[9], u8(220), u8(220)]], ["swap", [[8, 8], u8(220), u8(220)]], ["swap", [[], u8(220), u8(220)]], ["swap", ["8", u8(220), u8(220)]], ["place", [{ x: NaN, y: 0, w: 1, h: 1 }]], ["place", ["x"]], ["button", [12, true]], ["button", [0, 1]], ["ram", [1]], ["constructor", []], ["__proto__", []], ["exec", []], [null, []], ["start", "bb2-plain"], ["pause", ["true"]]];
  for (const [n, x] of evil) assert.throws(() => check(n, x), e => e.code === "argument" || e instanceof TypeError, String(n)); ok("bad requests refused", evil.length + " kinds");
  await assert.rejects(p.romChunk(ID, 0, Buffer.alloc(600)), /order/); await p.romBegin("bb2-x", ROM); await assert.rejects(p.romChunk("bb2-x", 0, Buffer.alloc(600)), /game/); await assert.rejects(p.romChunk("bb2-x", 600, Buffer.alloc(600)), /order/); await assert.rejects(p.romEnd("bb2-x"), /order/); await p.romDrop(); ok("files that aren't the game, out of order or cut short are refused");
  fs.writeFileSync(path.join(I.OUT, "player-" + mode + ".json"), JSON.stringify(res, null, 1)); console.log("ALL PASSED", mode); process.exit(0);
})().catch(e => { I.shot("player-" + mode + "-failed"); console.error("FAILED", e); process.exit(1); });
