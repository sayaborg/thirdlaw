"""設計の見直し 106：レイノスの状態ファイルごとの、面の番号 $805A・場面・重力 $B71E（32 bit）・自機の処理（1D2E＝無重力、1BEE＝空中、1DDE＝地上）。
試作の面の表（tools/make_leynos.py の SCENES の「無重力か」）と比べる。 python3 lygrav.py"""
import sys, os, glob
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from leynos_watch import emu, mem, w16, s16, D
e = emu()
for p in sorted(glob.glob(D + 'st_*.bin')):
    try: e.load(open(p, 'rb').read()); e.run(1); [e.step([]) for _ in range(30)]
    except Exception as x: print(os.path.basename(p), '読めない'); continue
    m = mem(e); print('%-24s 面 %d 重力 %05X 自機 %04X 画面 %d,%d' % (os.path.basename(p), w16(m, 0x805A) + 1, w16(m, 0xB71E) << 16 | w16(m, 0xB720), w16(m, 0xB030), w16(m, 0xF096), w16(m, 0xF098)))
