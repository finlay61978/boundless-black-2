"use strict";
// Every value the page can send, and the only shapes it may have.
const { RAM, ROM } = require("./player");
const bad = () => { throw Object.assign(new Error("argument"), { code: "argument" }); };
const id = x => typeof x === "string" && /^bb2[\w-]{1,40}$/.test(x) ? x : bad(), flag = x => typeof x === "boolean" ? x : bad();
const int = (x, a, b) => Number.isSafeInteger(x) && x >= a && x <= b ? x : bad();
const bytes = (x, a, b) => x instanceof Uint8Array && x.length >= a && x.length <= b ? Buffer.from(x.buffer, x.byteOffset, x.length) : bad();
const none = a => a.length ? bad() : undefined;
/** Checks one call from the page and returns clean arguments. */
const CHECK = {
  hasRom: ([a]) => [id(a)], romBegin: ([a, n]) => [id(a), int(n, ROM, ROM)], romChunk: ([a, n, b]) => [id(a), int(n, 0, ROM), bytes(b, 1, 16 << 20)], romEnd: ([a]) => [id(a)],
  start: ([a, t]) => [id(a), int(t, 0, 16)], stop: a => [none(a)], status: a => [none(a)],
  getSave: ([a]) => [id(a)], saveTime: ([a]) => [id(a)], putSave: ([a, b]) => [id(a), bytes(b, 1000, 3e6)],
  ram: a => [none(a)], pause: ([a]) => [flag(a)], turbo: ([a]) => [flag(a)], button: ([i, d]) => [int(i, 0, 11), flag(d)], focus: a => [none(a)], share: ([a]) => [flag(a)],
  swap: ([at, f, t]) => { if (!Array.isArray(at) || at.length < 1 || at.length > 8 || new Set(at).size !== at.length) bad(); return [at.map(o => int(o, 8, RAM - 220) % 4 ? bad() : o), bytes(f, 220, 220), bytes(t, 220, 220)]; },
  place: ([r]) => r === null ? [null] : r && typeof r === "object" ? [{ x: int(r.x, -20000, 20000), y: int(r.y, -20000, 20000), w: int(r.w, 1, 20000), h: int(r.h, 1, 20000) }] : bad(),
};
const check = (name, args) => { if (typeof name !== "string" || !Object.hasOwn(CHECK, name) || !Array.isArray(args) || args.length > 3) bad(); return CHECK[name](args); };

module.exports = { check };
