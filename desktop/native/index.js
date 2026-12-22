"use strict";
// Joins the player to our page. The page comes from the internet, so everything it sends is checked here and nothing it sends is ever used as a path or a process.
const { ipcMain, session, app } = require("electron"), path = require("path"), { Player } = require("./player"), { check } = require("./check");
/** ours(url): is this our site? Returns null where the player can't run. */
function setup({ ours, resources }) {
  if (process.platform !== "win32" || process.arch !== "x64") return null;
  let win32, info; try { win32 = require("./win32"); info = require(path.join(resources, "melonDS.json")); } catch (e) { global.bb2why = e.message; console.error("fast player unavailable:", e.message); return null; }
  const p = new Player({ root: path.join(app.getPath("userData"), "player"), source: path.join(resources, "melonDS.exe"), sha: info.exe, win32 });
  let win = null, me = 0;
  const send = m => { if (win && !win.isDestroyed()) win.webContents.send("bb2", m); };
  p.on("event", send); p.parent = () => me; p.origin = () => win && !win.isDestroyed() && !win.isMinimized() ? win32.client(me) : null;
  const ourFront = () => { const f = win32.front(); return win32.same(f, me) || (p.game && win32.same(f, p.game.hwnd)); };
  // Escape can't reach the page while the game has the keyboard, so full screen is left from here
  p.onTick = g => { if (win && !win.isDestroyed() && win.isFullScreen() && win32.held(0x1B) && win32.same(win32.front(), g.hwnd)) send({ t: "escape" }); };
  const DO = {
    hasRom: a => p.hasRom(a), romBegin: (a, n) => p.romBegin(a, n), romChunk: (a, n, b) => p.romChunk(a, n, b), romEnd: a => p.romEnd(a),
    start: (a, turbo) => { const h = p.want ? p.want.h : 900; return p.start(a, { turbo, scale: Math.max(3, Math.min(8, Math.ceil(h / 384 * 1.5))) }); },
    stop: () => p.stop(), status: () => p.status(), getSave: a => p.getSave(a), saveTime: a => p.saveTime(a), putSave: (a, b) => p.putSave(a, b),
    ram: () => p.ram(), pause: on => p.pause(on), turbo: on => p.turbo(on), button: (i, d) => p.button(i, d), swap: (a, f, t) => p.swap(a, f, t), place: r => p.show(r),
    focus: () => { if (ourFront()) p.focus(); },
    // screen capture needs a click in the page; the app stands in for it, only for this one function and only for the game's window
    share: again => { if (!p.status()) return; if (again) win32.expose(p.game.hwnd); win.webContents.executeJavaScript("window.BB2share&&window.BB2share()", true).catch(() => {}); },
  };
  ipcMain.on("bb2-here", (e, origin) => { e.returnValue = typeof origin === "string" && ours(origin); }); // which page may see the functions; each call is checked again below
  ipcMain.handle("bb2", async (e, name, args) => {
    const f = e.senderFrame; if (!win || win.isDestroyed() || e.sender !== win.webContents || !f || f.parent || !ours(f.url)) return { e: "origin" };
    try { return { v: await DO[name](...check(name, args)) }; } catch (x) { if (!x.code) console.error(name, x); return { e: String(x.code || "failed") }; }
  });
  session.defaultSession.setDisplayMediaRequestHandler((q, done) => { const g = p.game; if (win && !win.isDestroyed() && q.frame === win.webContents.mainFrame && ours(q.frame.url) && g && g.live && q.videoRequested) done({ video: { id: "window:" + g.hwnd + ":0", name: "Boundless Black 2" } }); else done({}); });
  return {
    player: p, preload: path.join(__dirname, "preload.js"),
    attach(w) {
      win = w; me = Number(w.getNativeWindowHandle().readBigUInt64LE(0)); const fit = () => p.fit();
      for (const e of ["move", "resize", "restore", "show", "enter-full-screen", "leave-full-screen", "enter-html-full-screen", "leave-html-full-screen"]) w.on(e, fit);
      w.webContents.on("did-start-navigation", d => { if (d.isMainFrame && !d.isSameDocument) p.stop(); }); w.webContents.on("render-process-gone", () => p.stop()); w.on("session-end", () => p.stop()); w.on("closed", () => p.stop());
    },
  };
}
module.exports = { setup };
