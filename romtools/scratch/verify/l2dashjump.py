"""検証 328：レイノス2 の機体 8 機の、立つ・ダッシュからの跳び。離れる速さ（$06025326・$06025328 の表とくらべる）と高さ（位置の差。実）
  python3 l2dashjump.py 機体の番号…    機体ごとに、跳ぶを 1 f・40 f 押す"""
import sys, os
D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D, os.path.join(D, '..', '..')]
from saturn_emu import Sat
s16 = lambda v: v - 65536 if v >= 32768 else v
e = Sat(); e.run(2)
for n in map(int, sys.argv[1:]):
    e.load(open('/home/claude/rom/saturn_save/l2_body%d_b.st' % n, 'rb').read()); e.run(30); base = e.save()
    T = [s16(e.peek16(a)) for a in (0x06025326, 0x06025328, 0x0602532A)]; print('機体', n, '表：ダッシュ', T[0], '立つ', T[1], '重さ', T[2], '（1/256 px/f）')
    for nm, run, k in (('立って', 0, []), ('ダッシュ', 16, ['RIGHT', 'R2'])):
        for h in (1, 40):
            e.load(base)
            for f in range(run): e.step(k)
            y = [s16(e.peek16(0x06018A02)) / 16]; v = []; st = []
            for f in range(110): e.step(k + (['A'] if f < h else [])); y.append(s16(e.peek16(0x06018A02)) / 16); v.append(s16(e.peek16(0x0601899E))); st.append(e.peek8(0x06018976))
            i = next((i for i, q in enumerate(st) if q == 8), None); w = v[i:] if i is not None else []; y0 = y[i]   # y[i]＝状態 8 に入る直前の高さ（しゃがむ 8 f の間に坂を進む分を除く）
            print('   %s %2d f 押す：離れる %s、切ったあと %s、高さ %.1f px、状態 %s' % (nm, h, w[:2], w[2:4], y0 - min(y[i:]), [q for j, q in enumerate(st) if not j or st[j - 1] != q][:8]))
