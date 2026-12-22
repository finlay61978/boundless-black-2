"use strict";
// The only things the page can ask the app for. Runs in Electron's sandbox; the app checks every call again.
const { contextBridge, ipcRenderer } = require("electron");
// Asked, not passed on the command line: when the page's service worker starts first, the page shares its process, which has no arguments from us.
if (window.top === window && ipcRenderer.sendSync("bb2-here", location.origin) === true) {
  const call = n => async (...a) => { const r = await ipcRenderer.invoke("bb2", n, a); if (r.e) throw new Error(r.e); return r.v; };
  const api = {}; for (const n of ["hasRom", "romBegin", "romChunk", "romEnd", "start", "stop", "status", "getSave", "saveTime", "putSave", "ram", "swap", "pause", "turbo", "place", "button", "focus", "share"]) api[n] = call(n);
  api.on = f => { ipcRenderer.on("bb2", (_e, m) => f(m)); };
  contextBridge.exposeInMainWorld("BB2Native", api);
}
