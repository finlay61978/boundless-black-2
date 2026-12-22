"use strict";
// Real mouse and keyboard input plus screenshots for the tests, as a person would do it.
const koffi = require("koffi"), u = koffi.load("user32.dll"), { execFileSync } = require("child_process"), path = require("path"), fs = require("fs");
const pos = u.func("bool __stdcall SetCursorPos(int x, int y)"), mouse = u.func("void __stdcall mouse_event(uint32 f, uint32 x, uint32 y, uint32 d, uintptr_t e)"), key = u.func("void __stdcall keybd_event(uint8 vk, uint8 scan, uint32 f, uintptr_t e)"), map = u.func("uint32 __stdcall MapVirtualKeyW(uint32 c, uint32 t)");
const nap = ms => new Promise(r => setTimeout(r, ms)), OUT = path.resolve(process.env.OUT || "test-out"); fs.mkdirSync(OUT, { recursive: true });
module.exports = {
  nap, OUT,
  async down(x, y) { pos(Math.round(x), Math.round(y)); await nap(60); mouse(2, 0, 0, 0, 0); }, up() { mouse(4, 0, 0, 0, 0); },
  async click(x, y) { await this.down(x, y); await nap(80); this.up(); await nap(80); },
  key(vk, down) { key(vk, map(vk, 0), (down ? 0 : 2) | (vk >= 0x25 && vk <= 0x28 ? 1 : 0), 0); },
  async tap(vk) { this.key(vk, true); await nap(60); this.key(vk, false); await nap(40); },
  shot(name) { try { execFileSync("powershell", ["-NoProfile", "-Command", "Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[System.Windows.Forms.SystemInformation]::VirtualScreen; $i=New-Object System.Drawing.Bitmap $b.Width,$b.Height; [System.Drawing.Graphics]::FromImage($i).CopyFromScreen($b.X,$b.Y,0,0,$i.Size); $i.Save($env:F); $w=640; $j=New-Object System.Drawing.Bitmap $i,$w,([int]($i.Height*$w/$i.Width)); $m=New-Object System.IO.MemoryStream; $j.Save($m,[System.Drawing.Imaging.ImageFormat]::Jpeg); [IO.File]::WriteAllBytes($env:F+'.jpg',$m.ToArray())"], { env: { ...process.env, F: path.join(OUT, name + ".png") } }); const b = fs.readFileSync(path.join(OUT, name + ".png.jpg")).toString("base64"); for (let i = 0; i < b.length; i += 8000) console.log("IMG " + name + " " + b.slice(i, i + 8000)); /* also in the log, so results can be read without downloading artifacts */ } catch (e) { console.log("screenshot failed", e.message.slice(0, 200)); } },
};
