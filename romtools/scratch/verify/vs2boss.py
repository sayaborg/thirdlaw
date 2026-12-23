"""設計の見直し 106：ヴァルケン ステージ2 の終わりの敵の手前で、画面の横 $19CC と左右の限り $19C8・$19CA がどう替わるか。
何も押さない・右・左の 3 とおりで動かす。 python3 romtools/scratch/verify/vs2boss.py"""
import sys, glob, struct; sys.path.insert(0, 'romtools')
from emu import Emu
r = lambda e, a: struct.unpack_from('<H', e.ram()[0x7E0000], a)[0]
e = Emu('v')
for st in sys.argv[1:] or ('st_s2_inside', 'st_s2_bossarea', 'st_s2_right_bot', 'st_s2_right_top'):
    for key in ([], ['RIGHT'], ['LEFT']):
        e.load(open(glob.glob('assets/original/romdata/states/**/%s.bin' % st, recursive=True)[0], 'rb').read()); old = None; n = 0
        print('==', st, key)
        for f in range(900):
            e.data.memory.assign(0x7E14D4, '<u2', 0x100); e.step(key)
            v = [r(e, a) for a in (0x19C8, 0x19CA)]
            if v != old or f % 100 == 0: print('f%d 画面 %d,%d 限り 左 %d 右 %d 上 %d 下 %d 自機の画面 %d,%d' % (f, r(e, 0x19CC), r(e, 0x19CE), *v, r(e, 0x19C4), r(e, 0x19C6), r(e, 0x14EC), r(e, 0x14F0))); n += 1
            old = v
            if n > 18: break
