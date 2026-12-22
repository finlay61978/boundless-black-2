"use strict";
// Opens the packaged app several times with the same data and says what the page sees.
const { _electron } = require("playwright-core"), path = require("path"), fs = require("fs"), os = require("os"), { spawn } = require("child_process"), nap = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn(process.execPath, [path.join(__dirname, "../../server.js")], { env: { ...process.env, PORT: 8099 } }), exe = path.resolve(process.argv[2]), data = fs.mkdtempSync(path.join(os.tmpdir(), "bb2r "));
(async () => { await nap(1500); for (let i = 0; i < 5; i++) {
  const app = await _electron.launch({ executablePath: exe, env: { ...process.env, BB2_URL: "http://localhost:8099/", BB2_DATA: data, ELECTRON_ENABLE_LOGGING: "1" } }); for (const s of ["stdout", "stderr"]) app.process()[s].on("data", d => console.log("NOTE " + i + " " + s + ": " + String(d).trim().slice(0, 500)));
  const page = await app.firstWindow(); await nap(5000); console.log("NOTE", i, JSON.stringify(await page.evaluate(() => [typeof BB2Native, location.href, crossOriginIsolated, !!(navigator.serviceWorker && navigator.serviceWorker.controller), navigator.userAgent.slice(-40)])), JSON.stringify(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().map(w => [w.webContents.getURL(), w.webContents.getOSProcessId(), w.webContents.mainFrame.processId]))));
  if (i === 2) { await page.evaluate(async () => { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); }); }
  if (i === 1) { await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.webContents.reloadIgnoringCache(); }); await nap(3000); console.log("NOTE after full reload", await page.evaluate(() => typeof BB2Native)); }
  await app.close(); } srv.kill(); process.exit(0); })().catch(e => { console.error("FAILED", e); process.exit(1); });
