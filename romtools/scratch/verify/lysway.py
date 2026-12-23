"""検証 540：レイノスの敵の機体と、立っている自機の横の差（実）。python3 lysway.py 状態 f数 [右へ歩く f]
  一度 64 px 以内へ来たあとの差（敵−自機。px）を処理の番地ごとに集める。操縦の種類（＋15）が 4（退く）に替わったあとは別に数える。会話はボタンで送る"""
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, D as DD
e = emu(); e.load(open(DD + sys.argv[1] + '.bin', 'rb').read()); e.step([]); W = int(sys.argv[3]) if len(sys.argv) > 3 else 0
G = collections.defaultdict(list); B = collections.Counter(); st = {}; talk = []
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); e.step(talk or (['RIGHT'] if f < W else [])); m = mem(e)
    T = w16(m, 0x8000) == 1 and 0x5000 <= w16(m, 0x8002) < 0x7000; talk = [['A'], ['B'], ['C'], ['START']][f // 8 % 4] if T and f % 8 < 4 else []
    if T or f < W: continue
    px = s16(w16(m, 0xB03C))
    for a in range(0xB3A0, 0xB558, 0x2C):
        h = w16(m, a)
        if not h: st.pop(a, None); continue
        x = s16(w16(m, a + 12)); d = x - px; q = st.setdefault(a, [0, h, f]); q[0] |= abs(d) < 64
        if q[0]: k = ('退く ' if m[a + 0x15] == 4 else '') + '種%d %04X' % (m[a + 0x15], h); G[k].append(d); B[k] += x < 0 or x >= 320
for k, L in sorted(G.items(), key=lambda t: -len(t[1])):
    if len(L) < 150: continue
    L.sort(); q = lambda p: L[min(len(L) - 1, int(p * len(L)))]; print(sys.argv[1], k, 'のべ', len(L), 'f 横の差 5%%  %d 50%% %d 95%% %d 端 %d %d 画面の外 %d%%' % (q(.05), q(.5), q(.95), L[0], L[-1], 100 * B[k] / len(L)))
