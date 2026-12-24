# レイノスの実機：sameplay.py の path と同じ入力で、敵の枠に物が出た f・処理・画面の位置・その時の画面の左上を並べる（検証 599 章）。使い方：python3 samewho.py 状態 [f 数 1800]
import os, sys, struct, warnings, collections; warnings.filterwarnings('ignore'); sys.path.insert(0, 'romtools')
from leynos_watch import Emu, mem, w16
s16 = lambda v: v - 65536 if v > 32767 else v
e = Emu('l'); e.load(open('assets/original/romdata/states/leynos/' + sys.argv[1], 'rb').read()); e.data.update_ram(); live = {}; last = {}; ally = []; N = int(sys.argv[2]) if len(sys.argv) > 2 else 1800; H = collections.Counter(); gone = collections.Counter()
if os.environ.get('SEED'):
    for a in (0x805E, 0x8062): e.data.memory.assign(0xFF0000 + a, '>u4', int(os.environ['SEED']) * 0x9E3779B1 & 0xFFFFFFFF)
for f in range(N):
    e.data.memory.assign(0xFFB044, '|u1', 16); e.step(['RIGHT'] + (['B'] if f % 90 < 20 else [])); m = mem(e); ally.append(sum(1 for a in range(0xB05C, 0xB1E8, 0x2C) if w16(m, a)))
    if f == 0: print('始め 画面', w16(m, 0x8058), w16(m, 0x805C), '自機', s16(w16(m, 0xB03C)), s16(w16(m, 0xB038)))
    for a in range(0xB1E8, 0xB710, 0x2C):
        h = w16(m, a)
        if h and a not in live: live[a] = [h, f]; H['%04X' % h] += 1; print('%d %04X 画面 %d,%d 左上 %d 耐久 %d' % (f, h, s16(w16(m, a + 0xC)), s16(w16(m, a + 8)), w16(m, 0x8058), m[a + 0x14]))
        if h: last[a] = (s16(w16(m, a + 0xC)), s16(w16(m, a + 8)), m[a + 0x14])
        elif not h and a in live: q = live.pop(a); print('   消えた %d（出た %d、%04X） 最後 画面 %d,%d 耐久 %d' % (f, q[1], q[0], *last[a])); gone[(f - q[1]) // 120 * 2] += 1
print('味方の数（自機のほか。60 f ごと）', ' '.join(map(str, ally[::60])))
print(dict(H), '居た秒', sorted(gone.items()))
