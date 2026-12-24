"""検証 550：レイノス2 で盾を n f 押して離した時、盾の物（19 番）の欄と、弾が盾に当たるかが、いつ替わるか（実）。python3 l2shieldphase.py [押す長さ]
弾：任務 1 の状態に、敵の弾の代わりに点の当たり $060208E0 が見る「物の印」を直に読む（＋2・＋3・＋7 など、変わったバイトを全部出す）。"""
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; P = W.OT + 120 * 19; M = 0x06018960
n = int(sys.argv[1]) if len(sys.argv) > 1 else 30
W.load('l2_m1_play.st'); e.run(2); W.setslot(2, 13); e.run(60)
rd = lambda b, k: [e.peek8(b + i) for i in range(k)]
a, c = rd(P, 120), rd(M, 160); st = {}
for f in range(n + 24):
    e.step(['R'] if f < n else []); q, r = rd(P, 120), rd(M, 160); o = []
    o += ['盾＋%02X %02X→%02X' % (i, a[i], q[i]) for i in range(120) if a[i] != q[i] and not (0x1F < i < 0x24)]
    o += ['機＋%02X %02X→%02X' % (i, c[i], r[i]) for i in range(160) if c[i] != r[i] and st.get(i, 0) < 5]
    for i in range(160): st[i] = st.get(i, 0) + (c[i] != r[i])
    if o: print('f%d%s' % (f, '（離して %d）' % (f - n) if f >= n else ''), ' '.join(o)[:260])
    a, c = q, r
