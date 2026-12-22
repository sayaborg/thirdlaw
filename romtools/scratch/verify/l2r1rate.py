# レイノス2：歩く機体 R1（動きの処理 $060A1E1C）が何 f に 1 発撃つか、宙にいる割合、縦に動き始めた（跳んだ・落ちた）回数（検証 368 章）〔訂正 検証 372：弾は出たあと処理が $06035374 → $06035380 と替わる。前はその替わり目も 1 発と数え、弾が 2 倍近く出ていた〕
# 使い方：python3 romtools/scratch/verify/l2r1rate.py 状態 f
import sys, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, F = sys.argv[1], int(sys.argv[2]); e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(1)
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v; L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2); C = collections.Counter(); prev = {}; P = {}; gap = collections.defaultdict(list); G = []
for f in range(F):
    e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255); e.step(['A'] if f % 32 < 8 else (['RIGHT'] if f % 200 < 60 else []))
    for n in range(1, 113):
        o = OT + 120 * n
        if L(o + 4) != 0x060A1E1C or not 0 < s(e.peek16(o + 0x1C)) < 1000: P.pop(n, None); continue
        vy = s(e.peek16(o + 0x12)); C['機体の f'] += 1; C['縦に動く f'] += vy != 0
        if n in P and P[n] == 0 and vy < 0: C['跳んだ'] += 1
        P[n] = vy
    for n in range(113, 230):
        h = L(OT + 120 * n + 4)
        if h in (0x06035374, 0x06035380) and prev.get(n) not in (0x06035374, 0x06035380) and L(OT + 120 * n) == 0x06039114: C['弾'] += 1
        prev[n] = h
print(st, '難しさ', e.peekL8(0x002FFC00), dict(C), '1 発あたり %s f' % (C['機体の f'] // C['弾'] if C['弾'] else 'なし'))
