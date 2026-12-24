"""検証 583：レイノスの状態ファイルごとに、曲の番号 $FF808A と遊びの係を並べる。 python3 lysongno.py"""
import sys, glob, os; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, D
e = emu()
for p in sorted(glob.glob(D + 'st_*.bin')):
    e.load(open(p, 'rb').read()); e.step([]); m = mem(e)
    print(os.path.basename(p)[:-4].ljust(22), '曲 %X' % w16(m, 0x808A), '係 %04X' % w16(m, 0x8002), '時計', w16(m, 0x804C))
