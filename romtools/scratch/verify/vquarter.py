# ヴァルケン：試作の絵が、原作の 32×32 px の OBJ の左上 16×16 px だけになっていないかを、実機の VRAM から描いた絵と比べる（検証 392 章）。使い方：python3 -W ignore …
#  表：絵の名前, 状態, 物の ＋06 の語の並び（$82:809F・$80A2 で描く 32×32 px の 1 枚。語は voam32.py と実機の物の枠から。s2gun の 2000 は自機の駒）
import sys, json, base64, io, re; sys.path[:0] = ['romtools']
from PIL import Image
import valken_shots as V
R = 'assets/original/'; art = json.load(open(R + 'art.json')); M = json.loads(re.search(r'\{.*\}', open(R + 'artmeta.js').read(), re.S).group())
T = [('fxBoom', 'st_s2_k28', (0x34C0, 0x34C4, 0x34C8, 0x34CC)), ('s2gun', 'st_s2_gate', (0x2000,)), ('s3drop', 'st_s3_k44', (0x2B6C,)), ('s3laun', 'st_s3_room', (0x2920, 0x2924, 0x2928, 0x292C))]
px = lambda im, x0, y0, w, h: [im.getpixel((x0 + x, y0 + y))[:3] if im.getpixel((x0 + x, y0 + y))[3] else 0 for y in range(h) for x in range(w)]
for n, st, ws in T:
    m = M[n]; w, h, k = m[0], m[1], m[4]; im = Image.open(io.BytesIO(base64.b64decode(art[n].split(',')[1]))).convert('RGBA'); print(n, '1 コマ', (w, h), 'コマ', k)
    P = V.parse2(open(R + 'romdata/states/%s.bin' % st, 'rb').read())
    for i in range(k):
        a = im.crop((w * i, 0, w * i + w, h)); bb = a.getchannel('A').getbbox(); a = a.crop(bb); best = (0,)
        for q in ws:
            for f in (0, 0x4000, 0x8000, 0xC000):
                b = V.one(P, q ^ f, 4); A = px(a, 0, 0, *a.size)
                for oy in range(0, 33 - a.height):
                    for ox in range(0, 33 - a.width):
                        if ox % 16 + a.width > 16 or oy % 16 + a.height > 16: continue
                        s = sum(x == y for x, y in zip(A, px(b, ox, oy, *a.size)))
                        if s > best[0]: best = (s, '%04X' % (q ^ f), (ox, oy), '32×32 の絵の中身 %s' % (b.getbbox(),))
        print('   コマ', i, '中身', a.size, '同じ px', best[0], '/', a.width * a.height, *best[1:])
