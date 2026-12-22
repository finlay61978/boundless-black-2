// Windows app: a window onto the site with its own storage, so everyone is always on the same version.
"use strict";
const { app, BrowserWindow, dialog, shell, session, Menu } = require("electron");
const path = require("path"), HOME = new URL(process.env.BB2_URL || require("./config.json").url);
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
if (!app.requestSingleInstanceLock()) app.quit();
let win;
const ours = u => { try { return new URL(u).origin === HOME.origin; } catch { return false; } };
const outside = u => { if (/^https:\/\//.test(u)) shell.openExternal(u); };
function open() {
  win = new BrowserWindow({ width: 1366, height: 860, minWidth: 480, minHeight: 600, backgroundColor: "#173540", icon: path.join(__dirname, "build/icon.png"),
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false } });
  const c = win.webContents; c.setUserAgent(c.getUserAgent() + " BoundlessApp/" + app.getVersion());
  c.setWindowOpenHandler(({ url }) => { outside(url); return { action: "deny" }; });
  c.on("will-navigate", (e, url) => { if (!ours(url)) { e.preventDefault(); outside(url); } });
  c.on("will-prevent-unload", e => { if (dialog.showMessageBoxSync(win, { type: "question", buttons: ["Close", "Keep playing"], defaultId: 1, cancelId: 1, message: "Close the game?", detail: "Save inside the game first, or you'll lose anything since your last save." }) === 0) e.preventDefault(); });
  const go = () => win && !win.isDestroyed() && win.loadURL(HOME.href).catch(() => {});
  c.on("did-fail-load", (_e, code, _d, url, main) => { if (main && code !== -3 && ours(url)) { win.loadFile(path.join(__dirname, "waiting.html")); setTimeout(go, 5000); } });
  go();
}
app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on("window-all-closed", () => app.quit());
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const okay = p => ["fullscreen", "clipboard-sanitized-write", "persistent-storage", "pointerLock", "screen-wake-lock"].includes(p);
  session.defaultSession.setPermissionRequestHandler((wc, p, done) => done(ours(wc.getURL()) && okay(p)));
  open();
});
