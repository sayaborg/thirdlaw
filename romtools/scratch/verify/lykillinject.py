# レイノスの実機：動いている敵の枠 1 つの処理・点・耐久を、目当ての相手の物に書きかえ、倒した時に得点の合計 $808E が増えるかを見る（検証 648 章。その相手まで行く状態が無い時の代わり。倒れる処理そのものは原作のプログラムが動く）
# 使い方：python3 lykillinject.py 状態 処理:点の欄（16 進）:耐久[:+1A の値] …
import sys, os; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
s16 = lambda m, a: (w16(m, a) & 0xFFFF ^ 0x8000) - 0x8000
e = emu(); b1 = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255); b2 = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
tot = lambda m: int('%04X%04X' % (w16(m, 0x808E) & 0xFFFF, w16(m, 0x8090) & 0xFFFF))
p = D + sys.argv[1] + '.bin'; p = p if os.path.exists(p) else 'assets/original/romdata/states/leynos/' + sys.argv[1] + '.bin'; e.load(open(p, 'rb').read()); t = None
for f in range(2000):
    b1(0xB044, 16); e.step([]); m = mem(e)
    t = next((s for s in range(0xB3A0, 0xB6E0, 0x2C) if 0x1000 < (w16(m, s) & 0xFFFF) < 0x8000 and int(m[s + 0x14]) and w16(m, s + 0x18) and 40 < s16(m, s + 0xC) < 280 and 20 < s16(m, s + 8) < 200), None)
    if t: break
if not t: sys.exit(sys.argv[1] + ' 的の枠が無い')
SETS = [tuple(int(v, 16) for v in x.split('=')) for x in os.environ.get('SET', '').split(',') if x]   # SET=番地=値,…：始めに書く変数（$B72E 障壁が壊れた、$8086 番人が動き出した）
S = e.save(); print(sys.argv[1], 'f', f, '的の枠 %X 処理 %X 点の欄 %X' % (t, w16(m, t) & 0xFFFF, w16(m, t + 0x18)))
for q in [None] + sys.argv[2:]:
    e.load(S); e.step([]); L = []
    for k, v in SETS: b2(k, v)
    if q: x = q.split(':'); b2(t, int(x[0], 16)); b2(t + 0x18, int(x[1], 16)); b1(t + 0x14, int(x[2])); [b2(t + 0x1A, int(x[3]))] if len(x) > 3 else 0; e.step([])
    a = tot(mem(e)); b1(t + 0x14, 255); H = []
    for g in range(500):
        b1(0xB044, 16); e.step([]); m = mem(e); n = tot(m); k = '%X' % (w16(m, t) & 0xFFFF)
        if n != a: L.append((g, n - a)); a = n
        if not H or H[-1][1] != k: H.append((g, k))
    print('  ', q or 'もとの敵のまま', '増え方', L[:8], '処理の移り', H[:8], flush=True)
