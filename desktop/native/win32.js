"use strict";
// The few Windows calls the player needs. Every handle and window used here belongs to the melonDS process we started ourselves.
const koffi = require("koffi");
const k = koffi.load("kernel32.dll"), u = koffi.load("user32.dll"), nt = koffi.load("ntdll.dll");
const P = "uintptr_t";
const api = {
  OpenProcess: k.func("__stdcall", "OpenProcess", P, ["uint32", "bool", "uint32"]),
  CloseHandle: k.func("__stdcall", "CloseHandle", "bool", [P]),
  ReadProcessMemory: k.func("__stdcall", "ReadProcessMemory", "bool", [P, "uint64", "void *", "uint64", "void *"]),
  WriteProcessMemory: k.func("__stdcall", "WriteProcessMemory", "bool", [P, "uint64", "void *", "uint64", "void *"]),
  VirtualQueryEx: k.func("__stdcall", "VirtualQueryEx", "uint64", [P, "uint64", "void *", "uint64"]),
  CreateJobObjectW: k.func("__stdcall", "CreateJobObjectW", P, ["void *", "void *"]),
  SetInformationJobObject: k.func("__stdcall", "SetInformationJobObject", "bool", [P, "int", "void *", "uint32"]),
  AssignProcessToJobObject: k.func("__stdcall", "AssignProcessToJobObject", "bool", [P, P]),
  NtSuspendProcess: nt.func("__stdcall", "NtSuspendProcess", "int32", [P]),
  NtResumeProcess: nt.func("__stdcall", "NtResumeProcess", "int32", [P]),
  FindWindowExW: u.func("__stdcall", "FindWindowExW", P, [P, P, "void *", "void *"]),
  GetWindowThreadProcessId: u.func("__stdcall", "GetWindowThreadProcessId", "uint32", [P, "void *"]),
  IsWindow: u.func("__stdcall", "IsWindow", "bool", [P]),
  IsWindowVisible: u.func("__stdcall", "IsWindowVisible", "bool", [P]),
  GetWindow: u.func("__stdcall", "GetWindow", P, [P, "uint32"]),
  GetWindowTextW: u.func("__stdcall", "GetWindowTextW", "int", [P, "void *", "int"]),
  GetWindowLongPtrW: u.func("__stdcall", "GetWindowLongPtrW", "int64", [P, "int"]),
  SetWindowLongPtrW: u.func("__stdcall", "SetWindowLongPtrW", "int64", [P, "int", "int64"]),
  SetLayeredWindowAttributes: u.func("__stdcall", "SetLayeredWindowAttributes", "bool", [P, "uint32", "uint8", "uint32"]),
  SetWindowPos: u.func("__stdcall", "SetWindowPos", "bool", [P, P, "int", "int", "int", "int", "uint32"]),
  GetWindowRect: u.func("__stdcall", "GetWindowRect", "bool", [P, "void *"]),
  GetClientRect: u.func("__stdcall", "GetClientRect", "bool", [P, "void *"]),
  ClientToScreen: u.func("__stdcall", "ClientToScreen", "bool", [P, "void *"]),
  SetForegroundWindow: u.func("__stdcall", "SetForegroundWindow", "bool", [P]),
  GetForegroundWindow: u.func("__stdcall", "GetForegroundWindow", P, []),
  GetAsyncKeyState: u.func("__stdcall", "GetAsyncKeyState", "int16", ["int"]),
  PostMessageW: u.func("__stdcall", "PostMessageW", "bool", [P, "uint32", "uint64", "int64"]),
};
const g = koffi.load("gdi32.dll");
const draw = {
  GetDC: u.func("__stdcall", "GetDC", P, [P]), ReleaseDC: u.func("__stdcall", "ReleaseDC", "int", [P, P]), PrintWindow: u.func("__stdcall", "PrintWindow", "bool", [P, P, "uint32"]),
  CreateCompatibleDC: g.func("__stdcall", "CreateCompatibleDC", P, [P]), CreateCompatibleBitmap: g.func("__stdcall", "CreateCompatibleBitmap", P, [P, "int", "int"]), SelectObject: g.func("__stdcall", "SelectObject", P, [P, P]), DeleteObject: g.func("__stdcall", "DeleteObject", "bool", [P]), DeleteDC: g.func("__stdcall", "DeleteDC", "bool", [P]),
  SetStretchBltMode: g.func("__stdcall", "SetStretchBltMode", "int", [P, "int"]), StretchBlt: g.func("__stdcall", "StretchBlt", "bool", [P, "int", "int", "int", "int", P, "int", "int", "int", "int", "uint32"]), GetDIBits: g.func("__stdcall", "GetDIBits", "int", [P, P, "uint32", "uint32", "void *", "void *", "uint32"]),
};
const rect = b => ({ x: b.readInt32LE(0), y: b.readInt32LE(4), w: b.readInt32LE(8) - b.readInt32LE(0), h: b.readInt32LE(12) - b.readInt32LE(4) });
const same = (a, b) => BigInt(a) === BigInt(b);
module.exports = {
  // read, write, query, suspend and wait: nothing more
  open(pid) { const h = api.OpenProcess(0x0008 | 0x0010 | 0x0020 | 0x0400 | 0x0800 | 0x100000 | 0x0001 | 0x0100, false, pid); if (!Number(h)) throw new Error("open"); return h; },
  close: h => api.CloseHandle(h),
  read(h, at, size) { const b = Buffer.alloc(size); return api.ReadProcessMemory(h, at, b, size, null) ? b : null; },
  write: (h, at, b) => api.WriteProcessMemory(h, at, b, b.length, null),
  suspend: h => api.NtSuspendProcess(h) >= 0,
  resume: h => api.NtResumeProcess(h) >= 0,
  /** Committed memory regions, in address order. */
  *regions(h) {
    const b = Buffer.alloc(48); let at = 0x10000;
    while (at < 0x7fffffff0000 && Number(api.VirtualQueryEx(h, at, b, 48))) {
      const base = Number(b.readBigUInt64LE(0)), size = Number(b.readBigUInt64LE(24));
      if (b.readUInt32LE(32) === 0x1000) yield { base, size, protect: b.readUInt32LE(36), type: b.readUInt32LE(40) };
      if (!size) return; at = base + size;
    }
  },
  /** Windows ends the child if this app ends without closing it, so a crash never leaves a hidden game behind. */
  tie(h) { const j = api.CreateJobObjectW(null, null), b = Buffer.alloc(144); b.writeUInt32LE(0x2000, 16); return Number(j) && api.SetInformationJobObject(j, 9, b, 144) && api.AssignProcessToJobObject(j, h) ? j : 0; },
  windows(pid) { const out = [], b = Buffer.alloc(4); let w = 0; while (Number(w = api.FindWindowExW(0, w, null, null))) { api.GetWindowThreadProcessId(w, b); if (b.readUInt32LE(0) === pid && api.IsWindowVisible(w)) out.push(w); } return out; },
  title(w) { const b = Buffer.alloc(400), n = api.GetWindowTextW(w, b, 200); return b.toString("utf16le", 0, n * 2); },
  alive: w => api.IsWindow(w),
  owner: w => Number(api.GetWindow(w, 4)), child: w => Number(api.GetWindow(w, 5)),
  /** Out of sight while it starts: fully see-through, and never on the taskbar. */
  veil(w) { api.SetWindowLongPtrW(w, -20, BigInt(api.GetWindowLongPtrW(w, -20)) | 0x80080n); api.SetLayeredWindowAttributes(w, 0, 0, 2); },
  unveil(w) { api.SetLayeredWindowAttributes(w, 0, 255, 2); api.SetWindowLongPtrW(w, -20, BigInt(api.GetWindowLongPtrW(w, -20)) & ~0x80000n); },
  /** Keep the game window above our own window, and minimise it with ours. */
  adopt: (w, parent) => api.SetWindowLongPtrW(w, -8, parent),
  place: (w, r) => api.SetWindowPos(w, 0, r.x, r.y, r.w, r.h, 0x4000 | 0x0010 | 0x0004 | 0x0200),
  rect(w) { const b = Buffer.alloc(16); return api.GetWindowRect(w, b) ? rect(b) : null; },
  client(w) { const b = Buffer.alloc(16), p = Buffer.alloc(8); if (!api.GetClientRect(w, b) || !api.ClientToScreen(w, p)) return null; const r = rect(b); return { x: p.readInt32LE(0), y: p.readInt32LE(4), w: r.w, h: r.h }; },
  focus: w => api.SetForegroundWindow(w), front: () => api.GetForegroundWindow(), same,
  /** A small picture of one window, as RGBA rows from the top. Asks Windows for that window alone, so nothing in front of it or beside it can be in the picture. */
  grab(w, W, H) {
    const r = this.rect(w); if (!r || r.w < 8 || r.h < 8) return null; const dc = draw.GetDC(0), a = draw.CreateCompatibleDC(dc), b = draw.CreateCompatibleDC(dc), A = draw.CreateCompatibleBitmap(dc, r.w, r.h), B = draw.CreateCompatibleBitmap(dc, W, H), a0 = draw.SelectObject(a, A), b0 = draw.SelectObject(b, B);
    try {
      if (!draw.PrintWindow(w, a, 2)) return null; const c = Math.round(Math.min(r.w, r.h * W / H)), d = Math.round(Math.min(r.h, r.w * H / W));
      draw.SetStretchBltMode(b, 4); draw.StretchBlt(b, 0, 0, W, H, a, (r.w - c) >> 1, (r.h - d) >> 1, c, d, 0xCC0020); draw.SelectObject(b, b0);
      const i = Buffer.alloc(40), o = Buffer.alloc(W * H * 4); i.writeUInt32LE(40, 0); i.writeInt32LE(W, 4); i.writeInt32LE(-H, 8); i.writeUInt16LE(1, 12); i.writeUInt16LE(32, 14);
      if (!draw.GetDIBits(b, B, 0, H, o, i, 0)) return null; const v = new Uint32Array(o.buffer, o.byteOffset, W * H); for (let n = 0; n < v.length; n++) { const x = v[n]; v[n] = 0xff000000 | (x & 0xff) << 16 | x & 0xff00 | x >>> 16 & 0xff; } return o;
    } finally { draw.SelectObject(a, a0); draw.SelectObject(b, b0); draw.DeleteObject(A); draw.DeleteObject(B); draw.DeleteDC(a); draw.DeleteDC(b); draw.ReleaseDC(0, dc); }
  },
  held: vk => (api.GetAsyncKeyState(vk) & 0x8000) !== 0,
  post: (w, m, wp, lp) => api.PostMessageW(w, m, wp, lp),
};
