# レイノス2：自機に武器を 1 つずつ持たせて撃ち、撃った f からの自機の姿（銃口の光と手の武器の絵）を並べる（検証 495 章。試作 538 の照らし）。使い方：python3 l2muzpic.py 出力.png 番号 …（番号は weapon_names.json）
# 1 段が 1 つの武器。左から、撃つ前・撃った f・＋1・＋2・＋4・＋6・＋9・＋13。押し続けず、1 発ごとに離す
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as F
from PIL import Image
e = F.e; out, ks = sys.argv[1], [int(k) for k in sys.argv[2:]]; T = (-3, 0, 1, 2, 4, 6, 9, 13); W, H, Z = 112, 72, 2; c = Image.new('RGB', (W * Z * len(T), H * Z * len(ks)))
for r, k in enumerate(ks):
    F.load('l2_m1_play.st'); e.run(2); F.setslot(2, k); e.run(120); L = []; at = None; a0 = F.slot(2)[4]
    for f in range(140):
        e.step(['B'] if at is None and f > 6 else []); L.append(e.img().convert('RGB'))
        if at is None and F.slot(2)[4] != a0: at = f; n = f
        if at is not None and f >= at + 14: break
    print(k, F.N.get(str(k)), '撃った f', at, '倍率', e.peek16(0x06018A14))
    for i, t in enumerate(T):
        if at is None: break
        im = L[max(0, at + t)]; z = e.peek16(0x06018A14) / 256; X, Y = 165 + 14 * z, 168 - 26 * z; c.paste(im.crop([round(v) for v in (X - W * z / 2, Y - H * z / 2, X + W * z / 2, Y + H * z / 2)]).resize((W * Z, H * Z), 0), (i * W * Z, r * H * Z))   # z：画面の倍率（武器で変わる。296.1）。足もとは画面の (160, 160)
c.save(out)
