"""レイノス2：敵・味方の絵を、物体ごとに取り出す（原作の絵。assets/original/sprites/leynos2/ に置く）。
やり方：状態ファイルごとに、(1) スプライトの命令（VDP1）を近いものどうしでまとめる、(2) 主記憶の物体の表（$06018824＋120×n。＋04 処理、＋20/＋22 自機からの相対位置）と
 「画面の位置＝中心＋倍率×相対位置」で合わせる（倍率と中心は、まとまりと物体がいちばん多く重なる値を探す）、(3) まとまりを物体の処理の番地ごとに集め、倍率を 1 に戻して描く。
  python3 romtools/leynos2_sprites.py <状態ファイルの置き場>
出力：m<任務>_<処理の番地>.png（その物体のいちばん良い 1 コマ）、index.json（大きさ、中心、見た回数、見た状態）。"""
import sys, os, glob, re, struct, json, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from leynos2_vdp1 import parse, cmds, tex
def ramof(b):
    def sec(name): i = b.find(bytes([len(name)]) + name); L = struct.unpack('<I', b[i + 1 + len(name):i + 5 + len(name)])[0]; return np.frombuffer(b[i + 5 + len(name):i + 5 + len(name) + L], '<u2').byteswap().tobytes()
    return sec(b'WorkRAML') + sec(b'WorkRAMH')
def objects(ram):
    H = 0x100000; out = []
    for n in list(range(9, 19)) + list(range(81, 113)):
        a = H + 0x18824 + 120 * n; h = struct.unpack('>I', ram[a + 4:a + 8])[0]; rx, ry = struct.unpack('>hh', ram[a + 0x20:a + 0x24])
        if h and 0x060A0000 <= h < 0x060C0000 and abs(rx - 0x4000) < 16 * 600 and abs(ry - 0x4000) < 16 * 500: out.append((n, h, (rx - 0x4000) / 16, (ry - 0x4000) / 16))
    return out
def quads(v1):
    lx = ly = 0; out = []
    for c in cmds(v1):
        if c['cmd'] == 0xA: lx, ly = c['xy'][0]; continue
        if c['cmd'] > 2 or not c['w'] or not c['h']: continue
        if c['cmd'] == 0: x, y = c['xy'][0]; q = [(x, y), (x + c['w'], y), (x + c['w'], y + c['h']), (x, y + c['h'])]
        elif c['cmd'] == 1:
            if c['zp']: continue
            (x, y), (x2, y2) = c['xy'][0], c['xy'][1]; q = [(x, y), (x2, y), (x2, y2), (x, y2)]
        else: q = list(c['xy'])
        q = [(px + lx, py + ly) for px, py in q]; xs = [p[0] for p in q]; ys = [p[1] for p in q]
        if max(xs) - min(xs) > 400 or max(ys) - min(ys) > 300 or max(xs) - min(xs) < 2: continue
        out.append((c, q, (min(xs), min(ys), max(xs), max(ys))))
    return out
def clusters(qs, gap=5):
    n = len(qs); par = list(range(n))
    def f(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for i in range(n):
        a = qs[i][2]
        for j in range(i):
            b = qs[j][2]
            if a[0] - gap <= b[2] and b[0] - gap <= a[2] and a[1] - gap <= b[3] and b[1] - gap <= a[3]: par[f(i)] = f(j)
    g = {}
    for i in range(n): g.setdefault(f(i), []).append(i)
    return [[qs[i] for i in idx] for idx in g.values()]
def persp(dst, src):
    A = []; B = []
    for (x, y), (u, v) in zip(dst, src): A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); B += [u, v]
    return np.linalg.lstsq(np.array(A, float), np.array(B, float), rcond=None)[0]
def draw(cl, v1, cram, s):
    """まとまりを、倍率 1／s に戻して 1 枚に描く。返す：絵、まとまりの中心からの左上のずれ"""
    x0 = min(q[2][0] for q in cl); y0 = min(q[2][1] for q in cl); x1 = max(q[2][2] for q in cl); y1 = max(q[2][3] for q in cl)
    W = int((x1 - x0) / s) + 3; H = int((y1 - y0) / s) + 3; S = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for c, q, bb in cl:
        t = tex(v1, cram, dict(c, flip=0))
        if t is None: continue
        im = Image.fromarray(t); w, h = im.size; srcq = [(0, 0), (w, 0), (w, h), (0, h)]
        if c['flip'] & 1: srcq = [srcq[1], srcq[0], srcq[3], srcq[2]]
        if c['flip'] & 2: srcq = [srcq[3], srcq[2], srcq[1], srcq[0]]
        dq = [((px - x0) / s + 1, (py - y0) / s + 1) for px, py in q]
        if abs((dq[1][0] - dq[0][0]) * (dq[3][1] - dq[0][1]) - (dq[1][1] - dq[0][1]) * (dq[3][0] - dq[0][0])) < 1: continue
        try: co = persp(dq, srcq); L = im.transform((W, H), Image.PERSPECTIVE, tuple(co), Image.NEAREST)
        except Exception: continue
        S.alpha_composite(L)
    return S
