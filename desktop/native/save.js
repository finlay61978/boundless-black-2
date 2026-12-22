"use strict";
// Save files. The game's chip holds 512 KB. melonDS keeps exactly that (.sav); DeSmuME adds a short footer (.dsv).
const SIZE = 524288, MARK = Buffer.from("|<--Snip above here to create a raw sav by excluding this DeSmuME savedata footer:"), END = Buffer.from("|-DESMUME SAVE-|");
/** Turns either kind into the exact 512 KB melonDS expects, or returns null if it isn't one of them. */
function toSav(bytes) {
  let b = Buffer.from(bytes);
  if (b.length > END.length && b.subarray(-END.length).equals(END)) { const at = b.lastIndexOf(MARK); if (at < 0) return null; b = b.subarray(0, at); }
  if (b.length < 1000 || b.length > SIZE) return null;
  return b.length === SIZE ? Buffer.from(b) : Buffer.concat([b, Buffer.alloc(SIZE - b.length, 0xff)]);
}
module.exports = { SIZE, toSav };
