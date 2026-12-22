# レイノス2：地形の絵（map_m*.png＝地図の 2 枚目）と当たり（col.json＝3 枚目）の、重ねる位置を確かめる（検証 318 章）
#  原作は、面ごとに基点（かたまり＝512 px の数）$0602F9A0〜（1 枚目の横・縦、2 枚目、3 枚目）を引いてから地図を引く（$06030B1C〜$06030B34）。
#  基点を引いた重ね方と引かない重ね方で、「当たりのあるますに絵があり、無いますに絵が無い」割合を比べる
# 使い方：python3 romtools/scratch/verify/l2layer.py
import json, zlib, base64, numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None; D = 'assets/original/'; C = json.load(open(D + 'romdata/leynos2/col.json')); Z = json.load(open(D + 'romdata/leynos2/place_zones.json'))
ORG = {'1': ((2, 4), (0, 6)), '2': ((0, 0), (0, 0)), '3': ((0, 0), (0, 0)), '4': ((0, 0), (0, 0)), '5': ((2, 3), (2, 3)), '6': ((2, 3), (2, 3)), '2z': ((8, 0), (8, 2)), '5z': ((2, 3), (2, 3))}   # 実機の $0602F9A4〜$0602F9AA（2 枚目・3 枚目）
for m, (p, q) in ORG.items():
    c = Z[m[0]][0]['col'] if m[1:] else C[m]; A = np.frombuffer(zlib.decompress(base64.b64decode(c['z'])), np.uint8).reshape(c['h'], c['w'], 2)[:, :, 0] != 128
    al = np.array(Image.open(D + 'bg/leynos2/map_m%s%s.png' % (m[0], '_z1' if m[1:] else '')).convert('RGBA'))[:, :, 3] > 0; h, w = al.shape[0] // 16, al.shape[1] // 16; B = al.reshape(h, 16, w, 16).mean((1, 3)) > .5
    H, Wd = max(h, A.shape[0]) * 3, max(w, A.shape[1]); y, x = np.arange(H), np.arange(Wd); out = []
    for nm, (a, b), (k, l) in (('基点を引く', p, q), ('引かない', (0, 0), (0, 0))):
        P = B[(y - b * 32) % h][:, (x - a * 32) % w]; Q = A[(y - l * 32) % A.shape[0]][:, (x - k * 32) % A.shape[1]]; out.append('%s：当たりのますに絵 %.0f%%・絵のますに当たり %.0f%%' % (nm, 100 * (P & Q).sum() / Q.sum(), 100 * (P & Q).sum() / max(1, P.sum())))
    print('任務', m, 'ます', (Wd, H), ' ｜ '.join(out))
