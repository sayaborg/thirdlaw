"""任務5の R14 の通常弾。原作ROMの発射時の速さと、直前の機体の移動を測る。
位置と腕の角度から発射元が一つに絞れる場合だけ、機体の速度と対応付ける。
"""
import math
import sys
from pathlib import Path
from statistics import median

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
import leynos2_weapon_fire as W

e = W.e
h = e.peek16


def addr(n):
    return W.OT + 120 * n


def longword(a):
    return h(a) << 16 | h(a + 2)


def diff(a, b):
    return W.s16((a - b) & 65535) / 16


def observe(name, frames):
    W.load(name + '.st')
    e.run(1)
    previous, live = {}, set()
    for f in range(frames):
        e.poke8(0x060189A8, 2)
        e.poke8(0x060189A9, 188)
        e.step([])
        ox, oy = h(0x060189FE), h(0x06018A02)
        actors = {}
        for n in range(80, 127):
            p = addr(n)
            if longword(p + 4) != 0x060A0234:
                continue
            x, y = h(p + 32), h(p + 34)
            angle = h(p + 20) & 1023
            face = -1 if e.peek8(p + 14) & 1 else 1
            a = angle * math.pi / 512
            c, s = math.cos(a), math.sin(a)
            root = W.s16(h(p + 22)) / 16
            muzzle = (x / 16 + face * (12 * c - 8 * s), y / 16 + root + 12 * s + 8 * c)
            actors[p] = x + ox, y + oy, angle, muzzle
        now = {addr(i) for i in range(110, 230) if longword(addr(i) + 4) in (0x06035374, 0x06035380)
               and longword(addr(i)) == 0x06039254}
        for q in sorted(now - live):
            if not f or h(q - 22):
                continue
            spot = h(q + 32) / 16, h(q + 34) / 16
            candidates = [p for p, (_, _, u, muzzle) in actors.items()
                          if u == (h(q + 20) & 1023) and math.dist(spot, muzzle) < 0.125]
            v = math.hypot(W.s16(h(q + 16)), W.s16(h(q + 18))) / 16
            speed = None
            if len(candidates) == 1 and candidates[0] in previous:
                p = candidates[0]
                x, y, _, _ = actors[p]
                px, py, _ = previous[p]
                speed = math.hypot(diff(x, px), diff(y, py))
            yield v, speed
        previous = {p: actor[:3] for p, actor in actors.items()}
        live = now


for state in sys.argv[1:] or ['l2_run_m5_4500']:
    rows = list(observe(state, 500))
    print(state, '発射', len(rows))
    for title, values in [('弾', [v for v, _ in rows]), ('対応する発射元', [u for _, u in rows if u is not None])]:
        if values:
            print(title, len(values), '最小・中央値・最大 %.3f %.3f %.3f px/更新' %
                  (min(values), median(values), max(values)))
