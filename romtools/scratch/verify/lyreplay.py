# レイノスの実機：同じ状態から、自機の動かし方だけを変えて進め、出た敵・味方の種類と面の時計の並びがどれだけ同じかを見る（検証 600 章）。使い方：python3 lyreplay.py 状態 [f 数 3000]
import sys, warnings; sys.path[:0] = ['romtools']; warnings.filterwarnings('ignore')
from leynos_watch import Emu, mem, w16
e = Emu('l'); D = open('assets/original/romdata/states/leynos/' + sys.argv[1], 'rb').read(); N = int(sys.argv[2]) if len(sys.argv) > 2 else 3000
P = [lambda f: ['RIGHT'] if f % 200 < 120 else [], lambda f: (['RIGHT'] if f % 200 < 121 else []) + (['B'] if f % 170 < 15 else []), lambda f: ['LEFT'] if f % 300 < 60 else [], lambda f: ['RIGHT'] + (['A'] if f % 8 < 4 else [])]; R = []
for p in P:
    e.load(D); live = {}; L = []; T = []; r0 = None
    for f in range(N):
        e.data.memory.assign(0xFFB044, '|u1', 16); e.step(p(f)); m = mem(e); now = {s: w16(m, s) for s in range(0xB05C, 0xB710, 0x2C) if w16(m, s)}
        for s in now:
            if s not in live: L.append((w16(m, 0x8076), '%04X' % now[s]))
        live = now
    R.append(L)
A = set(R[0]); TA = {t for t, _ in A}
for i, L in enumerate(R): print(sys.argv[1], '動かし方', i, '出た数', len(L), '0 と同じ時計・同じ種類', len(A & set(L)), '同じ時計（種類は問わず）', len({t for t, _ in L} & TA), '始め', ' '.join('%d:%s' % q for q in L[:14]))
