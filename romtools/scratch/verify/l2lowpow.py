# レイノス2：力（gbr＋160）が減っていく時に、計器の 2 行目に出る文（gbr＋173）と、その時の棒の長さ（gbr＋174）を見る（試作 518）
# 使い方：python3 romtools/scratch/verify/l2lowpow.py [絵の出力先.png]（絵はリポジトリに入れない）
import os, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D, os.path.join(D, '..', '..')]
import leynos2_weapon_fire as W, l2energy as E
from PIL import Image
e = W.e; ims = []; W.load('l2_m1_play.st'); e.run(2)
for p in (650, 500, 480, 400, 330, 320, 200, 165, 160, 130, 120, 100, 72, 60, 50, 40, 25, 10):
    b = bytearray(e.save()); b[E.off(160)] = p >> 8; b[E.off(161)] = p & 255; e.load(bytes(b)); q = None; o = []
    for f in range(95):
        e.step([]); s = e.save(); k = E.gb(s, 173)
        if k != q: o.append('f%d 文%d 棒%d' % (f, k, E.gb(s, 174) << 8 | E.gb(s, 175))); q = k
        if f == 14 and k: ims.append(e.img().crop((0, 0, 320, 60)).copy())
    print('力', p, '（%.1f%%）' % (p / 6.5), '、'.join(o), flush=True)
if len(sys.argv) > 1 and ims:
    im = Image.new('RGB', (320, 62 * len(ims)))
    for i, x in enumerate(ims): im.paste(x, (0, 62 * i))
    im.save(sys.argv[1])
