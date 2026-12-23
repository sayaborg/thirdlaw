# レイノス2：任務の始めの力（gbr＋160）と満タン（＋162）・耐久（＋164）を、内蔵の記憶（保存データの中）から読む（検証 427 章。423 の【未】の答え）。使い方：python3 romtools/scratch/verify/l2startpower.py
import os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', '..')]
import l2energy as E
for m in range(1, 8):
    E.W.load('l2_begin_m%d.st' % m); o = []
    for f in range(121):
        if f in (0, 1, 2, 10, 120): o.append((f, E.g(160), E.g(162), E.g(164)))
        E.e.step([])
    print('任務', m, '（f, 力, 満タン, 耐久）', o, flush=True)