def zoom(qs):
    """倍率：命令の四角形の面積と、元の絵の面積の比から（全部の命令の中央の値）"""
    r = []
    for c, q, bb in qs:
        a = abs(sum(q[k][0] * q[(k + 1) % 4][1] - q[(k + 1) % 4][0] * q[k][1] for k in range(4))) / 2
        if c['w'] * c['h'] >= 64 and a > 16: r.append((a / (c['w'] * c['h'])) ** 0.5)
    return float(np.median(r)) if r else 1.0
def center(qs, objs, s):
    """中心：命令 1 つずつが「どの物体の近くか」で票を入れる"""
    votes = {}
    for c, q, bb in qs:
        qx, qy = (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2
        for n, h, rx, ry in objs: k = (round((qx - s * rx) / 8), round((qy - s * ry) / 8)); votes[k] = votes.get(k, 0) + 1
    if not votes: return 176, 112, 0
    k = max(votes, key=lambda k: sum(votes.get((k[0] + dx, k[1] + dy), 0) for dx in (-1, 0, 1) for dy in (-1, 0, 1))); return k[0] * 8, k[1] * 8, votes[k]
def collect(folder):
    """状態ファイルごとに：(任務, 処理) → [(命令の組, v1, cram, 倍率, ファイル, まとまりの中の物体の数)]"""
    res = []
    for fn in sorted(glob.glob(folder + '/l2_*_m[1-7]*.st')):
        m = int(re.search(r'_m(\d)', fn).group(1)); b = open(fn, 'rb').read()
        try: v1, v2, cram = parse(b); objs = objects(ramof(b))
        except Exception: continue
        if not objs: continue
        qs = quads(v1); s = zoom(qs); cx, cy, nv = center(qs, objs, s)
        if nv < 2: continue
        pos = [(n, h, cx + s * rx, cy + s * ry) for n, h, rx, ry in objs]
        for cl in clusters(qs, 3):
            x0 = min(q[2][0] for q in cl) - 12; y0 = min(q[2][1] for q in cl) - 12; x1 = max(q[2][2] for q in cl) + 12; y1 = max(q[2][3] for q in cl) + 12
            ins = [o for o in pos if x0 <= o[2] <= x1 and y0 <= o[3] <= y1]
            if not ins:
                d, o = min((abs((x0 + x1) / 2 - o[2]) + abs((y0 + y1) / 2 - o[3]), o) for o in pos)
                if d > 30 * s: continue
                ins = [o]
            own = {}
            for item in cl:
                bb = item[2]; qx, qy = (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2; d, o = min((abs(qx - o[2]) + abs(qy - o[3]), o) for o in ins); own.setdefault((o[0], o[1]), []).append(item)
            for (n, h), items in own.items(): res.append((m, h, items, v1, cram, s, os.path.basename(fn), len(own)))
    return res
if __name__ == '__main__':
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'sprites', 'leynos2'); os.makedirs(out, exist_ok=True)
    for f in glob.glob(out + '/m*.png'): os.remove(f)
    res = collect(sys.argv[1]); use = {}
    for m, h, cl, v1, cram, s, fn, k in res:
        for c, q, bb in cl: use.setdefault((m, c['src']), set()).add(h)
    common = {k for k, v in use.items() if len(v) >= 3}      # いろいろな物体に付く絵（ねらいの印、弾、爆発）は外す
    best = {}; seen = {}
    for m, h, cl, v1, cram, s, fn, k in res:
        cl = [it for it in cl if (m, it[0]['src']) not in common]
        if not cl: continue
        key = (m, h); seen[key] = seen.get(key, 0) + 1; score = len(cl) * 10 - abs(s - 1) * 100 - (k - 1) * 40
        if key not in best or score > best[key][0]: best[key] = (score, cl, v1, cram, s, fn)
    index = {}
    for (m, h), (score, cl, v1, cram, s, fn) in sorted(best.items()):
        im = draw(cl, v1, cram, s); bb = im.getbbox()
        if not bb: continue
        im = im.crop(bb); name = 'm%d_%08X' % (m, h); im.save(os.path.join(out, name + '.png')); index[name] = dict(size=im.size, parts=len(cl), scale=round(s, 3), seen=seen[(m, h)], state=fn); print(name, im.size, '部品', len(cl), '倍率', round(s, 2), '見た回数', seen[(m, h)])
    json.dump(index, open(os.path.join(out, 'index.json'), 'w'), indent=1)
