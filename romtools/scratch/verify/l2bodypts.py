# レイノス2 の自機の体に付く点を、原作の置き場（足もとから）と試作の体（胴の中心から。絵の大きさ sc）で並べる（検証 496 章）。使い方：python3 l2bodypts.py
# 原作の体の置き場は VDP1 の命令（上半身の左上）と画面の倍率から。試作の胴の中心の高さ 31 px・sc 0.165/0.14・絵の中の重心 (20, 20.4) は src の値
import sys, os, json, base64, io; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, R)
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
from leynos2_pack import SAVE
from PIL import Image
e = Sat(); e.run(2); C = set()
for n in range(8):
    e.load(open(SAVE + 'l2_body%d_b.st' % n, 'rb').read()); e.run(360); v1, _, cr = parse(e.save()); z = e.peek16(0x06018A14) / 256
    c = next(c for c in cmds(v1) if c['cmd'] <= 2 and c['src'] == 0x8020); C.add(((c['xy'][0][0] - 160) / z, (160 - c['xy'][0][1]) / z))
print('上半身の左上（足もとから前・上 px）', C)
x0, y0 = sorted(C)[0]; com = (x0 + 20, y0 - 20.4); SC = .165 / .14; H = 31; print('重心（絵の (20, 20.4)）：足もとから前 %.1f・上 %.1f px' % com)
to = lambda p: ((p[0] - com[0]) * SC, H + (p[1] - com[1]) * SC); show = lambda nm, p, now: print('%s：原作 (%g, %g) → 同じ体の所は試作で (%.1f, %.1f)、今 (%g, %g)' % ((nm,) + p + to(p) + now))
show('誘導弾の出る所', (-3, 34), (-3, 34)); show('S-COBRA しまった所', (0, 29), (0, 29)); show('S-COBRA 上がった所', (0, 53), (0, 53))
show('盾の板 上の前', (26, 32), (26, H + 1)); show('盾の板 下の後ろ', (10, 16), (10, H - 15))
A = json.load(open(os.path.join(R, '..', 'assets/original/art.json'))); bb = lambda k: Image.open(io.BytesIO(base64.b64decode(A[k].split(',')[-1]))).convert('RGBA').getbbox()
b = bb('l2plate'); print('描く盾の絵：試作で前 %.1f〜%.1f・上 %.1f〜%.1f px' % ((b[0] + 9) * SC, (b[2] + 9) * SC, H + (18.4 - b[3]) * SC, H + (18.4 - b[1]) * SC))
b = bb('l2b1torso'); print('頭の先：原作 %.1f・試作 %.1f px' % (com[1] + 20.4 - b[1], H + (20.4 - b[1]) * SC))
