"use strict";
// Settings for melonDS 1.1. Names and rules come from its own source (src/frontend/qt_sdl/Config.cpp, EmuInstance.cpp, EmuInstanceInput.cpp, tag 1.1).
// melonDS uses <its folder>/portable/melonDS.toml when that folder exists, so it never sees a melonDS the player already has.
const KEY = { up: 0x01000013, down: 0x01000015, left: 0x01000012, right: 0x01000014, enter: 0x01000004, space: 0x20, f22: 0x01000045, f23: 0x01000046 };
/** Keys nobody has on their keyboard: the app presses these to pause and to switch turbo. */
const SEND = { turbo: 0x85, pause: 0x86 };
/** On-screen buttons, in RetroPad order: B, Y, Select, Start, Up, Down, Left, Right, A, X, L, R. Each is [Windows key, message bits]; they match Keyboard below. */
const PAD = [[0x58, 0x2D0001], [0x53, 0x1F0001], [0x56, 0x2F0001], [0x0D, 0x1C0001], [0x26, 0x1480001], [0x28, 0x1500001], [0x25, 0x14B0001], [0x27, 0x14D0001], [0x5A, 0x2C0001], [0x41, 0x1E0001], [0x51, 0x100001], [0x45, 0x120001]];
const val = v => typeof v === "string" ? JSON.stringify(v) : v && v.f !== undefined ? v.f.toFixed(1) : String(v);
const toml = (o, path = "") => { let s = "", t = ""; for (const [k, v] of Object.entries(o)) if (v && typeof v === "object" && v.f === undefined) t += "\n[" + path + k + "]\n" + toml(v, path + k + "."); else s += k + " = " + val(v) + "\n"; return s + t; };
/** o: saves (folder), gl, scale 1-16, turbo (times normal speed, 0 for no limit), and for tests limit/jit. */
function config(o) {
  const pad = { A: 1, B: 0, X: 3, Y: 2, L: 4, R: 5, Select: 6, Start: 7, Up: 0x1110101, Down: 0x1010104, Left: 0x0110108, Right: 0x0010102, HK_FastForward: 0x521FFFF };
  return toml({
    LimitFPS: o.limit !== false, AudioSync: false, TargetFPS: { f: 60 }, FastForwardFPS: { f: o.turbo ? 60 * o.turbo : 1000 }, PauseLostFocus: false,
    Emu: { ConsoleType: 0, DirectBoot: true, ExternalBIOSEnable: false },
    JIT: { Enable: o.jit !== false, MaxBlockSize: 32, BranchOptimisations: true, LiteralOptimisations: true, FastMemory: true },
    Screen: { UseGL: !!o.gl, VSync: false, VSyncInterval: 1 },
    "3D": { Renderer: o.gl ? 1 : 0, GL: { ScaleFactor: o.gl ? o.scale : 1, BetterPolygons: false, HiresCoordinates: true }, Soft: { Threaded: true } },
    Mouse: { Hide: false },
    Instance0: {
      SaveFilePath: o.saves, SavestatePath: o.saves, CheatFilePath: o.saves, EnableCheats: false, JoystickID: 0,
      Audio: { Volume: 256 }, Firmware: { Language: 1, Username: "Player" }, Gdb: { Enabled: false },
      Keyboard: { Up: KEY.up, Down: KEY.down, Left: KEY.left, Right: KEY.right, A: 0x5A, B: 0x58, X: 0x41, Y: 0x53, L: 0x51, R: 0x45, Start: KEY.enter, Select: 0x56, HK_FastForward: KEY.space, HK_FastForwardToggle: KEY.f22, HK_Pause: KEY.f23 },
      Joystick: pad,
      Window0: { Enabled: true, ScreenLayout: 0, ScreenSizing: 0, ScreenRotation: 0, ScreenGap: 0, ScreenSwap: false, IntegerScaling: false, ScreenAspectTop: 0, ScreenAspectBot: 0, ScreenFilter: !!o.gl, ShowOSD: false },
      Window1: { Enabled: false }, Window2: { Enabled: false }, Window3: { Enabled: false },
    },
  });
}
module.exports = { config, SEND, PAD };
