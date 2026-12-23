# ヴァルケン場面 8 の護衛：倒したあと、落ちて、また出るまで（検証 455 章）。使い方：python3 v8escback.py 状態 [f 数]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read()); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; U = lambda m, a: struct.unpack_from('<H', m, a)[0]
last = {}; up = {}
for f in range(int(sys.argv[2]) if len(sys.argv) > 2 else 2400):
    m = bytes(e.ram()[0x7E0000]); e.data.memory.assign(0x7E14D4, '<u2', 400)
    for a in range(0x1578, 0x17F7, 0x3A):
        h = U(m, a)
        if not (0xB981 <= h <= 0xBA88 or a in last): continue
        if last.get(a) != h: print('f', f, '枠 %04X 処理 %04X' % (a, h), '画面', W(m, a + 0x22), W(m, a + 0x26), '速さ %.2f' % (W(m, a + 0x1E) + U(m, a + 0x1C) / 65536), '耐久', W(m, a + 0xA), '待ち', W(m, a + 0x30), W(m, a + 0x28), '残り時間', W(m, 0x20A)); last[a] = h
        if h == 0xB9D0: up[a] = up.get(a, 0) + 1
        if up.get(a, 0) == 120: e.data.memory.assign(0x7E0000 + a + 0xA, '<u2', 0xFFFF); up[a] = 0
    e.step(['A'] if W(m, 0x1B7A) and f % 16 < 3 else [])
