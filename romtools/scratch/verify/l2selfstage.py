"""検証 554：レイノス2 の自機の段（$06018990 の番地）が替わる f と、その時の高さ（足もと、px）・縦の動き（実）。python3 l2selfstage.py 状態 f:ボタン:長さ …"""
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; u = lambda p: e.peek16(p) << 16 | e.peek16(p + 2); P = [(int(a), b, int(c)) for a, b, c in (q.split(':') for q in sys.argv[2:])]
W.load(sys.argv[1] + '.st'); q = None; o = []; y0 = u(0x06018A00); p = y0; top = 0
for f in range(160):
    h = u(0x06018990); y = u(0x06018A00)
    if h != q: o.append('f%d %X 高さ %.1f 縦 %.2f' % (f, h, (y0 - y) / 16, (p - y) / 16))
    q, p, top = h, y, max(top, (y0 - y) / 16); e.step([b for t, b, l in P if t <= f < t + l])
print(sys.argv[1:], '頂 %.1f' % top, ' / '.join(o))
