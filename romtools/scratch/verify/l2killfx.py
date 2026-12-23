# レイノス2：画面の中の敵の耐久を 0 にして、倒れた f から新しく出る物（処理ごとの数）を数え、画面を撮る（検証 398 章）。画面は /tmp/kz.png にだけ書く
#  使い方：python3 -W ignore romtools/scratch/verify/l2killfx.py
import sys, gzip, collections; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat
from PIL import Image
e = Sat(); e.run(2); D = 'assets/original/romdata/states/leynos2/'; rows = []
def W16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
A = [0x06018824 + 120 * n for n in range(9, 300)]
for st in sys.argv[1:] or ('l2_begin_m1', 'l2_m4_r4b', 'l2_m2_gate'):
    e.load(gzip.open(D + st + '.st.gz').read()); e.run(1); done = set(); act = None
    for f in range(420):
        W16(0x060189A8, 700)
        if act is None and f > 60 and f % 10 == 0:
            for a in A[72:104]:
                h = L(a + 4); hp = e.peek16(a + 0x1C)
                if 0x060A0000 <= h < 0x060C0000 and 0 < hp < 0x4000 and h not in done and len(done) < 3 and L(a + 0x28) and e.peek16(a + 0x26) >= 0x2000:
                    done.add(h); W16(a + 0x20, 0x4000 + 60 * 16); W16(a + 0x22, 0x4000 - 40 * 16); e.step([]); act = (h, hp, {b: L(b + 4) for b in A}, [], [], a); W16(a + 0x1C, 0); break
        e.step([])
        if act:
            h, hp, b0, C, I, a = act; now = {b: L(b + 4) for b in A}; C.append(collections.Counter('%08X' % v for b, v in now.items() if v and v != b0[b])); I.append(e.img().convert('RGB').copy())
            if len(C) > 48: rows.append((st, h, hp, C, I)); act = None
for st, h, hp, C, I in rows:
    print(st, '倒した処理 %08X 耐久 %d' % (h, hp))
    for k in (0, 1, 2, 4, 8, 16, 24, 32, 40, 48): print('  +%d' % k, dict(C[k].most_common(5)))
o = Image.new('RGB', (8 * 164, max(1, len(rows)) * 124))
for j, r in enumerate(rows):
    for i, k in enumerate((0, 2, 5, 9, 14, 20, 28, 40)): o.paste(r[4][k].crop((120, 40, 320, 190)).resize((160, 120)), (i * 164, j * 124))
o.save('/tmp/kz.png')
