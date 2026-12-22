"""検証 325：試合 4 人目（$060A5BBC）の子の物（毎 f の処理 $060A7674）が地面に着くまで見る（実）。子の耐久を 5 に保って撃ち落とされないようにする。
  python3 l2d4fire.py 状態 f数 [保つか 1/0] [入れる間 f]    地面の火 $06036D10・火 $06036A84／$06036C04・広がる物 $06036D70 の数と、自機の耐久の減りを書く。
  4 つ目の数を付けると、その間ごとに相手が止まっている時、銃の係（r10＋28）を投げる所の入口 $060A5E18 にする。自機は相手の横 dx px に置けない（位置は物の並びの基準）ので、間合いは出たまま"""
import sys, os
from collections import Counter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + sys.argv[1], 'rb').read()); e.run(1); OT = 0x06018824
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v >= 32768 else v
for _ in range(30):
    if not e.peek16(0x06018A58) & 0x200: break
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
keep = len(sys.argv) < 4 or sys.argv[3] == '1'; G = int(sys.argv[4]) if len(sys.argv) > 4 else 0; gun = []; last = -999; kid = {}; F = {0x06036D10: '火の始め', 0x06036A84: '火', 0x06036D70: '広がる', 0x06036C04: '爆発の処理', 0x060368D0: '小さい爆発'}; old = None; hp = 700; ends = Counter()
for f in range(int(sys.argv[2])):
    e.poke8(OT + 360 + 0x1C, 2); e.poke8(OT + 360 + 0x1D, 188); now = {}
    for n in range(4, 220):
        b = OT + 120 * n
        if L(b + 4) == 0x060A7674:
            if keep: e.poke8(b + 0x1C, 0); e.poke8(b + 0x1D, 5)
            now[n] = (s16(e.peek16(b + 0x20)) / 16, s16(e.peek16(b + 0x22)) / 16, s16(e.peek16(b + 0x10)) / 16, s16(e.peek16(b + 0x12)) / 16, e.peek16(b + 0x1C))
    for n in now:
        if n not in kid: print(f, '子', n, '出た 位置と速さ', now[n], '自機', s16(e.peek16(OT + 360 + 0x20)) / 16, s16(e.peek16(OT + 360 + 0x22)) / 16); t = f
    for n in kid:
        if n not in now: print(f, '子', n, '消えた', kid[n], '代わり %08X' % L(OT + 120 * n + 4)); ends['%08X' % L(OT + 120 * n + 4)] += 1
    b = OT + 120 * 112
    if L(b + 4) and L(b - 36 + 28) in (0x060A5E18, 0x060A5E60): gun.append(f)
    if G and f - last > G and L(b) == 0x060A60DC and e.peek16(b + 16) == 0:
        last = f
        for i in range(4): e.poke8(b - 36 + 28 + i, 0x060A5E18 >> 24 - 8 * i & 255)
        print(f, '投げる所を入れた 相手の位置', s16(e.peek16(b + 0x20)) / 16, s16(e.peek16(b + 0x22)) / 16)
    kid = now; e.step([]); c = Counter(F[h] for n in range(4, 220) for h in (L(OT + 120 * n + 4),) if h in F); q = s16(e.peek16(OT + 360 + 0x1C))
    if q < 700 and any(h in c for h in ('火の始め', '火', '広がる')): print(f, '自機の減り', 700 - q)
    if c != old: print(f, dict(c)) if c else None; old = c
print('終わり方', dict(ends), '銃の係が投げる所にいた f', len(gun))
