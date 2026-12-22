/* Synthetic test cartridge, main processor. Written for this repository's tests; contains nothing from any game.
   It shows a moving 3D shape on the top screen and a pattern with a touch marker on the bottom one, keeps a team in memory,
   writes a boot counter to the save chip, and keeps the processor busy so speed readings are a worst case. */
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32; typedef volatile u32 vu32; typedef volatile u16 vu16;
#define R32(a) (*(vu32*)(a))
#define R16(a) (*(vu16*)(a))
#define ST ((vu32*)0x02200000)   /* status block: see rom.js */
#define TEAM 0x02250010
#define BLOB ((const u32*)0x02008000)
#define TEAMLEN (8 + 1320)
void _start(void) __attribute__((naked, section(".text.start")));
void run(void);
void _start(void) { __asm__("ldr sp, =0x02280000\n b run\n"); }
void *memcpy(void *d, const void *s, u32 n) { u8 *a = d; const u8 *b = s; while (n--) *a++ = *b++; return d; }
void *memset(void *d, int c, u32 n) { u8 *a = d; while (n--) *a++ = c; return d; }
static u8 spi(u8 v, int hold) { R16(0x040001A0) = 0xA000 | (hold ? 0x40 : 0); R16(0x040001A2) = v; while (R16(0x040001A0) & 0x80) {} return (u8)R16(0x040001A2); }
static void flash_read(u32 at, u8 *d, int n) { spi(0, 1); spi(3, 1); spi(at >> 16, 1); spi(at >> 8, 1); spi(at, 1); for (int i = 0; i < n; i++) d[i] = spi(0, i < n - 1); }
static void flash_write(u32 at, const u8 *s, int n) { spi(0, 1); spi(6, 0); spi(0, 1); spi(10, 1); spi(at >> 16, 1); spi(at >> 8, 1); spi(at, 1); for (int i = 0; i < n; i++) spi(s[i], i < n - 1); }
static const short sine[16] = { 0, 1567, 2896, 3784, 4095, 3784, 2896, 1567, 0, -1567, -2896, -3784, -4095, -3784, -2896, -1567 };
static int sn(int a) { int i = a >> 4 & 15, f = a & 15; return sine[i] + (sine[(i + 1) & 15] - sine[i]) * f / 16; }
static void vtx(int x, int y, int z) { R32(0x0400048C) = (x & 0xffff) | (u32)y << 16; R32(0x0400048C) = z & 0xffff; }
static void frame3d(u32 t) {
  R32(0x04000440) = 0; R32(0x04000454) = 0; R32(0x04000440) = 2; R32(0x04000454) = 0;
  R32(0x040004A4) = 0x1F00C0; R32(0x04000500) = 0;
  int s = sn(t) * 3 / 4, c = sn(t + 64) * 3 / 4;
  for (int k = 0; k < 24; k++) { int z = k * 150 - 1800, m = 24 - k; int x = s * m / 24, y = c * m / 24;
    R32(0x04000480) = (31 - k) | (k + 7) << 5 | (k & 1 ? 25 : 4) << 10; vtx(x, y, z); vtx(-x / 2 - y * 3 / 4, -y / 2 + x * 3 / 4, z); vtx(-x / 2 + y * 3 / 4, -y / 2 - x * 3 / 4, z); }
  R32(0x04000504) = 0; R32(0x04000540) = 0;
}
static void box(int x, int y, int r, u8 c) { vu16 *v = (vu16*)0x06200000; for (int j = y - r; j <= y + r; j++) for (int i = (x - r) & ~1; i <= x + r; i += 2) if (i >= 0 && i < 256 && j >= 0 && j < 192) v[(j * 256 + i) >> 1] = c < 2 ? (((i >> 4 ^ j >> 4) & 1) * 0x101) : c * 0x101; }
void run(void) {
  R32(0x04000208) = 0; R16(0x04000204) &= ~0x0800;
  for (int i = 0; i < 64; i++) ST[i] = 0;
  /* team: one live copy, plus two copies 0x26000 apart like the ones inside a loaded save, which must never be edited */
  memcpy((void*)TEAM, BLOB, TEAMLEN); memcpy((void*)0x02300000, BLOB, TEAMLEN); memcpy((void*)0x02326000, BLOB, TEAMLEN);
  u32 b[4]; flash_read(0x100, (u8*)b, 16); ST[8] = b[0]; ST[9] = b[1];
  b[1] = b[0] == 0x45564153 ? b[1] + 1 : 1; b[0] = 0x45564153; flash_write(0x100, (u8*)b, 16); flash_read(0x100, (u8*)b, 16); ST[10] = b[1];
  R32(0x04000304) = 0x820F; R16(0x04000240) = 0x8080 & 0xff00; *(volatile u8*)0x04000242 = 0x84;
  R32(0x04000000) = 1 << 16 | 1 << 8 | 1 << 3; R16(0x04000060) = 1 << 3 | 1 << 4; R16(0x04000008) = 0; R16(0x05000000) = 0x2000;
  R32(0x04000580) = 0xBFFF0000; R32(0x04000350) = 4 | 6 << 5 | 12 << 10 | 31 << 16; R16(0x04000354) = 0x7FFF;
  R32(0x04001000) = 1 << 16 | 1 << 10 | 5; R16(0x0400100C) = 0x4080; R16(0x04001020) = 0x100; R16(0x04001022) = 0; R16(0x04001024) = 0; R16(0x04001026) = 0x100; R32(0x04001028) = 0; R32(0x0400102C) = 0;
  R16(0x05000400) = 0x7FFF; R16(0x05000402) = 0x5294; R16(0x05000404) = 0x001F; R16(0x05000406) = 0x03E0;
  box(128, 96, 128, 1);
  u32 f = 0, work = 1, px = 128, py = 96; ST[0] = 0x54324242;
  for (;;) {
    frame3d(f);
    int bar = f & 255; box((bar - 4) & 255, 180, 4, 0); box(bar, 180, 4, 3);
    if (ST[5]) { box(px, py, 6, 0); px = ST[3] & 255; py = ST[4] & 255; box(px, py, 6, 2); }
    ST[2] = ((~R16(0x04000130)) & 0x3ff) | ST[14] << 10; ST[11] |= ST[2]; ST[6] = R32(TEAM + 8);
    while (R16(0x04000006) >= 192) { work = work * 1664525 + 1013904223; ST[7]++; }
    while (R16(0x04000006) < 192) { for (int i = 0; i < 32; i++) work = (work << 7 | work >> 25) * 1664525 + f; ST[7]++; }
    ST[12] = work; ST[1] = ++f;
  }
}
