"""レイノス2：人型の敵が段を移った f と、その f に頼まれた効果音を並べる（試作 459）。python3 -W ignore romtools/scratch/verify/l2stepsnd.py 状態 f の数 物の番号
  出力：f [段の処理 r10＋28・絵の処理 r11＋32 の新しい値] 音の番号（自機は動かさない）"""
import sys, gzip; sys.path[:0] = ['romtools']
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); L = lambda p: e.peek16(p) << 16 | e.peek16(p + 2)
e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % sys.argv[1]).read()); e.run(2); N = [n for n in range(81, 113) if L(OT + 120 * n + 4)]; n = int(sys.argv[3]) if len(sys.argv) > 3 else N[0]; print('物', N[:12], '見る', n); p = OT + 120 * n; old = None; T = []
for f in range(int(sys.argv[2])):
    for i, v in enumerate((700 >> 8, 700 & 255)): e.poke8(0x060189A8 + i, v)
    for c in range(8): e.poke8(0x06004DB4 + 4 * c, 0); e.poke8(0x06004DB5 + 4 * c, 0x28)
    e.step([]); q = ['%02X' % e.peek16(0x06004DB4 + 4 * c) for c in range(8) if e.peek16(0x06004DB4 + 4 * c) != 0x28]
    k = ('%06X' % (L(p + 40) & 0xFFFFFF), '%06X' % (L(p + 36) & 0xFFFFFF), '%d' % (e.peek16(p + 0x46)))
    k = k[:2]
    if k != old or q: T.append('%d%s %s' % (f, '' if k == old else list(k), ','.join(q)))
    old = k
print(' / '.join(T))
