# ヴァルケン：自機の処理 $82:8C31 のあいだ、画面の 8 px おきの点に自機を置いて 1 f 進め、会話 87EF の印 $020C が立つ所と、自機がどう押されたかを数える（検証 446 章）
# 使い方：python3 vwallgrid.py 状態 進めるf…
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; st = sys.argv[1]
def poke(a, v): e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); g = 0
for adv in map(int, sys.argv[2:]):
    while g < adv: poke(0x14D4, 400); poke(0x14EC, 128); poke(0x14F0, 122); e.step([]); g += 1
    raw = e.em.get_state(); m = bytes(e.ram()[0x7E0000]); C = collections.Counter(); hit = []
    if W(m, 0x14CA) & 0xFFFF != 0x8C31: print(adv, '処理が替わった %04X' % (W(m, 0x14CA) & 0xFFFF)); break
    for y in range(16, 224, 8):
        for x in range(16, 248, 8):
            e.em.set_state(raw); poke(0x14EC, x); poke(0x14F0, y); poke(0x1952, x); poke(0x1954, y); e.step([]); q = bytes(e.ram()[0x7E0000]); dx, dy = W(q, 0x14EC) - x, W(q, 0x14F0) - y
            k = '会話' if W(q, 0x20C) else '押された' if abs(dx) > 1 or abs(dy) > 1 else '触れない'; C[k] += 1
            if k == '会話': hit.append((x, y, dx, dy))
    print(st, 'f', adv, 'カメラ', W(m, 0x19CC), W(m, 0x19CE), dict(C), hit[:12]); e.em.set_state(raw)
