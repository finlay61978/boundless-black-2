#!/bin/sh
# Rebuilds code.json from the two C files. Needs clang, lld and llvm-objcopy. The result is committed so tests don't need a compiler.
set -e; cd "$(dirname "$0")"; T=$(mktemp -d)
one() { clang --target=armv5te-none-eabi -mcpu=$2 -marm -Os -ffreestanding -fno-builtin -mfloat-abi=soft -c $1.c -o $T/$1.o; ld.lld -Ttext=$3 -e _start --no-rosegment $T/$1.o -T /dev/stdin -o $T/$1.elf <<L
SECTIONS { . = $3; .all : { *(.text.start) *(.text*) *(.rodata*) *(.data*) *(.bss*) } /DISCARD/ : { *(.ARM.*) *(.comment) } }
L
llvm-objcopy -O binary $T/$1.elf $T/$1.bin; }
one arm9 arm946e-s 0x02000000; one arm7 arm7tdmi 0x02380000
printf '{"arm9":"%s","arm7":"%s"}\n' "$(base64 -w0 $T/arm9.bin)" "$(base64 -w0 $T/arm7.bin)" > code.json; ls -l $T; rm -r "$T"
