"""着地の土ぼこりが出る条件：立った自機を h px 持ち上げて落とし、着いた時の縦の速さと、飾りの枠（$02C0〜、0x30 おき）に新しく出た物を並べる"""
import sys; sys.path[:0] = ['romtools']
from gunhazard import Game, WRAM
g = Game(); g.start(int(sys.argv[1]) if len(sys.argv) > 1 else 0, sys.argv[2] if len(sys.argv) > 2 else '5-1'); e = g.e; S = e.save()
u = lambda w, a: int.from_bytes(bytes(w[a:a + 2]), 'little'); s32 = lambda w, a: int.from_bytes(bytes(w[a:a + 4]), 'little', signed=True) / 65536
slots = range(0x2C0, 0x2C0 + 0x30 * 24, 0x30)
for h in (8, 9, 10, 11, 12):
    e.load(S); w = e.ram()[WRAM]; y = s32(w, 0xE18)
    e.data.memory.assign(0x7E0E1A, '<u2', int(y) - h)
    base = {a for a in slots if u(w, a)}; v = top = 0; new = []; f0 = None
    for f in range(60):
        e.step([]); w = e.ram()[WRAM]; vy = s32(w, 0xE10); top = max(top, vy)
        for a in slots:
            if u(w, a) and a not in base: new.append((f, hex(a), hex(u(w, a)))); base.add(a)
            elif not u(w, a): base.discard(a)
    print(h, 'px 落ち 最大の落下', round(top, 2), 'px/f', new[:6], flush=True)
