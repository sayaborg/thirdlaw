"""検証 526：レイノス2 で、左・右を押し続けた時に自機が止まる横（世界の px）と、限界の表 $060202E0（左・上・右・下）を並べる。
 使い方：python3 l2edge.py 状態 LEFT|RIGHT|UP|DOWN [拍 900]"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import leynos2_weapon_fire as W
e = W.e; st, key, N = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 900
W.load(st); P = 0x06018960; O = 0x06018968
r32 = lambda a: (lambda v: v - (1 << 32) if v >> 31 else v)(e.peek16(a) << 16 | e.peek16(a + 2))
pos = lambda: ((r32(P + 0x9C) + W.s16(e.peek16(O + 24))) / 16, (r32(P + 0xA0) + W.s16(e.peek16(O + 26))) / 16)
lim = lambda: [r32(0x060202E0 + 4 * i) / 16 for i in range(4)]
o = []; q = None; n = 0; a = pos()
for f in range(N):
    e.step([key]); p = pos(); n = n + 1 if p == q else 0; q = p
    if f % (N // 6) == 0: o.append('%d:%.0f,%.0f' % (f, *p))
print(st, key, '始め', a, '終わり', q, '止まって', n, '限界', lim(), o)
