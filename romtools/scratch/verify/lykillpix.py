"""検証 574：レイノスの、画面の中にいる敵を 1 つ倒し（耐久 +14 の上のバイトに 0xFF）、決まった f の画面を並べて /tmp に写す。原作の絵なので /tmp の外へ出さない。
 python3 lykillpix.py 状態 [処理の番地（上 4 桁）]   番地が無ければ、画面の中にいる敵を並べるだけ"""
import sys, os; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import Emu, mem, w16, s16
from PIL import Image
D = 'assets/original/romdata/states/leynos/'; e = Emu('l'); F = (2, 8, 14, 20, 28, 36, 48, 64, 84, 110)
def load(s): e.load(open(D + s + '.bin', 'rb').read()); e.step([])
def foes(m): return [(s, w16(m, s), w16(m, s + 0x14), s16(w16(m, s + 0xC)), s16(w16(m, s + 8))) for s in range(0xB3A0, 0xB710, 0x2C) if w16(m, s)]
if len(sys.argv) < 3:
    for st in (sys.argv[1:] or sorted(f[:-4] for f in os.listdir(D) if f.startswith('st_') and 'boot' not in f)):
        seen = {}; load(st)
        for f in range(240):
            for s, h, hp, x, y in foes(mem(e)):
                if 0 < x < 320 and 0 < y < 224: seen.setdefault('%04X' % h, (f, hp, x, y))
            e.step(['RIGHT'])
        print(st, seen, flush=True)
    sys.exit()
st, h = sys.argv[1], int(sys.argv[2], 16); load(st); T = None
for f in range(1500):
    T = [q for q in foes(mem(e)) if q[1] == h and 40 < q[3] < 280 and 20 < q[4] < 210]
    if T: break
    e.data.memory.assign(0xFFB044, '|u1', 9); e.step(['RIGHT'])
if not T: print('出なかった'); sys.exit()
s = T[0][0]; print('倒す', T[0]); e.data.memory.assign(0xFF0000 + s + 0x14, '|u1', 0xFF); ims = []
for f in range(max(F) + 1):
    e.data.memory.assign(0xFFB044, '|u1', 9); e.step([])
    if f in F: ims.append(Image.fromarray(e.em.get_screen()))
c = Image.new('RGB', (ims[0].width * 5, ims[0].height * 2))
for i, m in enumerate(ims): c.paste(m, (i % 5 * m.width, i // 5 * m.height))
c.save('/tmp/lk_%s_%04X.png' % (st, h))
