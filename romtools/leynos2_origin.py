"""レイノス2：敵・味方の絵の中で、物の位置がどこにあるかを、状態ファイルから測る（試作 497）。
画面の位置 ＝ (160, 112) ＋ 倍率 z／256 ×（物の位置 − 画面の中心 $0602F954・$0602F958）。倍率は $06018A14（検証 28・296 章）。物の位置 ＝ 自機の位置（$06018960＋0x9C・0xA0）＋ 相対（＋20・＋22）− 1024。
スプライトの命令のまとまりのうち、大きさが art.json の絵と同じ（±SLOP px）で、物の近くにある物だけを使う。
  python3 -W ignore romtools/leynos2_origin.py → 種類ごとに、絵のまん中 − 物の位置［横（左を向いた絵で、右が＋）, 縦（下が＋）］の中央値と、見た数"""
import sys, os, glob, re, gzip, json, base64, io, struct
from collections import defaultdict
from multiprocessing import Pool
import numpy as np
from PIL import Image
R = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [R, os.path.join(R, '..', 'tools')]
from leynos2_vdp1 import parse
from leynos2_sprites import ramof, objects, quads, clusters
from l2kinds import NAME
SLOP, NEAR = 3, 90
def one(fn):
    b = open(fn, 'rb').read(); b = gzip.decompress(b) if fn.endswith('.gz') else b; out = []
    try: v1, _, cram = parse(b); ram = ramof(b)
    except Exception: return out
    H = 0x100000; L = lambda a: struct.unpack('>i', ram[H + a:H + a + 4])[0]; W = lambda a: struct.unpack('>H', ram[H + a:H + a + 2])[0]
    m = re.search(r'm(\d)', os.path.basename(fn)); st = int(m.group(1)) if m else 0; z = W(0x18A14) / 256
    if not 0.3 < z < 3: return out
    px, py = L(0x18960 + 0x9C) / 16 + 1024, L(0x18960 + 0xA0) / 16 + 1024; cx, cy = L(0x2F954) / 16, L(0x2F958) / 16
    qs = [q for q in quads(v1) if q[0]['w'] * q[0]['h'] >= 64]; g = defaultdict(list)
    for q in qs: g[q[0]['colr'] >> 7].append(q)
    cl = [(min(q[2][0] for q in c), min(q[2][1] for q in c), max(q[2][2] for q in c), max(q[2][3] for q in c), p, c[0][0]['flip'] & 1, len(c)) for p, v in g.items() for c in clusters(v, 6)]
    for n, h, rx, ry in objects(ram, st):
        sx, sy = 160 + z * (px + rx - cx), 112 + z * (py + ry - cy)
        for c in cl:
            dx, dy = ((c[0] + c[2]) / 2 - sx) / z, ((c[1] + c[3]) / 2 - sy) / z
            if abs(dx) < NEAR and abs(dy) < NEAR: out.append((os.path.basename(fn), st, n, h, round(dx, 1), round(dy, 1), round((c[2] - c[0]) / z), round((c[3] - c[1]) / z), c[4], c[5], c[6], round(z, 3), ram[H + 0x18824 + 120 * n + 0x0F]))
    return out
def main():
    """大きさの合う絵だけを集め、種類ごとに中央値を出す（横は、左を向いた形と右を向いた形で符号が逆なので、大きさで見る。どちらの向きかは絵を見て決めた）"""
    F = sorted(glob.glob(os.path.join(R, '../assets/original/romdata/states/leynos2/**/*.st*'), recursive=True))
    with Pool(3) as p: A = {tuple(r[1:8]) + (r[0],) for q in p.map(one, F) for r in q}
    G = defaultdict(list)
    size = lambda u: Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA').getbbox()
    art = {k[6:]: size(v) for k, v in json.load(open(os.path.join(R, '../assets/original/art.json'))).items() if re.match(r'vx_l2_\d_', k)}
    for st, n, h, dx, dy, w, hh, fn in A:
        c = [(h - int(a, 16), k) for (m, a), k in NAME.items() if m == st and 0 <= h - int(a, 16) < 0x900]
        if h == 1 or not c: continue
        k = min(c)[1]; b = art.get('%d_%s' % (st, k))
        if b and abs(w - b[2] + b[0]) <= SLOP + 0.03 * w and abs(hh - b[3] + b[1]) <= SLOP + 0.03 * hh and abs(dx) < 25 and abs(dy) < 40: G[k].append((dx, dy))
    for k, v in sorted(G.items()): print('%-5s 見た数 %3d  横 ±%.1f  縦 %+.1f' % (k, len(v), np.median([abs(q[0]) for q in v]), np.median([q[1] for q in v])))
if __name__ == '__main__': main()
