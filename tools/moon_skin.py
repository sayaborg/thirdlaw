#!/usr/bin/env python3
"""「月の査察」の地図の色違い skin_moon_lyfg_2 を assets/original/art.json に入れる：レイノス 2 面の地図の茶色の岩を、同じ明るさの灰色にする（月の土の色）。建物はそのまま。要る物：Pillow"""
import base64, io, json, os
from PIL import Image
p = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'original', 'art.json')
text = open(p, encoding='utf-8').read(); art = json.loads(text); im = Image.open(io.BytesIO(base64.b64decode(art['lyfg_2'].split(',', 1)[1]))).convert('RGBA')
def moon(c):
    r, g, b, a = c; y = round(0.3 * r + 0.59 * g + 0.11 * b)
    return (y, y, min(255, y + 4), a) if r > g >= b and g > 0.4 * r else c   # 茶色（赤＞緑≧青）だけ。赤い縞は緑が少ないので残る
seen = {}; px = im.load()
for y in range(im.height):
    for x in range(im.width):
        c = px[x, y]
        if c not in seen: seen[c] = moon(c)
        px[x, y] = seen[c]
out = io.BytesIO(); im.save(out, 'PNG', optimize=True)
art['skin_moon_lyfg_2'] = 'data:image/png;base64,' + base64.b64encode(out.getvalue()).decode()
open(p, 'w', encoding='utf-8').write(json.dumps(art)); print(len(out.getvalue()), 'bytes')
