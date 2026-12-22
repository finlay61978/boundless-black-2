"use strict";
// Runs melonDS for one game at a time: its files, its window and its memory. index.js checks everything the page sends before it gets here.
const fs = require("fs"), fsp = fs.promises, path = require("path"), os = require("os"), crypto = require("crypto"), { spawn } = require("child_process"), { EventEmitter } = require("events");
const { config, SEND, PAD } = require("./config"), { SIZE: SAV, toSav } = require("./save");
const EXE = "melonDS.exe", RAM = 4 << 20, KEEP = 3, ROM = 536870912, HEAD = 0x3FFE00;
const nap = ms => new Promise(r => setTimeout(r, ms));
const oops = c => Object.assign(new Error(c), { code: c });
const RUN = /^\[(\d+)\/\d+\] melonDS/, STILL = /^melonDS/;

class Player extends EventEmitter {
  /** root: our folder inside the app's own data. source: the melonDS.exe that came with the app. sha: the SHA-256 it must have. */
  constructor({ root, source, sha, win32 }) { super(); Object.assign(this, { root, source, sha, w: win32, bin: path.join(root, "melonDS-1.1"), roms: path.join(root, "roms"), saves: path.join(root, "saves"), game: null, put: null }); }
  rom(id) { return path.join(this.roms, id + ".nds"); }
  sav(id) { return path.join(this.saves, id + ".sav"); }
  settings() { try { return JSON.parse(fs.readFileSync(path.join(this.root, "settings.json"), "utf8")); } catch { return {}; } }
  set(o) { fs.writeFileSync(path.join(this.root, "settings.json"), JSON.stringify({ ...this.settings(), ...o })); }

  /* ---- files ---- */
  async install() {
    for (const d of [this.bin, path.join(this.bin, "portable"), this.roms, this.saves]) await fsp.mkdir(d, { recursive: true });
    const to = path.join(this.bin, EXE), good = async f => { try { return crypto.createHash("sha256").update(await fsp.readFile(f)).digest("hex") === this.sha; } catch { return false; } };
    if (await good(to)) return to;
    if (!await good(this.source)) throw oops("damaged");
    await fsp.copyFile(this.source, to); if (!await good(to)) throw oops("damaged"); return to;
  }
  async hasRom(id) { try { if ((await fsp.stat(this.rom(id))).size !== ROM) return false; const t = new Date(); await fsp.utimes(this.rom(id), t, t); return true; } catch { return false; } }
  async romBegin(id, size) {
    if (size !== ROM) throw oops("size"); if (this.game && this.game.id === id) throw oops("running");
    await this.romDrop(); await fsp.mkdir(this.roms, { recursive: true });
    const old = (await Promise.all((await fsp.readdir(this.roms)).map(async f => ({ f: path.join(this.roms, f), t: (await fsp.stat(path.join(this.roms, f))).mtimeMs })))).filter(x => x.f !== this.rom(id) && (!this.game || x.f !== this.rom(this.game.id))).sort((a, b) => b.t - a.t);
    for (const x of old) if (x.f.endsWith(".part") || old.indexOf(x) >= KEEP - 1) await fsp.rm(x.f, { force: true });
    try { const s = await fsp.statfs(this.roms); if (s.bavail * s.bsize < ROM + 2e8) throw oops("space"); } catch (e) { if (e.code === "space") throw e; }
    this.put = { id, at: 0, f: await fsp.open(this.rom(id) + ".part", "w") };
  }
  async romChunk(id, at, bytes) {
    const p = this.put; if (!p || p.id !== id || p.at !== at || p.busy || at + bytes.length > ROM) throw oops("order");
    if (!at && (bytes.length < 512 || !/^IRE/.test(bytes.subarray(12, 16).toString("latin1")))) throw oops("game");
    p.busy = true; try { let n = 0; while (n < bytes.length) n += (await p.f.write(bytes, n, bytes.length - n, at + n)).bytesWritten; p.at += n; } catch (e) { await this.romDrop(); throw oops(e.code === "ENOSPC" ? "space" : "disk"); } finally { p.busy = false; }
  }
  async romEnd(id) { const p = this.put; if (!p || p.id !== id || p.at !== ROM) throw oops("order"); this.put = null; await p.f.close(); await fsp.rm(this.rom(id), { force: true }); await fsp.rename(this.rom(id) + ".part", this.rom(id)); }
  async romDrop() { const p = this.put; this.put = null; if (p) { await p.f.close().catch(() => {}); await fsp.rm(this.rom(p.id) + ".part", { force: true }); } }
  /** The save as melonDS last wrote it. melonDS waits two seconds after the game stops writing, so a running game is given time first. */
  async getSave(id) {
    if (this.game && this.game.id === id) await nap(2600);
    for (let i = 0; i < 20; i++) { try { const b = await fsp.readFile(this.sav(id)); if (b.length === SAV) return { bytes: b, at: Math.round((await fsp.stat(this.sav(id))).mtimeMs) }; } catch (e) { if (e.code === "ENOENT") return null; } await nap(100); }
    return null;
  }
  async saveTime(id) { try { return Math.round((await fsp.stat(this.sav(id))).mtimeMs); } catch { return 0; } }
  /** Puts a backup in place. The save it replaces is kept beside it. Never while that game runs. */
  async putSave(id, bytes) {
    if (this.game && this.game.id === id) throw oops("running"); const b = toSav(bytes); if (!b) throw oops("save");
    await fsp.mkdir(this.saves, { recursive: true }); const to = this.sav(id);
    try { if (!(await fsp.readFile(to)).equals(b)) await fsp.copyFile(to, to.replace(/\.sav$/, "." + new Date().toISOString().replace(/\D/g, "").slice(0, 14) + ".old")); } catch (e) { if (e.code !== "ENOENT") throw oops("disk"); }
    await fsp.writeFile(to + ".new", b); await fsp.rename(to + ".new", to);
  }

