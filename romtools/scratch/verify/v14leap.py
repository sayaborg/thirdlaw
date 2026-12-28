"""ヴァルケン場面 14：相手（エース）が 1 分に跳ぶ回数と、宙にいる割合。同じ操作の開発版は v14leap_proto.js。使い方：python3 v14leap.py [f 数]"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); ST = open('assets/original/romdata/states/st_sc14_play.bin', 'rb').read(); A = 0x1578; AIR, ON = 0xD9CF, (0xD9EA, 0xDA0B, 0xDA2D)
W = lambda m, a: struct.unpack_from('<h', m, a)[0]; N = int(sys.argv[1]) if len(sys.argv) > 1 else 3600
PADS = {'跳び続ける': lambda t: ['B'] if t % 90 < 20 else [], '往復する': lambda t: ['RIGHT'] if t % 480 < 240 else ['LEFT'], '立つ': lambda t: []}
for name, pad in PADS.items():
    rows = []
    for off in (0, 37, 90):
        e.load(ST); n = air = leaps = f = 0; prev = 0; dx = []
        while n < N:
            m = bytes(e.ram()[0x7E0000]); talk = W(m, 0x1B7A); h = W(m, A) & 0xFFFF
            for a in (0x14D4, 0x14FE): e.data.memory.assign(0x7E0000 + a, '<u2', 384)
            if h: e.data.memory.assign(0x7E0000 + A + 0xA, '<u2', 5500)
            live = not talk and h in (AIR, *ON)
            if live:
                n += 1; air += h == AIR
                if h == AIR and prev in ON: leaps += 1; dx.append(abs(W(m, A + 0x22) - W(m, 0x14EC)))
            prev = h if live else 0
            e.step((['A'] if f % 16 < 3 else []) if talk else pad(n + off)); f += 1
        rows.append((leaps * 3600 / N, air / N)); near = sum(d < 48 for d in dx)
        print('  %s ずらし %d：1 分に %.1f 回、宙 %d%%、自機の近く（横 48 px まで）で跳んだ %d/%d' % (name, off, rows[-1][0], 100 * rows[-1][1], near, len(dx)))
    print('%s 平均：1 分に %.1f 回、宙 %d%%' % (name, sum(r[0] for r in rows) / 3, 100 * sum(r[1] for r in rows) / 3))
