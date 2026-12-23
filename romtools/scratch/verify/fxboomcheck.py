# 試作の爆発の絵 fxBoom の各コマが、原作の 32×32 px の炎（shots/vcloud.png、語 34C0・34C4・34C8・34CC）のどの 16×16 px と同じかを見る（検証 391 章）
import json, base64, io
from PIL import Image
R = 'assets/original/'; im = Image.open(io.BytesIO(base64.b64decode(json.load(open(R + 'art.json'))['fxBoom'].split(',')[1]))).convert('RGBA'); v = Image.open(R + 'sprites/shots/vcloud.png').convert('RGBA'); px = lambda p: [p.getpixel((x, y)) if p.getpixel((x, y))[3] else 0 for y in range(16) for x in range(16)]
for a in range(im.width // 16):
    P = px(im.crop((16 * a, 0, 16 * a + 16, 16))); q = max((sum(x == y for x, y in zip(P, px(v.crop((32 * i + ox, oy, 32 * i + ox + 16, oy + 16))))), k, (ox, oy)) for k, i in enumerate((0, 2, 10, 26)) for ox in (0, 16) for oy in (0, 16))
    print('fxBoom のコマ', a, 'いちばん近い所：炎', q[1], 'の', q[2], '同じ px', q[0], '/256')
