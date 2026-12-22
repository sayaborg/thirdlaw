# レイノス2：任務 2 の飛ぶ敵 R6（$060A86C8）の段ごとの動き（検証 374 章）。縦の速さの始め、上がる段の量、壁の手前で位置だけ止まる f、浮く間の顔の向き、浮いてから 1 発目まで、撃たれた枝の縦の向き
# 使い方：python3 romtools/scratch/verify/l2r6.py 状態 f [hit]（hit：浮く間に撃たれた印 r11＋5 を立てる）
import sys, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, F, HIT = sys.argv[1], int(sys.argv[2]), len(sys.argv) > 3; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(1)
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v; s8 = lambda v: v - 256 if v > 127 else v; L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
N = {0x060A8920: 'A', 0x060A8974: 'B', 0x060A89E4: 'C', 0x060A8A20: 'D', 0x060A8A84: 'E', 0x060A8AA4: 'F', 0x060A8B30: 'G', 0x060A8B88: 'H'}; P = {}; I = {}; C = collections.Counter(); out = collections.defaultdict(list); sh = set(); t0 = {}
for f in range(F):
    e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255); e.step([]); me = (s(e.peek16(0x060189AC)), s(e.peek16(0x060189AE)))
    now = {n for n in range(113, 230) if L(OT + 120 * n + 4) in (0x06035374, 0x06035380) and L(OT + 120 * n) == 0x060391DC}
    for n in range(81, 113):
        o = OT + 120 * n
        if L(o + 4) != 0x060A86C8: P.pop(n, None); continue
        k = N.get(L(o), '%X' % L(o)); x, y, vx, vy = (s(e.peek16(o + q)) for q in (0x20, 0x22, 0x10, 0x12)); face = e.peek8(o + 14) & 1; p = P.get(n); C[k] += 1
        if p:
            if k == p[0] == 'F':
                C['F 自機の側を向く' if (me[0] < x) == bool(face) else 'F 逆を向く'] += 1
                if HIT and f - t0.get(n, f) == 20: e.poke8(o + 13, 1)
            if k == 'D' and p[0] == 'C': out['D 始めの縦の速さ（前の f）'].append((p[4] / 16, vy / 16)); I[n] = y
            if p[0] == 'D' and k == 'E': out['D で上がった px'].append((y - I.get(n, y)) / 16)
            if k == 'F' and p[0] == 'E': t0[n] = f; out['F'].append(f)
            if k == p[0] and k in 'BDH':
                C[k + ' 横 速さがあるのに動かない'] += abs(vx) >= 16 and x == p[1]; C[k + ' 縦 速さがあるのに動かない'] += abs(vy) >= 32 and abs(y - p[2]) <= 8
            if k == 'H' and p[0] == 'G': out['H 自機の縦−敵、縦の加速'].append(((me[1] - y) / 16, s8(e.peek8(o - 32)), '横 自機−敵', (me[0] - x) / 16, s8(e.peek8(o - 33))))
        P[n] = (k, x, y, vx, vy)
        for b in now - sh:
            q = OT + 120 * b
            if n in t0 and k == 'F' and abs(s(e.peek16(q + 0x20)) - x) < 16 * 40 and abs(s(e.peek16(q + 0x22)) - y) < 16 * 40: out['F に入ってから弾 f'].append(f - t0[n])
    sh = now
print(st, 'hit' if HIT else '', dict(C)); [print('  ', k, v[:14]) for k, v in out.items()]
