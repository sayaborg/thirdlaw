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
def objects(ram, m=0, rnd=None):
    """物体の表から：(番号, 処理の番地, 自機からの相対位置)。自機（3 番）は番地 1 として入れる（自機の絵に、近くの敵の票が入らないように）。
    任務 3 の試合の相手は、どの回も同じ処理（$060A0234）なので、試合の印（$002FFC35）を付けて 0x03000000＋印 として区別する。"""
    H = 0x100000; out = [(3, 1, 0.0, 0.0)]
    for n in list(range(9, 19)) + list(range(81, 113)):
        a = H + 0x18824 + 120 * n; h = struct.unpack('>I', ram[a + 4:a + 8])[0]; rx, ry = struct.unpack('>hh', ram[a + 0x20:a + 0x24])
        if h and 0x060A0000 <= h < 0x060C0000 and abs(rx - 0x4000) < 16 * 600 and abs(ry - 0x4000) < 16 * 500:
            if m == 3 and h == 0x060A0234: h = 0x03000000 | (ram[0xFFC35] if rnd is None else rnd)
            out.append((n, h, (rx - 0x4000) / 16, (ry - 0x4000) / 16))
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
class Acc:
    """コマをためる。命令を「色の組（128 色のかたまり）」で分けてから、近いものどうしでまとめる。
    同じ種類の物体は同じ色の組を使い、爆発・弾・印は別の色の組なので、混じらない。まとまり 1 つ＝その種類の物体 1 つ。
    どの処理の物体かは、位置がいちばん近い物体で票を入れ、色の組ごとに多数決で決める。
    絵は、（任務、色の組、部品の数）ごとに 1 コマだけ持つ（倍率がふつう＝1.2 にいちばん近いもの）。"""
    def __init__(s): s.cnt = {}; s.votes = {}; s.keep = {}
    def add(s, m, b, tag, rnd=None):
        from collections import Counter
        try: v1, v2, cram = parse(b); objs = objects(ramof(b), m, rnd)
        except Exception: return
        qs = quads(v1); z = zoom(qs); pos = []
        if len(objs) > 1:
            cx, cy, nv = center(qs, objs, z)
            if nv >= 2: pos = [(n, h, cx + z * rx, cy + z * ry) for n, h, rx, ry in objs]
        groups = {}
        for it in qs:
            if it[0]['w'] * it[0]['h'] >= 64: groups.setdefault(it[0]['colr'] >> 7, []).append(it)
        for pal, g in groups.items():
            for cl in clusters(g, 6):
                x0 = min(q[2][0] for q in cl); y0 = min(q[2][1] for q in cl); x1 = max(q[2][2] for q in cl); y1 = max(q[2][3] for q in cl); k = (m, pal)
                s.cnt.setdefault(k, Counter())[len(cl)] += 1
                if pos:
                    ds = sorted((abs((x0 + x1) / 2 - o[2]) + abs((y0 + y1) / 2 - o[3]), o[1]) for o in pos); d, hh = ds[0]; d2 = min([x for x, h2 in ds[1:] if h2 != hh and x > d + 6] or [9999])      # 同じ所に重なっている別の処理（本体と付属の組）は数えない
                    # 票は、いちばん近い物体がはっきりしているときだけ（別の種類の物体が 1.5 倍より遠い）
                    if d < max(x1 - x0, y1 - y0) / 2 + 40 and d2 > 1.5 * d + 8: s.votes.setdefault(k, Counter())[hh] += 1
                kk = (m, pal, len(cl))
                if kk not in s.keep or abs(z - 1.2) < abs(s.keep[kk][1] - 1.2) - 0.01:
                    im = draw(cl, v1, cram, z); bb = im.getbbox()
                    if bb: s.keep[kk] = (im.crop(bb), z, tag)
    def write(s, out):
        for f in glob.glob(out + '/m*_p*.png'): os.remove(f)      # 手で撮った絵（_duel_、_boss_）は残す
        old = json.load(open(os.path.join(out, 'index.json'))) if os.path.exists(os.path.join(out, 'index.json')) else {}
        index = {k: v for k, v in old.items() if '_duel_' in k or '_boss_' in k}
        for (m, pal), cn in sorted(s.cnt.items()):
            hs = s.votes.get((m, pal), {}); h = max(hs, key=hs.get) if hs else 0
            # よく見た部品の数（いちばん多い回数の 3 割以上）のうち、部品がいちばん多いもの。たまにしか無い「同じ種類が重なったコマ」と、部品の欠けたコマの両方をさける
            top = max(cn.values()); n0 = max(k for k in cn if cn[k] >= max(2, 0.3 * top) or cn[k] == top)
            if (m, pal, n0) not in s.keep: continue
            im, z, tag = s.keep[(m, pal, n0)]
            if im.width * im.height < 100: continue
            name = 'm%d_p%02X_%s' % (m, pal, ('%08X' % h) if h else 'none'); im.save(os.path.join(out, name + '.png'))
            index[name] = dict(size=im.size, parts=n0, scale=round(z, 3), seen=sum(cn.values()), votes={('%08X' % k): v for k, v in hs.items()}, state=tag); print(name, im.size, '部品', n0, '見た回数', sum(cn.values()), '票', dict(('%08X' % k, v) for k, v in sorted(hs.items(), key=lambda kv: -kv[1])[:3]))
        json.dump(index, open(os.path.join(out, 'index.json'), 'w'), indent=1)
if __name__ == '__main__':
    if sys.argv[1] == 'again':      # ためたもの（/tmp/l2spr_acc.pkl）から、選び方だけ変えて書き直す
        import pickle; acc = Acc(); acc.cnt, acc.votes, acc.keep = pickle.load(open('/tmp/l2spr_acc.pkl', 'rb')); acc.write(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'sprites', 'leynos2')); sys.exit()
    # python3 romtools/leynos2_sprites.py <状態ファイルの置き場> [動かすフレーム数]
    # フレーム数を付けると、状態ファイルごとに実機を動かし（右へ進む。自機の耐久力は戻す。敵は倒さない）、15 フレームごとのコマも集める
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'sprites', 'leynos2'); os.makedirs(out, exist_ok=True); acc = Acc()
    files = sorted(glob.glob(sys.argv[1] + '/l2_*_m[1-7]*.st')); N = int(sys.argv[2]) if len(sys.argv) > 2 else 0
    if N:
        from saturn_emu import Sat
        e = Sat(); e.run(2)
    for fn in files:
        m = int(re.search(r'_m(\d)', fn).group(1)); b = open(fn, 'rb').read(); tag = os.path.basename(fn); acc.add(m, b, tag)
        if N:
            try: e.load(b)
            except Exception: continue
            for t in range(N):
                e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); keys = ['RIGHT'] if (t // 150) % 3 != 2 else ['LEFT']
                if t % 8 < 4: keys.append('B')
                if t % 120 > 90: keys.append('A')
                e.step(keys)
                if t % 15 == 14: acc.add(m, e.save(), '%s+%d' % (tag, t + 1))
            print(tag, 'まで', len(acc.cnt), '組', flush=True)
    import pickle; pickle.dump((acc.cnt, acc.votes, acc.keep), open('/tmp/l2spr_acc.pkl', 'wb'))     # 選び方だけ変えてやり直せるように、ためたものを残す
    acc.write(out)
