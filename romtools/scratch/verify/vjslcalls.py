# ヴァルケン：処理の番地を渡すと、呼ぶ所（JSL・JML と、同じ組の中の JSR・JMP）を ROM 全体から並べる（検証 521 章）。命令の途中から読んだ偽の行も混じる。使い方：python3 romtools/scratch/verify/vjslcalls.py 84:933F …
import sys; sys.path[:0] = ['romtools']
import emu
r = open(emu.ROM['v'], 'rb').read()
for s in sys.argv[1:]:
    b, a = (int(x, 16) for x in s.split(':')); L = bytes([a & 255, a >> 8]); o = []
    for i in range(len(r) - 3):
        B, A = 0x80 + i // 0x8000, 0x8000 + i % 0x8000
        if r[i] in (0x22, 0x5C) and r[i + 1:i + 4] == L + bytes([b]): o.append('%02X:%04X' % (B, A))
        elif r[i] in (0x20, 0x4C) and r[i + 1:i + 3] == L and B == b: o.append('%02X:%04X局' % (B, A))
    print(s, len(o), ' '.join(o))
