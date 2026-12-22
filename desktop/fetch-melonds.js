"use strict";
// Gets the official melonDS 1.1 for Windows, checks it's exactly the published file, and puts it in vendor/ for the build.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { execFileSync } = require("child_process");
const SHA = "9f3f8a244103be20b5b657af5b0ed1b2a66bb20a7181476a6d294c9a53d4f8c8", NAME = "melonDS-1.1-windows-x86_64.zip";
const FROM = ["https://melonds.kuribo64.net/downloads/" + NAME, "https://github.com/melonDS-emu/melonDS/releases/download/1.1/" + NAME];
const sha = b => crypto.createHash("sha256").update(b).digest("hex"), dir = path.join(__dirname, "vendor");
(async () => {
  let zip; for (const u of FROM) { try { const r = await fetch(u); if (!r.ok) throw new Error("HTTP " + r.status); const b = Buffer.from(await r.arrayBuffer()); if (sha(b) !== SHA) throw new Error("wrong SHA-256 " + sha(b)); zip = b; console.log("verified", u); break; } catch (e) { console.log(u, e.message); } }
  if (!zip) throw new Error("melonDS couldn't be downloaded or didn't match its published SHA-256");
  const tmp = path.join(dir, "unzip"); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true }); fs.writeFileSync(path.join(dir, "m.zip"), zip);
  execFileSync("powershell", ["-NoProfile", "-Command", "Expand-Archive -LiteralPath $env:Z -DestinationPath $env:D -Force"], { stdio: "inherit", env: { ...process.env, Z: path.join(dir, "m.zip"), D: tmp } });
  const all = fs.readdirSync(tmp, { recursive: true }).map(String); console.log(all.join("\n")); const exe = all.find(f => path.basename(f) === "melonDS.exe"); if (!exe) throw new Error("no melonDS.exe inside");
  const b = fs.readFileSync(path.join(tmp, exe)); fs.writeFileSync(path.join(dir, "melonDS.exe"), b); fs.writeFileSync(path.join(dir, "melonDS.json"), JSON.stringify({ version: "1.1", zip: SHA, exe: sha(b) }));
  fs.rmSync(tmp, { recursive: true, force: true }); fs.rmSync(path.join(dir, "m.zip")); console.log("melonDS.exe", b.length, "bytes", sha(b));
})().catch(e => { console.error(e); process.exit(1); });
