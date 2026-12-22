# レイノス2：歩く機体 R1（動き $060A1E1C）の、考える処理（段）ごとの f と段の 1 回の長さ、記録 $06039114 の弾を出した持ち主（出た f にいちばん近い物の動きの処理）を数える（検証 372 章。計画スレッドの依頼）
# 使い方：python3 romtools/scratch/verify/l2r1who.py 状態 f
import sys, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, F = sys.argv[1], int(sys.argv[2]); e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(1)
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v; L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2); pos = lambda o: (s(e.peek16(o + 0x20)) / 16, s(e.peek16(o + 0x22)) / 16)
stage = collections.Counter(); runs = collections.defaultdict(list); cur = {}; prev = {}; who = collections.Counter(); shotst = collections.Counter(); dist = collections.defaultdict(list); body = 0
for f in range(F):
    e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255); e.step(['A'] if f % 32 < 8 else (['RIGHT'] if f % 200 < 60 else []))
    B = {}
    for n in range(0, 113):
        o = OT + 120 * n; h = L(o + 4)
        if h: B[n] = (h, pos(o), L(o))
        if h == 0x060A1E1C and 0 < s(e.peek16(o + 0x1C)) < 1000:
            t = L(o); stage['%X' % t] += 1; body += 1
            if cur.get(n, (None,))[0] != t:
                if n in cur: runs['%X' % cur[n][0]].append(f - cur[n][1])
                cur[n] = (t, f)
        else: cur.pop(n, None)
    for n in range(113, 230):
        o = OT + 120 * n; h = L(o + 4)
        if h in (0x06035374, 0x06035380) and prev.get(n) not in (0x06035374, 0x06035380) and L(o) == 0x06039114:
            p = pos(o); k = min(B, key=lambda k: abs(B[k][1][0] - p[0]) + abs(B[k][1][1] - p[1])); d = abs(B[k][1][0] - p[0]) + abs(B[k][1][1] - p[1]); who['%X' % B[k][0]] += 1; dist['%X' % B[k][0]].append(round(d))
            if B[k][0] == 0x060A1E1C: shotst['%X' % B[k][2]] += 1
        prev[n] = h
print(st, '難しさ', e.peekL8(0x002FFC00), 'R1 の f', body, '弾の持ち主', dict(who), '距離 px', {k: (min(v), max(v)) for k, v in dist.items()}, 'R1 が撃った段', dict(shotst), 'R1 1 発あたり', body // who['60A1E1C'] if who['60A1E1C'] else None)
for k, v in stage.most_common(14): r = sorted(runs[k]); print('  段', k, 'f', v, '%.0f%%' % (100 * v / body), '回', len(r), '長さ 中央', r[len(r) // 2] if r else None, r[:1], r[-1:])
