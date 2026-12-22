# レイノス2：敵の体を自機に重ねた時に、傷や押しがあるか（検証 312 章）。python3 l2touch.py 状態 [f 数]
# 敵（物 81〜112）を 1 つずつ、毎 f 自機の位置へ置き、敵の弾（113〜299）は遠くへどけて、自機の耐久と速さを、重ねない時と比べる。
import os, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D, os.path.join(D, '..', '..')]
import leynos2_weapon_fire as W
e = W.e; OT, P, HP = 0x06018824, 0x06018994, 0x060189A8; r = lambda a: W.s16(e.peek16(a)); N = int(sys.argv[2]) if len(sys.argv) > 2 else 60
def p(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
u = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
W.load(sys.argv[1]); e.run(2)
def foes(): return [n for n in range(81, 113) if u(OT + 120 * n + 4) and r(OT + 120 * n + 40) > 0]
for f in range(900):
    p(HP, 700)
    if len(foes()) >= 3: break
    e.step(['RIGHT'] if f % 200 < 120 else [])
base = e.save(); F = foes(); print(sys.argv[1], 'f', f, '敵', len(F), '止まり', e.peek16(0x06018A58) & 1)
def run(n):
    e.load(base); p(HP, 700); o = []; h = []
    for i in range(N):
        for k in range(113, 300):
            if u(OT + 120 * k + 4): p(OT + 120 * k + 8 + 26, 0)
        for m in F:
            near = m == n
            for q in (OT + 120 * m + 8, OT + 120 * m + 44):   # 物は位置を 2 つ持つ（動きの記録と、体の記録）
                p(q + 24, r(P + 24) if near else r(P + 24) + 16 * 200); p(q + 26, r(P + 26) if near else r(P + 26) - 16 * 90)
        e.step([]); o.append((e.peek8(0x06018976), r(P + 8), r(P + 10))); h.append(r(HP))
    return o, h
a, ha = run(None); print('重ねない：傷', 700 - min(ha))
for n in F:
    b, hb = run(n); print('物', n, '動き %08X 考える %08X 箱 %08X' % (u(OT + 120 * n + 4), u(OT + 120 * n), u(OT + 120 * n + 112)), '傷', 700 - min(hb), '動きの違い', sum(x != y for x, y in zip(a, b)), flush=True)
