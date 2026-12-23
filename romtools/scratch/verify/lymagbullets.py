# レイノス：弾の残り（$D09A〜、BCD）が減った f のすべてで弾の物（$ACC0〜）が生まれるか（検証 419 章）
#  使い方：python3 romtools/scratch/verify/lymagbullets.py 状態 武器の番号…   （枠 0 に武器を入れ、残りを 20 にして 700 f 撃ち続ける）
import sys; sys.path.insert(0, 'romtools')
from leynos_watch import emu, mem, w16, D
e = emu(); st = open(D + sys.argv[1] + '.bin', 'rb').read(); put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v)
for k in map(int, sys.argv[2:]):
    e.load(st); put(0x8096, 0); put(0xD056, k); put(0xD09A, 0x20); put(0xB746, 0); pv = 0x20; dec = []; born = []; old = {}
    for f in range(700):
        e.data.memory.assign(0xFFB044, '|u1', 16); e.step(['A'] if f % 4 < 3 else []); m = mem(e); v = w16(m, 0xD09A) & 0xFFFF
        if v < pv: dec.append(f)
        pv = v; cur = {a: (w16(m, a) & 0xFFFF, w16(m, a + 0xC)) for a in range(0xACC0, 0xAE78, 0x2C)}
        for a, c in cur.items():
            o = old.get(a)
            if c[0] and o is not None and (o[0] == 0 or abs(c[1] - w16(m, 0xB03C)) < 40 and abs(o[1] - c[1]) > 30): born.append(f)
        old = cur
    t = sorted(set(born)); from collections import Counter; print(k, '弾', len(born), '1 回に出た数', sorted(Counter(Counter(born).values()).items()), '減った回数', len(dec), dec[:22], '弾の生まれた f', len(t), '減って前後 1 f に弾の無い所', [f for f in dec if not set(t) & {f - 1, f, f + 1}], '長い間', [(a, b - a) for a, b in zip(t, t[1:]) if b - a > 30])
