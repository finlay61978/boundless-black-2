/* Synthetic test cartridge, second processor: passes the pen position to the shared status block. */
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32; typedef volatile u32 vu32; typedef volatile u16 vu16;
#define R16(a) (*(vu16*)(a))
#define ST ((vu32*)0x02200000)
void _start(void) __attribute__((naked, section(".text.start")));
void run(void);
void _start(void) { __asm__("ldr sp, =0x0380FD00\n b run\n"); }
static u8 spi(u8 v, int hold) { while (R16(0x040001C0) & 0x80) {} R16(0x040001C0) = 0x8201 | (hold ? 0x800 : 0); R16(0x040001C2) = v; while (R16(0x040001C0) & 0x80) {} return (u8)R16(0x040001C2); }
static u32 pen(u8 c) { spi(c, 1); u32 h = spi(0, 1); return (h << 5 | spi(0, 0) >> 3) >> 4; }
void run(void) { R16(0x04000304) = 3; for (;;) { while (R16(0x04000004) & 1) {} if (!(R16(0x04000136) & 0x40)) { ST[3] = pen(0xD4); ST[4] = pen(0x94); ST[5] = 1; ST[13]++; } else ST[5] = 0; ST[14] = ~R16(0x04000136) & 3; while (!(R16(0x04000004) & 1)) {} } }