  /* ---- starting and stopping ---- */
  async start(id, o = {}) {
    if (this.game || this.starting) throw oops("running"); this.starting = true;
    try {
      const exe = await this.install(); if (!await this.hasRom(id)) throw oops("rom");
      const s = this.settings(), tries = o.gl === false || s.simple ? [false] : [true, false]; let last;
      for (const gl of tries) { try { await this.launch(exe, id, { ...o, gl }); if (!gl && tries.length > 1) this.set({ simple: String(last && last.code).slice(0, 40) }); return this.status(); } catch (e) { last = e; await this.end(); } }
      throw last;
    } finally { this.starting = false; }
  }
  async launch(exe, id, o) {
    await fsp.writeFile(path.join(this.bin, "portable", "melonDS.toml"), config({ saves: this.saves, gl: o.gl, scale: o.scale || 4, turbo: o.turbo === undefined ? 4 : o.turbo, limit: o.limit, jit: o.jit }));
    // a relative path, because melonDS on Windows misreads accented letters (say, in the user name) on its command line
    const c = spawn(exe, ["-f", "../roms/" + id + ".nds"], { cwd: this.bin, stdio: "ignore", windowsHide: false, env: { ...process.env, ...o.env } });
    const g = this.game = { id, c, h: 0, hwnd: 0, base: 0, fps: 0, paused: false, turbo: false, dead: false, since: Date.now(), slow: 0, gl: o.gl };
    c.once("error", () => { g.dead = true; }); c.once("exit", code => { g.dead = true; g.code = code; this.gone(g); });
    this.onPhase && this.onPhase("process"); if (!c.pid) { await nap(50); throw oops("blocked"); }
    g.h = this.w.open(c.pid); g.job = this.w.tie(g.h); try { os.setPriority(c.pid, os.constants.priority.PRIORITY_ABOVE_NORMAL); } catch {}
    for (const t = Date.now(); ; await nap(g.hwnd ? 25 : 4)) {
      if (g.dead) { if (this.onMessage) await this.onMessage(g); throw oops("closed"); } if (Date.now() - t > 45000) throw oops("slow");
      if (!g.hwnd) { const w = this.w.windows(c.pid).find(x => /melonDS/.test(this.w.title(x))); if (w) { g.hwnd = w; this.w.veil(w); this.onPhase && this.onPhase("window"); } continue; }
      if (RUN.test(this.w.title(g.hwnd))) break;
      if (this.w.windows(c.pid).some(x => !this.w.same(x, g.hwnd) && this.w.owner(x) === Number(g.hwnd))) { if (this.onMessage) await this.onMessage(g); throw oops("message"); }
    }
    g.renderer = o.gl && this.w.child(g.hwnd) ? "opengl" : "software"; g.live = true;
    if (this.parent) this.w.adopt(g.hwnd, this.parent()); this.fit(true); await nap(60); this.w.unveil(g.hwnd);
    g.tick = setInterval(() => this.tick(g), 100); this.tick(g);
  }
  gone(g) { clearInterval(g.tick); if (g.h) { this.w.close(g.h); g.h = 0; } if (g.job) { this.w.close(g.job); g.job = 0; } if (this.game === g) { this.game = null; if (g.live) this.emit("event", { t: "exit", asked: !!g.asked, code: g.code }); } }
  /** Asks melonDS to close, which makes it write its save, and only forces it if it doesn't answer. */
  async end() { const g = this.game; if (!g) return true; g.asked = true; let polite = true; if (g.hwnd && !g.dead) { this.w.post(g.hwnd, 0x0010, 0, 0); for (let i = 0; i < 160 && !g.dead; i++) await nap(50); } if (!g.dead) { polite = false; g.c.kill(); for (let i = 0; i < 60 && !g.dead; i++) await nap(50); } this.gone(g); return polite; }
  stop() { return this.ending || (this.ending = this.end().finally(() => { this.ending = null; })); }
  status() { const g = this.game; return g && g.live ? { id: g.id, fps: g.fps, paused: g.paused, turbo: g.turbo, renderer: g.renderer } : null; }

