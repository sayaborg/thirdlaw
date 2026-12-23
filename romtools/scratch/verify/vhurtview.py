# ヴァルケン：自機が傷を受けたあとの画面（背景の赤み・自機の点滅）を f ごとに測る（検証 397 章）。使い方：python3 -W ignore romtools/scratch/verify/vhurtview.py
#  傷のあとの数え $196A（24 から）、背景の赤み＝自機から離れた画面の角の平均の色、自機＝OAM のうち自機の枠の近く 24 px の駒の数
import sys, struct; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from emu import Emu
import valken_shots as VS
e = Emu('v')
for st in ('st_s5_play', 'st_sc16_play', 'st_sc11_play', 'st_s2_right_bot', 'st_s3_corr'):
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); k = 0; r = []
    for f in range(1500):
        m = bytes(e.ram()[0x7E0000]); W = lambda q: struct.unpack_from('<H', m, q)[0]
        if not k and W(0x196A) == 24: k = 1
        if k:
            s = e.em.get_screen().astype(int); x, y = W(0x14EC), W(0x14F0); c = s[4:60, (0 if x > 128 else 200):(56 if x > 128 else 256)].reshape(-1, 3).mean(0)
            n = sum(1 for i in range(128) if m[0x49C + 0 + i * 4] and abs(m[0x49C + i * 4] - x) < 24 and abs(m[0x49D + i * 4] - y) < 28)
            r.append('%d:%s/%d' % (W(0x196A), ','.join('%d' % v for v in c), n)); k += 1
        if k > 30: break
        e.step(['A'] if f % 40 < 3 else (['RIGHT'] if f % 90 < 30 else []))
    print(st, f, ' '.join(r))
