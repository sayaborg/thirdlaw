"""検証 552：任務の始まりに、選んでいる武器の枠（$060FB7E7。255＝未選択）と倍率が、何をした f に変わるか（実）。python3 l2selstart.py 状態 f:ボタン[+ボタン]:長さ ... """
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; st = sys.argv[1]; P = [(int(a), b.split('+'), int(c)) for a, b, c in (q.split(':') for q in sys.argv[2:])]
W.load(st + '.st'); q = None; o = []
for f in range(500):
    v = (e.peek8(0x060FB7E7), e.peek16(0x060202F8), e.peek8(0x06018A58))
    if v != q: o.append('f%d 枠 %d 目標 %d 会話 %d（倍率 %d）' % ((f,) + v + (e.peek16(0x06018A14),)))
    q = v; e.step([b for a, B, c in P if a <= f < a + c for b in B])
print(st, ' '.join(sys.argv[2:]) or '押さない', '｜', ' / '.join(o), '｜ 終わり 倍率', e.peek16(0x06018A14), '枠の中', [e.peek16(W.SLOT + 64 * i) >> 8 for i in range(8)])
