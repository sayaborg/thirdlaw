# レイノス2：任務の始めに自機が宙から落ちる長さと高さ（検証 425 章。335.3 の【未】）。高さは、縦の速さ（$0601899E、1/256 px／f）を着くまで足した値
#  使い方：python3 romtools/scratch/verify/l2startfall.py
import os, sys; sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
import leynos2_weapon_fire as W
e = W.e; H = lambda: e.peek16(0x06018990) << 16 | e.peek16(0x06018992)
for m in (1, 2, 3, 4):   # 5・6 は地上から、7 は無重力（335.3）
    W.load('l2_begin_m%d.st' % m); p = None; seq = []; y = 0; top = 0; vm = 0; end = None
    for f in range(300):
        h = H(); v = W.s16(e.peek16(0x0601899E)) / 256
        if h == 0x0602D476: y += v; vm = max(vm, v)
        if h != p: seq.append((f, '%08X' % h, round(y, 1)))
        p = h; e.step([])
    print('任務', m, '（f, 自機の処理, それまでに落ちた px）', seq[:7], '落ちる速さの最大', vm, flush=True)
