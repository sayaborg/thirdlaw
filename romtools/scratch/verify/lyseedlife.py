# レイノスの実機：乱数の種 $805E・$8062 が、面の始まりで決まった値へ戻るか、待った長さや弾の撃ち方で変わるかを見る（検証 600 章）。使い方：python3 lyseedlife.py
import sys, glob, os, warnings; sys.path[:0] = ['romtools']; warnings.filterwarnings('ignore')
from leynos_watch import Emu, mem, w16
e = Emu('l'); P = 'assets/original/romdata/states/leynos/'; g = lambda a: '%04X%04X' % (w16(M, a), w16(M, a + 2))
for p in sorted(glob.glob(P + 'st_boot_*.bin') + glob.glob(P + 'st_stage?.bin')):
    e.load(open(p, 'rb').read()); e.step([]); M = mem(e); a = g(0x805E), g(0x8062)
    for _ in range(120): e.step([])
    M = mem(e); print(os.path.basename(p), '種', *a, '120 f 待つと', g(0x805E), g(0x8062), '面の時計', w16(M, 0x8076))
for wait in (5, 47, 200):   # 装備の画面で待つ長さを変えて始める
    e.load(open(P + 'st_stage2.bin', 'rb').read()); [e.step([]) for _ in range(wait)]; k = 0; ch = []; last = None
    for f in range(1500):
        e.step(['START'] if f % 40 < 3 and k < 60 else []); M = mem(e); v = g(0x8062)
        if v != last and len(ch) < 4: ch.append((f, v, w16(M, 0x8076)))
        last = v
    print('待ち', wait, '種 $8062 の替わり', ch, '1500 f 目', g(0x805E), v, '時計', w16(M, 0x8076))
