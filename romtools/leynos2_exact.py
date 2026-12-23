"""レイノス2：試作が使う敵の絵を、原寸（絵の点 1 つ＝1 px）で切り出し直す（試作 499）。
前の切り出し（leynos2_sprites.py の draw）は、四角の角の差で倍率を見積もっていた。描く四角は両端の点を含むので、差は（幅×倍率 − 1）になり、絵が 3〜5 % 大きく、ところどころ 2 重の列が入った。
ここでは倍率を画面の倍率 $06018A14 から読み、四角の右と下を 1 px 広げて元の絵の点へ直す。前の絵と同じ姿のまとまりを状態ファイルから探し（重なりと色の近さで選ぶ）、近いものが無ければ前の絵のまま。
  python3 -W ignore romtools/leynos2_exact.py [--write] → 絵ごとに、前の大きさ → 新しい大きさ、近さ（0〜1）、使った状態"""
import sys, os, glob, re, gzip, json, struct, subprocess
from functools import partial
from multiprocessing import Pool
import numpy as np
from PIL import Image
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, R)
from leynos2_vdp1 import parse, tex
from leynos2_sprites import ramof, quads, clusters, persp
D = os.path.join(R, '../assets/original/'); O = D + 'sprites/leynos2/'; IX = json.load(open(O + 'index.json')); NEAR = 0.8
def exact(cl, v1, cram, z):
    x0 = min(q[2][0] for q in cl); y0 = min(q[2][1] for q in cl); x1 = max(q[2][2] for q in cl); y1 = max(q[2][3] for q in cl)
    S = Image.new('RGBA', (int(round((x1 - x0 + 1) / z)) + 1, int(round((y1 - y0 + 1) / z)) + 1), (0, 0, 0, 0))
    for c, q, bb in cl:
        t = tex(v1, cram, dict(c, flip=0))
        if t is None: continue
        im = Image.fromarray(t); w, h = im.size; s = [(0, 0), (w, 0), (w, h), (0, h)]
        if c['flip'] & 1: s = [s[1], s[0], s[3], s[2]]
        if c['flip'] & 2: s = [s[3], s[2], s[1], s[0]]
        mx = sum(p[0] for p in q) / 4; my = sum(p[1] for p in q) / 4; d = [((px + (px > mx) - x0) / z, (py + (py > my) - y0) / z) for px, py in q]   # 右と下の角を 1 px 外へ
        if abs((d[1][0] - d[0][0]) * (d[3][1] - d[0][1]) - (d[1][1] - d[0][1]) * (d[3][0] - d[0][0])) < 1: continue
        try: S.alpha_composite(im.transform(S.size, Image.PERSPECTIVE, tuple(persp(d, s)), Image.NEAREST))
        except Exception: continue
    bb = S.getbbox(); return S.crop(bb) if bb else None
def like(a, b):
    """大きさを合わせて重ねた時の近さ：両方にある所の広さ ÷ どちらかにある所の広さ × 色の近さ。全体の色が違う物（同じ形の色ちがい）は 0"""
    a = np.asarray(a.resize(b.size, Image.NEAREST), float); b = np.asarray(b, float); A, B = a[..., 3] > 0, b[..., 3] > 0; both = A & B
    return 0 if not both.any() or np.abs(a[A][:, :3].mean(0) - b[B][:, :3].mean(0)).max() > 10 else both.sum() / (A | B).sum() * (1 - np.abs(a[both][:, :3] - b[both][:, :3]).mean() / 128)
def used():
    """試作が使う絵の名前：art.json に入れる道具（tools/add_leynos2_art.py）が書き出す一覧から"""
    t = subprocess.run([sys.executable, 'tools/add_leynos2_art.py'], cwd=os.path.join(R, '..'), capture_output=True, text=True, check=True).stdout
    return [k for k in sorted(set(re.findall(r'← (m\d_\S+) \[', t))) if IX[k].get('scale', 1) != 1]
def one(want, fn):
    b = open(fn, 'rb').read(); b = gzip.decompress(b) if fn.endswith('.gz') else b; out = []
    try: v1, _, cram = parse(b); ram = ramof(b)
    except Exception: return out
    z = struct.unpack('>H', ram[0x118A14:0x118A16])[0] / 256
    if not 0.9 < z < 1.6: return out
    G = {}
    for q in quads(v1):
        if q[0]['w'] * q[0]['h'] >= 64: G.setdefault(q[0]['colr'] >> 7, []).append(q)
    C = [exact(c, v1, cram, z) for g in G.values() for c in clusters(g, 6) if max(q[2][2] for q in c) - min(q[2][0] for q in c) < 420 * z]
    for k in want:
        old = Image.open(O + k + '.png').convert('RGBA'); f = IX[k]['scale']; f /= 1.25 if f > 1.1 else 1; w, h = old.width * f, old.height * f; best = None
        for c in C:
            if c is None or abs(c.width - w) > 2 + 0.02 * w or abs(c.height - h) > 2 + 0.02 * h: continue
            for x in (c, c.transpose(Image.FLIP_LEFT_RIGHT)):
                r = like(old, x)
                if best is None or r > best[0]: best = (r, x)
        if best and best[0] > 0.6: out.append((k, round(best[0], 3), z, os.path.basename(fn), best[1].size, best[1].tobytes()))
    return out
if __name__ == '__main__':
    F = sorted(glob.glob(D + 'romdata/states/leynos2/**/*.st*', recursive=True)); B = {}; W = used()
    with Pool(3) as p:
        for r in p.imap_unordered(partial(one, W), F, 4):
            for k, s, z, fn, size, px in r:
                if k not in B or (s + (z == 1) * 0.03, fn) > (B[k][0] + (B[k][1] == 1) * 0.03, B[k][2]): B[k] = (s, z, fn, size, px)
    for k in W:
        q = B.get(k); ok = q and q[0] >= NEAR; print('%-22s %s → %s 近さ %s %s %s' % (k, IX[k]['size'], list(q[3]) if q else '-', q[0] if q else '-', q[2] if q else '', '' if ok else '（前のまま）'))
        if ok and '--write' in sys.argv: Image.frombytes('RGBA', q[3], q[4]).save(O + k + '.png'); IX[k].update(size=list(q[3]), scale=1, state=IX[k].get('state', '') + ' → 原寸 ' + q[2])
    if '--write' in sys.argv: json.dump(IX, open(O + 'index.json', 'w'), indent=1, ensure_ascii=False)
