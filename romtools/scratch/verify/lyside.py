"""レイノス：原作を「右へ歩く・拍子で跳ぶ・撃つ」で進め、画面の送りが決めた所を越えるたび（か、決めた f ごと）に画面を撮る。開発版の lyside_proto.js と並べて見る。画面は /tmp にだけ置く
 使い方：python3 lyside.py 出す所 名前,状態,送りの間 px（0 は f ごと）,枚数,f の限り[,fire=0] …"""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[2])]
from leynos_watch import *
out = sys.argv[1]
for a in sys.argv[2:]:
    nm, st, gap, n, lim, *o = a.split(','); gap, n, lim = int(gap), int(n), int(lim); e = emu(); e.load(open(D + st, 'rb').read()); e.run(1)
    k = 0; f = 0; b = bot_right(shoot='fire=0' not in o); base = None; every = lim // n
    while f < lim and k < n:
        m = mem(e); e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); cx, cy = w16(m, 0xF096), w16(m, 0xF098); base = cx if base is None else base
        if (cx >= base + gap * k) if gap else f >= every * (k + 1): e.img().save(f'{out}/{nm}_{k:02d}_hw.png'); print(nm, k, 'f', f, '送り', cx, cy, '自機', w16(m, 0xB03C) + cx, w16(m, 0xB038) + cy); k += 1
        e.step(b(f, m)); f += 1
