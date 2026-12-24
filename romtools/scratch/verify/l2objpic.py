# レイノス2：画面に居る物 1 つずつについて、枠を消した時に変わる画面の範囲＝見た目の大きさを測り、手元の確かめ用に切り抜きを /tmp に並べる（検証 559。ヴァルケンとレイノスは objsize.py）
# 使い方：python3 l2objpic.py 印 状態…   環境変数 FS（f の並び）。切り抜きは /tmp/l2pic_<印>.png（原作の絵なのでリポジトリに置かない）
import sys, os; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np
from PIL import Image, ImageDraw
import leynos2_weapon_fire as W
e = W.e; OT = W.OT; tag = sys.argv[1]; FS = [int(x) for x in os.environ.get('FS', '5,120,300,600').split(',')]; got = {}
ZA = int(os.environ.get('ZOOM', '0'), 16)
for st in sys.argv[2:]:
    e.load(open(W.SAVE + st + '.st', 'rb').read()); t = 0
    for f in FS:
        for _ in range(f - t): e.poke8(0x060189A8, 1); e.step([])
        t = f; S0 = e.save(); L = {n: p for n, p in W.objs().items() if p[0] >= 0x06030000}
        e.run(3); A = np.asarray(e.img()).astype(int)
        e.load(S0); e.run(3); A2 = np.asarray(e.img()).astype(int); base = (np.abs(A - A2).sum(2) > 24)
        for n, (h, life, x, y) in L.items():
            k = '%X' % h
            if len([1 for q in got if q[0] == k]) >= 3: continue
            e.load(S0); a = OT + 120 * n
            for i in range(4, 8): e.poke8(a + i, 0)
            e.run(3); B = np.asarray(e.img()).astype(int); d = (np.abs(A - B).sum(2) > 24) & ~base; yy, xx = np.nonzero(d)
            if len(xx) < 40: continue
            q = [int(np.percentile(xx, 1)), int(np.percentile(yy, 1)), int(np.percentile(xx, 99)), int(np.percentile(yy, 99))]; w, hh = q[2] - q[0] + 1, q[3] - q[1] + 1
            if w > 300: continue
            z = (e.peek16(ZA) if ZA else 0); print(st, f, k, '枠', n, '%d×%d' % (w, hh), '点', len(xx), '画面', q, '倍率', z, flush=True)
            got[(k, st, f, n)] = Image.fromarray(A.astype('uint8')).crop((q[0] - 8, q[1] - 8, q[2] + 9, q[3] + 9))
        e.load(S0)
best = {}
for (k, *r), im in got.items():
    if k not in best or im.size[0] * im.size[1] > best[k].size[0] * best[k].size[1]: best[k] = im
C = Image.new('RGB', (1500, 170 * ((len(best) + 9) // 10) + 10)); D = ImageDraw.Draw(C)
for i, (k, im) in enumerate(sorted(best.items())):
    im = im.copy(); im.thumbnail((145, 145)); C.paste(im, (i % 10 * 150, i // 10 * 170 + 14)); D.text((i % 10 * 150, i // 10 * 170), k, fill=(255, 255, 0))
C.save('/tmp/l2pic_%s.png' % tag)
