"""レイノス2：ダッシュから跳んで、宙で方向を離した時の横の速さ（px/f）。12 f おき。
  python3 l2airrelease.py 状態の置き場 [状態の名前] [助走の f]    助走は 0 なら立って跳ぶ。跳んで 20 f 後に、離す・ダッシュだけ離す・押し続ける・逆を押す（ダッシュ無しと有り）"""
import sys, os
D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D, os.path.join(D, '..', '..')]
from saturn_emu import Sat
S, name, run = sys.argv[1], (sys.argv[2:] + ['l2_body1_b'])[0], int((sys.argv[3:] + [40])[0]); P = lambda a: e.peek16(a)
s16 = lambda v: v - 65536 if v >= 32768 else v
e = Sat(); e.run(2); e.load(open(os.path.join(S, name + '.st'), 'rb').read()); e.run(30); base = e.save()
for nm, k in (('離す', []), ('ダッシュだけ離す', ['RIGHT']), ('押し続ける', ['RIGHT', 'R2']), ('逆を押す', ['LEFT']), ('逆へダッシュ', ['LEFT', 'R2'])):
    e.load(base)
    for f in range(run): e.step(['RIGHT', 'R2'])
    x = []; st = []; y = []
    for f in range(130):
        e.step(((['RIGHT', 'R2'] if run else []) if f < 20 else k) + (['A'] if f < 60 else [])); x.append((P(0x060189FC) << 16 | P(0x060189FE)) / 16); y.append(s16(P(0x06018A02)) / 16); st.append(e.peek8(0x06018976))
    print(nm, '横', ' '.join('%.2f' % ((x[i + 4] - x[i]) / 4) for i in range(0, 124, 8)), '｜高さ', ' '.join('%.0f' % (y[0] - y[i]) for i in range(0, 124, 8)), '｜状態', [(j, q) for j, q in enumerate(st) if not j or st[j - 1] != q])
