"""任務 2 の落石の位置と速度をエミュレーターで測る。

python3 romtools/scratch/verify/l2rocktrack.py 500 14 > /tmp/rocks.json
初回は岩の初速を変えず、以降は原作の範囲内で初速を与える。自機の耐久は毎フレーム補う。
各軌道の t は [フレーム, 横, 下, 横速度, 下速度]。単位は px と px/f。
tests/fixtures/l2_rocks.json は 77 軌道の初期条件、最終位置の横座標、経過フレーム数。
"""
import json
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from leynos2_weapon_fire import e, OT as T, SAVE, s16 as S


def P32(a):
    return e.peek16(a) << 16 | e.peek16(a+2)


def pk(a, v):
    e.poke8(a, v >> 8 & 255)
    e.poke8(a+1, v & 255)


NF, NR = int(sys.argv[1]), int(sys.argv[2])
with open(SAVE + 'l2_run_m2_1500.st', 'rb') as f:
    st0 = f.read()
random.seed(84); out = []
for rep in range(NR):
    e.load(st0); e.run(1); tr = {}
    if rep:
        for k in range(20, 250):
            o = T + 120 * k
            if P32(o) == 0x060A9838 and P32(o + 4) == 0x060A9668: pk(o + 0x10, -random.randrange(64) & 65535); pk(o + 0x12, (random.randrange(128) - 56) & 65535)
    for f in range(NF):
        pk(0x060189A8, 3000); e.run(1); cx, cy = P32(0x060189FC), P32(0x06018A00)
        for k in range(20, 250):
            o = T + 120 * k
            if P32(o) != 0x060A9838 or P32(o + 4) != 0x060A9668: continue
            x, y = [(((S(e.peek16(o + a)) + c) & 0xffffffff) / 16) - 1024 for a, c in ((0x20, cx), (0x22, cy))]
            tr.setdefault(k, []).append([f, round(x, 2), round(y, 2), S(e.peek16(o + 0x10)) / 16, S(e.peek16(o + 0x12)) / 16, e.peek16(o - 20) & 7])
    for k, t in tr.items():   # 枠の使い回しと、地図の左の端（横 20）の先で切る
        a = [t[0]]; end = 0
        for q in t[1:]:
            if q[1] < 20: end = 1; break
            if q[0] != a[-1][0] + 1 or abs(q[1] - a[-1][1]) > 12 or q[5] != a[-1][5]: break
            a.append(q)
        if len(a) > 40: out.append({'rep': rep, 'k': k, 'sz': a[0][5], 'end': end, 't': [q[:5] for q in a]})
print(json.dumps(out))
