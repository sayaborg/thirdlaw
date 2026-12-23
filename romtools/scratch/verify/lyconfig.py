# レイノス：設定の 4 つの値（難しさ $FFF2・武器の切りかえ $FFF0・照準の型 $FFEC・遊びをやめる操作 $FFEE）が何を変えるかを実機で見る（検証 403 章）
#  使い方：python3 -W ignore romtools/scratch/verify/lyconfig.py
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, sb, D
import emu as E
R = open(E.ROM['l'], 'rb').read(); e = emu()
put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
S = lambda st: e.load(open(D + st + '.bin', 'rb').read())
# 1. 電源を入れた時の値
e.em.reset() if hasattr(e.em, 'reset') else None
for f in range(600): e.step([])
print('電源のあと', {'%X' % a: w16(mem(e), a) for a in (0xFFF2, 0xFFF0, 0xFFEC, 0xFFEE)})
# 2. 武器の切りかえと照準
for name, a in (('武器の切りかえ $FFF0', 0xFFF0), ('照準の型 $FFEC', 0xFFEC)):
    for v in (0, 1):
        S('st_stage2_play'); put(a, v); put(0xD056, 1); put(0xD058, 5); put(0xD05A, 6); w = []; g = []
        for f in range(240):
            byte(0xB044, 16)
            if a == 0xFFF0: k = ['C'] if f % 30 == 5 else []
            else: k = ['UP'] if f < 40 else ['DOWN'] if 60 <= f < 100 else ['RIGHT'] if f >= 130 and f < 190 else []
            e.step(k); m = mem(e); w.append(w16(m, 0x8096)); g.append(w16(m, 0xB04A) >> 8)
        print(name, v, '武器の枠', w[::30] if a == 0xFFF0 else '', '角 0〜16', g[::10] if a == 0xFFEC else '')
# 3. 難しさの表を入れかえて、敵の出る数と耐久力。表 46 バイトは $F0C0〜$F0CD（出やすさ 5 語・拍子 4）と $F0D0〜$F0EF（耐久 32）へ入る
SL = list(range(0xB3A0, 0xB558, 0x2C)); cnt = {}
for st in ('st_stage2_play', 'st_scene6b', 'st_stage5_play'):
    for lv, t in ((0, 0x1FB10), (4, 0x1FB3E), (8, 0x1FB6C)):
        n = 0; hp = collections.defaultdict(collections.Counter)
        for o in range(3):
            S(st); m = mem(e); old = [w16(m, 0xF0C0 + 2 * i) for i in range(5)]; r0 = 608; T = [int.from_bytes(R[t + 2 * i:t + 2 * i + 2], 'big') for i in range(5)]
            for i in range(14): byte(0xF0C0 + i, R[t + i])
            for i in range(32): byte(0xF0D0 + i, R[t + 14 + i])
            put(0x805E, 12345 * (o + 1)); prev = {a: 0 for a in SL}
            for f in range(900):
                byte(0xB044, 16); put(0xF0BC, T[3]); put(0xF0BE, 0); e.step([]); m = mem(e)
                for a in SL:
                    h = w16(m, a)
                    if h and prev[a] == 0: n += 1; hp['%04X' % h][int(m[a + 0x14])] += 1
                    prev[a] = h
                    if h and f % 8 == 7: put(a, 0); prev[a] = 0
        print(st, '難しさ', lv, '出やすさ（4 段目）', T[3], '2700 f で出た数', n, '見こみ', round(2700 * T[3] / 65536, 1), {k: dict(v) for k, v in sorted(hp.items())}, flush=True)
