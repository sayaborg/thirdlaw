# レイノス 8c：最後の相手が出す小さい敵（$4CB8）が、実機で地形のますの中にいる f を数える（検証 389 章）。最後の相手の出し方は lydrone.py と同じ。
#  ますは原作の引き方（lymapcheck.py。種類の下 7 ビットが 0 でなければ地形）。使い方：python3 … 相手が出てからの f 数
import sys, os; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_verify import nav
from leynos_watch import emu, mem, w16, s16, s32, D, SLOTS
N = int(sys.argv[1]); e = emu(); e.load(open(D + 'st_scene8c.bin', 'rb').read()); e.run(1); bot = nav('8c', [(73, 128), (1250, 1430), (2400, 1390)], gravity=False, margin=(10, 14)); m = mem(e); g = None; clk = halt = None; P = {}; F = I = me = 0; V = []; runs = []
for f in range(20000):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 100); e.step(bot(f, m) if g is None else (['A' if f // 16 % 2 else 'START'] if halt and f % 8 < 4 else [])); m = mem(e)
    if g is None:
        if any(w16(m, a) == 0x3DE6 for a in SLOTS): g = 0
        else: continue
    halt = w16(m, 0x8076) == clk; clk = w16(m, 0x8076); g += 1; cx, cy, md, base = s16(w16(m, 0xF096)), s16(w16(m, 0xF098)), s16(w16(m, 0xF11A)), w16(m, 0xB718)
    cell = lambda r, c: int(m[(base + r * 32 + (c & 31)) & 0xFFFF] if md > 0 else m[0x6000 + ((r - s16(w16(m, 0xF116))) & 31) * 32 + (c & 31)])
    me += (cell(int(s32(m, 0xB038) + cy) >> 4, int(s32(m, 0xB03C) + cx) >> 4) & 0x7F) != 0   # 引き方の確かめ：自機の中心は地形の中に無いはず
    q = {}
    for a in SLOTS:
        if w16(m, a) != 0x4CB8: continue
        x, y = s32(m, a + 0xC), s32(m, a + 8)
        if not (0 <= x < 320 and 0 <= y < 170): continue
        t = cell(int(y + cy) >> 4, int(x + cx) >> 4) & 0x7F; F += 1; I += t != 0; p = P.get(a); k = p[3] + 1 if p and t else (1 if t else 0)
        if p and t: V.append(((x + cx - p[0]) ** 2 + (y + cy - p[1]) ** 2) ** .5)
        if p and p[3] and not t: runs.append(p[3])
        q[a] = (x + cx, y + cy, t, k)
    P = q
    if g >= N: break
V.sort(); print('相手が出てからの f', g, '画面の中の小さい敵 のべ f', F, '地形の中', I, '中にいる間の速さ px/f 中央', V[len(V) // 2] if V else None, '抜けるまでの f', sorted(runs)[-10:], '回数', len(runs), 'カメラ', cx, cy, '自機の中心が地形の中の f', me)
