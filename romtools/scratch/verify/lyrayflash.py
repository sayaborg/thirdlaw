"""検証 506：レイノスの光の砲（$69DA・$69C6、機体 $599C）が撃つ時に出る飾り $2E0C を、状態を順に進めて探し、出た所と絵の並びを出す。画面は 出力.png に並べる。使い方：python3 lyrayflash.py 出力.png [f=200]"""
import sys, glob, os; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s16, SLOTS
from PIL import Image
D = 'assets/original/romdata/states/leynos/'; e = emu(); N = int(sys.argv[2]) if len(sys.argv) > 2 else 200; c = Image.new('RGB', (6 * 262, 4 * 184)); i = 0
for p in sorted(glob.glob(D + '*.bin')):
    try: e.load(open(p, 'rb').read())
    except Exception: continue
    n = 0
    for f in range(N):
        e.step(['RIGHT'] if f % 60 < 20 else []); m = mem(e); w = lambda a: w16(m, a)
        for a in SLOTS:
            if w(a) == 0x2E0C and w(a + 2) == 0x93:
                x, y = s16(w(a + 0xC)), s16(w(a + 8)); print(os.path.basename(p), f, '枠 %04X' % a, (x, y), '絵 %04X' % w(a + 4), '残り', w(a + 0x1A)); n += 1
                if n % 3 == 1 and i < 24 and 0 < x < 320: c.paste(Image.fromarray(e.em.get_screen()).crop((x - 64, y - 45, x + 64, y + 45)).resize((256, 180), 0), (i % 6 * 262, i // 6 * 184)); i += 1
        if n > 400: break
c.save(sys.argv[1])
