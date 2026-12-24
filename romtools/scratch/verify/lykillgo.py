# レイノスの実機：右へ進み、目当ての処理の物が出たら、倒した時と倒さない時で、得点の合計 $808E がいつ・いくつ増えるかを並べる（検証 648 章。lybosspoints.py は止まったままなので、先へ進まないと出ない物に使う）
# 使い方：python3 lykillgo.py 状態 処理[,…] [探す f 3000] [見る f 500] [出てから待つ f 60]   環境変数 REP=f
import sys, os; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
e = emu(); a = sys.argv; HS = {int(x, 16) for x in a[2].split(',')}; N, M, WT = [int(a[i]) if len(a) > i else d for i, d in ((3, 3000), (4, 500), (5, 60))]
tot = lambda m: int('%04X%04X' % (w16(m, 0x808E) & 0xFFFF, w16(m, 0x8090) & 0xFFFF)); b1 = lambda s, v: e.data.memory.assign(0xFF0000 + s, '|u1', v)
p = D + a[1] + '.bin'; p = p if os.path.exists(p) else 'assets/original/romdata/states/leynos/' + a[1] + '.bin'; e.load(open(p, 'rb').read()); done = set(); age = {}
for f in range(N):
    b1(0xB044, 16); e.step(['RIGHT'] if f % 400 < 250 else ['B'] if f % 400 < 270 else []); m = mem(e)
    for s in range(0xB05C, 0xB6E0, 0x2C):
        h = w16(m, s) & 0xFFFF
        if h not in HS: age.pop(s, 0); continue
        age[s] = age.get(s, 0) + 1
        if h in done or age[s] != WT: continue
        done.add(h); S = e.save(); print(a[1], 'f', f, '処理 %X 枠 %X 点の欄 %X 耐久 %d' % (h, s, w16(m, s + 0x18) & 0xFFFF, int(m[s + 0x14])))
        for kill in (0, 1):
            e.load(S); e.step([]); t = tot(mem(e)); L = []; H = []
            kill_every = int(os.environ.get("REP", 0))  # REP=f：その間ごとに倒し直す（耐久が何段も戻る番人）
            for g in range(M):
                if kill and (g == 0 or kill_every and g % kill_every == 0): b1(s + 0x14, 255)
                b1(0xB044, 16); e.step([]); q = mem(e); n = tot(q); k = w16(q, s) & 0xFFFF
                if n != t: L.append((g, n - t)); t = n
                if not H or H[-1][1] != '%X' % k: H.append((g, '%X' % k))
            print('  ', '倒す　　' if kill else 'そのまま', '増え方', L[:12], '処理の移り', H[:10], flush=True)
        e.load(S); e.step([]); m = mem(e)
    if done == HS: break
if not done: print(a[1], '出ない')
