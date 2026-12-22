"use strict";
// The only things the page can ask the app for. Runs in Electron's sandbox; the app checks every call again.
const { contextBridge, ipcRenderer } = require("electron");
const home = (process.argv.find(a => a.startsWith("--bb2-origin=")) || "").slice(13);
// A window can keep its first, still empty page's globals when our site loads into it, and this script doesn't run again then.
// Showing these functions to a page gives it nothing by itself: the app looks at the caller's real address on every call.
const early = location.href === "about:blank" || location.href === "";
if (window.top === window && home && (location.origin === home || early)) {
  const call = n => async (...a) => { const r = await ipcRenderer.invoke("bb2", n, a); if (r.e) throw new Error(r.e); return r.v; };
  const api = {}; for (const n of ["hasRom", "romBegin", "romChunk", "romEnd", "start", "stop", "status", "getSave", "saveTime", "putSave", "ram", "swap", "pause", "turbo", "place", "button", "focus", "share"]) api[n] = call(n);
  api.on = f => { ipcRenderer.on("bb2", (_e, m) => f(m)); };
  contextBridge.exposeInMainWorld("BB2Native", api);
} else console.warn("fast player: not offered to " + location.href);
