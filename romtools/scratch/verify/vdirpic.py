# ヴァルケン：向きを 16 枚の絵で表す物（場面 14 の部品・ステージ3 の発射機・場面 8 の砲身）を、実機の画面から切り出して並べる（検証 509）
#  使い方：python3 vdirpic.py 状態 番地,番地（下 16 ビット、16 進）出力.png [動かす f] [幅 px]。番地と向き（16 段）の組ごとに、出てから 10 f より後の、1 f に動いた px も出す。左右を交互に押して歩く。切り出した絵は docs に置かない
import sys, os
sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from emu import Emu
from PIL import Image, ImageDraw
st, hs, out = sys.argv[1], [int(x, 16) for x in sys.argv[2].split(',')], sys.argv[3]; N, W = (list(map(int, sys.argv[4:])) + [900, 64][len(sys.argv) - 4:])[:2]
e = Emu('v'); e.load(open(f'assets/original/romdata/states/{st}.bin', 'rb').read()); Z = 2; got, last = {}, {}
for f in range(N):
    e.data.memory.assign(0x7E14D4, '<u2', 400); e.step([['LEFT'], [], ['RIGHT'], []][f // 100 % 4])
    r = bytes(e.ram()[0x7E0000]); w = lambda a: r[a] | r[a + 1] << 8; g = lambda v: v - 65536 if v > 32767 else v; im = None
    for a in [*range(0x1286, 0x1578, 0x3A), *range(0x1578, 0x2058, 0x3A)]:
        h, x, y = w(a), g(w(a + 0x22)), g(w(a + 0x26)); p = last.get(a); last[a] = (h, x, y, p[3] + 1 if p and p[0] == h else 0)
        if h not in hs or not p or p[0] != h or last[a][3] < 10 or not (0 <= x < 256 and 0 <= y < 224): continue
        k = (h, (w(a + 0x2A) + 8 >> 4) % 16)
        if k in got: continue
        im = im or Image.fromarray(e.em.get_screen()); got[k] = (im.crop((x - W // 2, y - W // 2, x + W // 2, y + W // 2)).resize((W * Z, W * Z), 0), f, x, y, x - p[1], y - p[2])
c = Image.new('RGB', (8 * W * Z, (len(got) // 8 + 1) * (W * Z + 14))); d = ImageDraw.Draw(c)
for i, (k, v) in enumerate(sorted(got.items())): c.paste(v[0], (i % 8 * W * Z, i // 8 * (W * Z + 14) + 14)); d.text((i % 8 * W * Z, i // 8 * (W * Z + 14)), '%04X %d %d,%d' % (*k, v[4], v[5]), fill='white'); print('%04X 向き %2d/16 f%d 位置 %d,%d 動き %d,%d' % (*k, *v[1:]))
c.save(out)
