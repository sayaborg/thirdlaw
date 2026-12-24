"""検証 568：撃たれた数え ＋14 に 10 を書いた時と書かない時を、同じ状態から進めて画面を引き、違った点の数を f ごとに出す（0 なら見た目は変わらない）。
 python3 vflashpix.py 処理 状態[,状態…] …（処理:状態 の並び）。画面の外の物は飛ばす"""
import sys, struct; sys.path[:0] = ['romtools']
import numpy as np
from emu import Emu
e = Emu('v'); A = e.data.memory
for q in sys.argv[1:]:
    h, sts = q.split(':'); h = int(h, 16)
    for st in sts.split(','):
        B = open('assets/original/romdata/states/%s.bin' % st, 'rb').read(); hit = None
        e.load(B)
        for f in range(400):
            e.step([]); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]
            A.assign(0x7E14D4, '<u2', 200)
            c = [s for s in range(0x1578, 0x17BC, 0x3A) if W(s) == h and 16 <= W(s + 0x22) < 240 and 16 <= W(s + 0x26) < 208]
            if c: hit = (f, c[0]); break
        if not hit: print('%04X' % h, st, '画面に出ない'); continue
        out = []
        for wr in (0, 1):
            e.load(B)
            for f in range(hit[0] + 1): e.step([]); A.assign(0x7E14D4, '<u2', 200)
            if wr: A.assign(0x7E0000 + hit[1] + 0x14, '<u2', 10)
            I = []
            for f in range(14): e.step([]); A.assign(0x7E14D4, '<u2', 200); I.append(np.array(e.em.get_screen()).copy())
            out.append(I); hp = struct.unpack_from('<H', bytes(e.ram()[0x7E0000]), hit[1] + 0xA)[0]
        print('%04X' % h, st, 'f%d' % hit[0], '耐久 %d' % hp, '違った点', [int((a != b).any(axis=2).sum()) for a, b in zip(*out)], flush=True)
