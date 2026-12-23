# レイノス：画面の中の敵の耐久を 0 にし、当たりを 1 つ受けさせて倒し、そのあと新しく出た物（処理ごとの数）を数え、画面を撮る（検証 398 章）。画面は /tmp/kl.png にだけ書く
#  使い方：python3 -W ignore romtools/scratch/verify/lykillfx.py [状態.bin …]
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, sb, D, SLOTS
from PIL import Image
e = emu(); rows = []
def wb(a, v): e.data.memory.assign(0xFF0000 + a, '>u1', v & 255)
FOE = [a for a in SLOTS if 0xB3A0 <= a < 0xB558]
for st in sys.argv[1:] or ('st_stage2_play.bin', 'st_stage3_play.bin', 'st_stage5_play.bin', 'st_scene4c.bin'):
    e.load(open(D + st, 'rb').read()); done = set(); act = None
    for f in range(1500):
        wb(0xB044, 9); e.step(['RIGHT'] if f % 3 else ['RIGHT', 'B']); m = mem(e)
        if act:
            h, hp, b0, C, I = act; C.append(collections.Counter('%X' % w16(m, a) for a in SLOTS if w16(m, a) and w16(m, a) != b0[a])); I.append(Image.fromarray(e.em.get_screen()).copy())
            if len(C) > 60: rows.append((st, h, hp, C, I)); act = None
        elif f % 5 == 0 and len(done) < 3:
            for a in FOE:
                h, hp = w16(m, a), sb(m[a + 0x14]); x, y = s16(w16(m, a + 0xC)), s16(w16(m, a + 8))
                if h and 0 < hp < 100 and 60 < x < 270 and 30 < y < 190 and h not in done: done.add(h); wb(a + 0x14, 0xFF); act = (h, hp, {b: w16(m, b) for b in SLOTS}, [], []); break
for st, h, hp, C, I in rows:
    print(st, '倒した処理 %X 耐久 %d' % (h, hp))
    for k in (0, 1, 2, 4, 8, 16, 24, 32, 40, 50, 60): print('  +%d' % k, dict(C[k].most_common(6)))
o = Image.new('RGB', (8 * 164, max(1, len(rows)) * 116))
for j, r in enumerate(rows):
    for i, k in enumerate((0, 3, 7, 12, 18, 26, 38, 55)): o.paste(r[4][k].resize((160, 112)), (i * 164, j * 116))
o.save('/tmp/kl.png')
