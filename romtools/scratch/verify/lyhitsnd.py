# レイノス：武器ごとに、的に当てた時の音（耐久を戻し続ける的）と、敵の種類ごとに倒した時の音を数える（検証 401 章）。頼みは 4 f に 1 回送られるので、1 f ずらした 4 回を合わせる
#  使い方：python3 -W ignore romtools/scratch/verify/lyhitsnd.py
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, sb, D
e = emu(); EN = list(range(0xB3A0, 0xB558, 0x2C)); rts = 0x6F82
put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>i2', v - 65536 if v > 32767 else v); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
B = open(D + 'st_stage2_play.bin', 'rb').read()
for I in range(1, 15):
    T = collections.Counter()
    for o in range(4):
        e.load(B)
        for f in range(150 + o):
            m = mem(e); byte(0xB044, 16); put(0xD056, I); put(0x8096, 0); put(0xD09A, 0x99)
            for i, a in enumerate(EN):
                put(a, 0)
                if i == 0:
                    for q in range(2, 0x2C, 2): put(a + q, 0)
                    put(a, rts); put(a + 8, w16(m, 0xB038)); put(a + 0xC, w16(m, 0xB03C) + 80); byte(a + 0x10, 6); byte(a + 0x14, 100)
            put(0x8088, 0); e.step(['A'] if f >= 60 + o else []); v = w16(mem(e), 0x8088)
            if v and f >= 60: T['%02X' % (v - 1)] += 1
    print('武器', I, '的に当てる', dict(T), flush=True)
seen = {}
for st in ('st_stage2_play', 'st_stage3_play', 'st_stage5_play', 'st_scene4c', 'st_scene6b', 'st_scene7b', 'st_scene8c'):
    e.load(open(D + st + '.bin', 'rb').read()); act = None
    for f in range(1200):
        byte(0xB044, 16); put(0x8088, 0); e.step(['RIGHT', 'B'] if f % 40 < 12 else ['RIGHT']); m = mem(e); v = w16(m, 0x8088)
        if act:
            if v: seen[act[0]][1]['%02X' % (v - 1)] += 1
            if f - act[1] > 12: act = None
        elif f % 13 == 0:
            for a in EN:
                h, hp = w16(m, a), sb(m[a + 0x14]); x, y = s16(w16(m, a + 0xC)), s16(w16(m, a + 8))
                if h and 0 < hp and 30 < x < 290 and 10 < y < 210 and seen.setdefault('%s:%X' % (st, h), [0, collections.Counter()])[0] < 5: seen['%s:%X' % (st, h)][0] += 1; byte(a + 0x14, 0xFF); act = ('%s:%X' % (st, h), f); break
for k, (n, c) in seen.items(): print('倒す', k, n, '回', dict(c))
