# 絵の内側の穴（まわりを体に囲まれた透明の点）を数える：色で背景を抜いた絵が、黒い所を失っていないかの当たりを付ける（検証 482 章）。使い方：python3 romtools/scratch/verify/arthole.py [最少の割合]
# 透明の所を外の縁からたどり、届かない物を穴とする。横・縦の両側 2 px 以内に体がある点（縞の抜け）も数える。穴の割合の大きい順に、名前・大きさ・体の点・穴・縞
import json, base64, io, sys, numpy as np; from PIL import Image, ImageDraw
A = json.load(open('assets/original/art.json')); lim = float(sys.argv[1]) if len(sys.argv) > 1 else 0.03; R = []
for k, v in A.items():
    if not isinstance(v, str) or not v.startswith('data:image'): continue
    a = np.array(Image.open(io.BytesIO(base64.b64decode(v.split(',')[1]))).convert('RGBA')); op = a[:, :, 3] > 0; n = int(op.sum())
    if n < 60 or op.all() or op.size > 400000: continue  # 地図の絵は除く
    q = Image.fromarray(np.pad(op, 1).astype('uint8')).copy(); ImageDraw.floodfill(q, (0, 0), 2); hole = int((np.array(q) == 0).sum()); near = lambda s, ax: np.roll(op, s, ax)
    st = int((~op & (near(1, 0) | near(2, 0)) & (near(-1, 0) | near(-2, 0)) & (near(1, 1) | near(2, 1) | near(-1, 1) | near(-2, 1))).sum()); R.append(((hole + st) / n, k, a.shape[1], a.shape[0], n, hole, st))
for r in sorted(R, reverse=True):
    if r[0] >= lim: print('%.3f %s %dx%d 体 %d 穴 %d 縞 %d' % r)
