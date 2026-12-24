# レイノスの実機：右へ歩き、時々跳んで、自機の画面の縦 $B038 と、置く点 $F0F2・画面の縦の送り $F098 を集める（検証 650 章）。画面が上下の限りで止まっていない f だけの縦を数える
# 使い方：python3 lyeyey.py f 状態 …
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, D
e = emu(); N = int(sys.argv[1])
for st in sys.argv[2:]:
    e.load(open(D + st + '.bin', 'rb').read()); C = collections.Counter(); X = []; L = 0
    for f in range(N):
        e.data.memory.assign(0xFFB044, '|u1', 16); m = mem(e); t = w16(m, 0xDA1A) | w16(m, 0xDA1C); e.step((['A'] if t and f % 16 < 3 else []) + (['RIGHT'] if f % 300 < 200 else []) + (['B'] if f % 150 < 40 else [])); m = mem(e)
        y, cy, lo = s16(w16(m, 0xB038)), w16(m, 0xF098), w16(m, 0xF116) * 16 - 208
        X.append(cy)
        if cy <= 1 or cy >= lo: L += 1; continue
        C[y] += 1
    print(st, '面', w16(mem(e), 0x805A) if 0 else '', '置く点 $F0F2', w16(mem(e), 0xF0F2), '限りで止まった f', L, '／', N, '送りの縦', min(X), max(X), '自機の縦（多い順）', C.most_common(4), flush=True)
