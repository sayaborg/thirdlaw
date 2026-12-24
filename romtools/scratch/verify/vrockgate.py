"""ステージ2 のボスの ＋2E（$1776。岩が出直すかを見る印。$82:B181）と、段 ＋10 が替わる f（実）。python3 -W ignore romtools/scratch/verify/vrockgate.py [f 数=1250]"""
import sys, os, struct
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from emu import Emu
e = Emu('v'); e.load(open(os.path.join(HERE, '..', '..', '..', 'assets/original/romdata/states/st_s2_bossarea.bin'), 'rb').read()); old = None
u = lambda a: struct.unpack_from('<H', e.ram()[0x7E0000], a)[0]
for f in range(int(sys.argv[1]) if len(sys.argv) > 1 else 1250):
    for i, v in ((0, 0), (1, 1)): e.data.memory.assign(0x7E0000 + 0x14D4 + i, '|u1', v)
    e.step([]); s = (u(0x1776), u(0x1748 + 0x10))
    if s != old: print(f, '＋2E %04X ＋10 %04X' % s); old = s
# 輪の段（f 398〜765）の間に岩 0（$1578）の耐久を −1 にして、出直す f を見る：処理 ＋00 が $B1B4 に戻るのは、待ち ＋12 が負になった次の f
e.load(open(os.path.join(HERE, '..', '..', '..', 'assets/original/romdata/states/st_s2_bossarea.bin'), 'rb').read()); old = None
for f in range(780):
    if f == 410: [e.data.memory.assign(0x1578 + 0x7E0000 + 0x0A + i, '|u1', 255) for i in (0, 1)]
    if f == 420: [e.data.memory.assign(0x1578 + 0x7E0000 + 0x12 + i, '|u1', v) for i, v in ((0, 60), (1, 0))]
    e.step([]); s = u(0x1578)
    if f > 400 and s != old: print('岩 0：', f, '＋00 %04X ＋12 %d ボス ＋10 %04X' % (s, u(0x158A), u(0x1758))); old = s
