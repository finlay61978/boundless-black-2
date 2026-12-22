"use strict";
// Makes the synthetic test cartridge: a valid header, our own two small programs and a made-up team. No game data.
const fs = require("fs"), path = require("path"), code = require("./code.json");
const ORD = ["ABCD", "ABDC", "ACBD", "ACDB", "ADBC", "ADCB", "BACD", "BADC", "BCAD", "BCDA", "BDAC", "BDCA", "CABD", "CADB", "CBAD", "CBDA", "CDAB", "CDBA", "DABC", "DACB", "DBAC", "DBCA", "DCAB", "DCBA"];
function crypt(b, from, to, seed) { for (let i = from; i < to; i += 2) { seed = (Math.imul(seed, 0x41c64e6d) + 0x6073) >>> 0; b.writeUInt16LE((b.readUInt16LE(i) ^ seed >>> 16) & 0xffff, i); } }
/** One 220-byte team entry, stored the way the page's RAM.read expects. */
function mon({ sp, lv, hp, mx, nick, pid }) {
  const b = Buffer.alloc(220), at = c => 8 + 32 * ORD[(pid >>> 13 & 31) % 24].indexOf(c);
  b.writeUInt32LE(pid >>> 0, 0); b.writeUInt16LE(sp, at("A")); b.writeUInt16LE(33, at("B")); b[at("B") + 8] = 35;
  for (let i = 0; i < 11; i++) b.writeUInt16LE(i < nick.length ? nick.charCodeAt(i) : 0xffff, at("C") + 2 * i);
  b[0x8c] = lv; b.writeUInt16LE(hp, 0x8e); b.writeUInt16LE(mx, 0x90);
  let ck = 0; for (let i = 8; i < 136; i += 2) ck = ck + b.readUInt16LE(i) & 0xffff; b.writeUInt16LE(ck, 6);
  crypt(b, 8, 136, ck); crypt(b, 136, 220, pid); return b;
}
const TEAM = [{ sp: 495, lv: 12, hp: 30, mx: 34, nick: "Leafy", pid: 0x1234ABCD }, { sp: 504, lv: 9, hp: 25, mx: 25, nick: "Lookout", pid: 0x0BADF00D }, { sp: 519, lv: 8, hp: 0, mx: 24, nick: "Coo", pid: 0x5EED5EED }];
function team(t) { const b = Buffer.alloc(8 + 1320); b.writeUInt32LE(6, 0); b.writeUInt32LE(t.length, 4); t.forEach((m, i) => mon(m).copy(b, 8 + 220 * i)); return b; }
const crc16 = b => { let c = 0xffff; for (const x of b) { c ^= x; for (let i = 0; i < 8; i++) c = c & 1 ? c >> 1 ^ 0xa001 : c >> 1; } return c; };
/** The first part of the cartridge; everything after it is empty. */
function head() {
  const a9 = Buffer.alloc(0x8000 + 8 + 1320 + 56), p9 = Buffer.from(code.arm9, "base64"), p7 = Buffer.from(code.arm7, "base64");
  p9.copy(a9); team(TEAM).copy(a9, 0x8000);
  const O9 = 0x8000, O7 = O9 + Math.ceil(a9.length / 512) * 512, end = O7 + Math.ceil(p7.length / 512) * 512, r = Buffer.alloc(end);
  r.write("BB2 APP TEST", 0, "latin1"); r.write("IREO01", 12, "latin1"); r[0x14] = 12;
  [O9, 0x02000000, 0x02000000, a9.length, O7, 0x02380000, 0x02380000, p7.length + 3 & ~3].forEach((v, i) => r.writeUInt32LE(v, 0x20 + 4 * i));
  r.writeUInt32LE(0x00586000, 0x60); r.writeUInt32LE(0x001808F8, 0x64); r.writeUInt32LE(end, 0x80); r.writeUInt32LE(0x4000, 0x84);
  r.writeUInt16LE(crc16(r.subarray(0xC0, 0x15C)), 0x15C); r.writeUInt16LE(crc16(r.subarray(0, 0x15E)), 0x15E);
  a9.copy(r, O9); p7.copy(r, O7); return r;
}
/** Status words the test programs keep at this offset in main memory. */
const ST = 0x200000, stat = ram => { const v = i => ram.readUInt32LE(ST + 4 * i); return { magic: v(0), frame: v(1), keys: v(2), x: v(3), y: v(4), pen: v(5), first: v(6), work: v(7), savedMagic: v(8), savedBefore: v(9), savedNow: v(10), everKeys: v(11), touches: v(13) }; };
const MAGIC = 0x54324242, SIZE = 536870912, LIVE = 0x250010, COPIES = [0x300000, 0x326000];
function write(file, size = SIZE) { const h = head(), f = fs.openSync(file, "w"); fs.writeSync(f, h); fs.ftruncateSync(f, size); fs.closeSync(f); }
module.exports = { head, write, mon, team, stat, TEAM, MAGIC, SIZE, LIVE, COPIES };
if (require.main === module) write(path.resolve(process.argv[2] || "test.nds"), +process.argv[3] || SIZE);
