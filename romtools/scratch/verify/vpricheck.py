# ヴァルケン：物より手前に出る地形の型紙 pri_*（試作 449）を、実機の画面の印つきのます（VRAM の BG1）と、カメラの同じ所で点ごとに比べる（検証 415 章）
# 使い方：python3 -W ignore romtools/scratch/verify/vpricheck.py 状態=型紙[,状態=型紙…]      横はカメラの通し $19CC、縦は $19CE。端 16 px は書きかえの途中なので見ない
import sys, json, base64, io, struct; sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from emu import Emu
from bg import bgmap
art = json.load(open('assets/original/art.json')); e = Emu('v')
for a in sys.argv[1].split(','):
    st, nm = a.split('='); M = np.array(Image.open(io.BytesIO(base64.b64decode(art['pri_' + nm].split(',')[1]))).convert('RGBA')); M = M[..., 3] > 0
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); e.run(8); s = e.save(); m = bytes(e.ram()[0x7E0000]); S = lambda q: struct.unpack_from('<h', m, q)[0]
    img, pri, r = bgmap(s, 0)[:3]; yy = (np.arange(224) + r['v'] + 1) % img.shape[0]; xx = (np.arange(256) + r['h']) % img.shape[1]; H = (pri[yy][:, xx] == 2)
    if H.ndim > 2: H = H.any(2)
    cx, cy = (S(0x1C0), S(0x1C2)) if nm == 's2bg' else (S(0x19CC) - (512 if nm == 'vs07' and S(0x19CC) > 3000 else 0), S(0x19CE)); best = None   # ステージ2 の絵は輪の中の px（$01C0）。場面 7 の通しは、途中の輪を 1 回まわると 512 多い
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            Y, X = np.arange(224) + cy + dy, np.arange(256) + cx + dx; ok = (Y >= 0) & (Y < M.shape[0]); okx = (X >= 0) & (X < M.shape[1]); Q = np.zeros((224, 256), bool); Q[np.ix_(ok, okx)] = M[np.ix_(Y[ok], X[okx])]
            c = (slice(16, 208), slice(16, 240)); n = float((Q[c] == H[c]).mean()); u = (Q[c] | H[c]).sum(); t = (n, float((Q[c] & H[c]).sum() / max(1, u)), dx, dy, int(Q[c].sum()), int(H[c].sum()))
            if best is None or t > best: best = t
    print(st, nm, '型紙', M.shape[::-1], 'カメラ', cx, cy, '同じ点 %.3f 重なり %.3f' % best[:2], 'ずれ', best[2:4], '型紙の点', best[4], '実機の点', best[5], flush=True)