  /* ---- speed, pausing and the window ---- */
  tick(g) {
    if (g.dead || this.game !== g) return; const m = RUN.exec(this.w.title(g.hwnd));
    if (m && !g.paused) g.fps = +m[1]; this.fit();
    if (this.onTick) this.onTick(g);
    if (Date.now() - (g.told || 0) > 1000) { g.told = Date.now(); this.emit("event", { t: "speed", ...this.status() });
      if (g.renderer === "opengl" && !g.turbo && !g.paused && m && Date.now() - g.since > 8000 && Date.now() - g.since < 40000) { g.slow = g.fps < 50 ? g.slow + 1 : 0; if (g.slow === 12) { this.set({ simple: "slow" }); this.emit("event", { t: "simple" }); } } }
  }
  async press(g, vk) { this.w.post(g.hwnd, 0x0100, vk, 1); await nap(130); this.w.post(g.hwnd, 0x0101, vk, 0xC0000001); await nap(20); }
  /** One button of the on-screen controller, held or let go. */
  button(i, down) { const g = this.need(), [vk, bits] = PAD[i]; this.w.post(g.hwnd, down ? 0x0100 : 0x0101, vk, down ? bits : bits + 0xC0000000); }
  need() { const g = this.game; if (!g || !g.live || g.dead) throw oops("stopped"); return g; }
  /** Pauses between two frames, the same way melonDS's own menu does. Resolves once its title says it has stopped. */
  pause(on) { return this.turn = (this.turn || Promise.resolve()).catch(() => {}).then(async () => {
    const g = this.need(); if (g.paused === on) return; const is = () => { const t = this.w.title(g.hwnd); return on ? STILL.test(t) : RUN.test(t); };
    for (let i = 0; i < 2; i++) { await this.press(g, SEND.pause); for (let j = 0; j < 120 && !is() && !g.dead; j++) await nap(20); if (is()) { g.paused = on; return; } }
    throw oops("pause"); }); }
  turbo(on) { return this.turn = (this.turn || Promise.resolve()).catch(() => {}).then(async () => { const g = this.need(); if (g.paused) throw oops("paused"); if (g.turbo === on) return; g.turbo = on; await this.press(g, SEND.turbo); }); }
  /** r: where the game goes, in screen pixels inside our window, or null to put it out of sight. */
  show(r) { this.want = r; this.fit(); }
  fit(force) {
    const g = this.game; if (!g || !g.live) return; const c = this.origin && this.origin(), r = this.want; let t = { x: -20000, y: -20000, w: g.w || 512, h: g.wh || 768 };
    if (c && r) { const x = Math.max(0, r.x), y = Math.max(0, r.y), w = Math.min(c.w, r.x + r.w) - x, h = Math.min(c.h, r.y + r.h) - y; if (w > 40 && h > 60) { t = { x: c.x + x, y: c.y + y, w, h }; g.w = w; g.wh = h; } }
    const n = this.w.rect(g.hwnd); if (force || (n && (n.x !== t.x || n.y !== t.y || n.w !== t.w || n.h !== t.h))) this.w.place(g.hwnd, t);
  }
  focus() { const g = this.need(); this.w.focus(g.hwnd); }

  /* ---- the DS's own memory ---- */
  /** melonDS keeps it at the start of one 16 MB shared block. The cartridge header the console copies near the top of its memory proves it's the right one. */
  find(g) {
    const f = fs.openSync(this.rom(g.id), "r"), head = Buffer.alloc(16); fs.readSync(f, head, 0, 16, 0); fs.closeSync(f); let only = [];
    for (const r of this.w.regions(g.h)) { if (r.size < 0x1000000 || r.size > 0x1400000 || (r.type !== 0x40000 && r.type !== 0x20000) || !(r.protect & 0x44)) continue; const b = this.w.read(g.h, r.base + HEAD, 16); if (b && b.equals(head)) return r.base; if (r.type === 0x40000) only.push(r.base); }
    return only.length === 1 ? only[0] : 0;
  }
  ram() { const g = this.need(); if (!g.base) g.base = this.find(g); if (!g.base) throw oops("memory"); const b = this.w.read(g.h, g.base, RAM); if (!b) { g.base = 0; throw oops("memory"); } return b; }
  /** Replaces one team entry everywhere it's stored, only if every place still holds exactly the expected bytes. All or nothing, with the game frozen for that moment. */
  swap(at, from, to) {
    const g = this.need(); if (!g.base) g.base = this.find(g); if (!g.base || !this.w.suspend(g.h)) return false;
    try {
      const has = (o, x) => { const b = this.w.read(g.h, g.base + o, x.length); return !!b && b.equals(x); };
      if (!at.every(o => has(o, from))) return false;
      if (at.every(o => this.w.write(g.h, g.base + o, to)) && at.every(o => has(o, to))) return true;
      for (const o of at) this.w.write(g.h, g.base + o, from); return false;
    } finally { this.w.resume(g.h); }
  }
}
module.exports = { Player, RAM, ROM };
