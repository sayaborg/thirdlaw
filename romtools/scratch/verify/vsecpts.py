"""検証 587：種類 0x00（処理 $82:F5F5。壊せる区画・樽・エンジン・砲台）の、副番号 ＋10 ごとの得点 ＋0C と始めの耐久を、実機の状態から集める。 python3 vsecpts.py"""
import sys, glob, os; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); G = {}
for p in sorted(glob.glob('assets/original/romdata/states/st_*.bin')):
    try: e.load(open(p, 'rb').read())
    except Exception: continue
    e.step([]); m = bytes(e.ram()[0x7E0000]); w = lambda a: m[a] | m[a + 1] << 8
    for s in range(0x1578, 0x17F6, 0x3A):
        if w(s) == 0xF5F5 and w(s + 2) & 0xFF == 0x82 or w(s) == 0xF5F5: G.setdefault((w(s + 0x10), '%X' % w(s + 0xC)), {}).setdefault((w(0x19D0), w(s + 0xA)), os.path.basename(p)[3:-4])
for k in sorted(G): print('副番号', k[0], '得点', k[1], '（場面, 耐久）：状態', dict(list(G[k].items())[:6]))
