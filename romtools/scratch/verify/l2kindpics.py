# レイノス2：敵・味方の種類ごとに、描かれる絵（部品）の数・こま・回して描く物を、状態ファイル全部から集める（検証 483 章）。使い方：python3 l2kindpics.py
# 引数なし：物の色の組（物の ＋0x26。銃などの 1 つの部品の組）と同じ色の命令を、90 px 以内のいちばん近い物に付ける。引数 all：色を見ず、自機・ほかの物より近い 40 px 以内の命令を付ける（弾や煙も混じる）。回転＝四角が軸に沿わない
import sys, os, glob, re, gzip, struct, math; R0 = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path[:0] = [R0, os.path.join(R0, '..', 'tools')]
from collections import defaultdict
from multiprocessing import Pool
from leynos2_vdp1 import parse, cmds
from leynos2_sprites import ramof
from l2kinds import NAME
ALL = 'all' in sys.argv
def one(fn):
    b = open(fn, 'rb').read(); b = gzip.decompress(b) if fn.endswith('.gz') else b; m = re.search(r'm(\d)', os.path.basename(fn)); st = int(m.group(1)) if m else 0; out = []
    try: r = ramof(b); C = [c for c in cmds(parse(b)[0]) if c['cmd'] == 2]
    except Exception: return []
    H = 0x100000; L = lambda a: struct.unpack('>i', r[H + a:H + a + 4])[0]; z = struct.unpack('>H', r[H + 0x18A14:H + 0x18A16])[0] / 256
    if not .3 < z < 3: return []
    c0 = [L(0x18960 + 0x9C) / 16 + 1024 - L(0x2F954) / 16, L(0x18960 + 0xA0) / 16 + 1024 - L(0x2F958) / 16]; O = []
    for n in list(range(9, 19)) + list(range(81, 113)):
        w = struct.unpack('>60H', r[H + 0x18824 + 120 * n:H + 0x18824 + 120 * n + 120]); h = w[2] << 16 | w[3]
        if not 0x060A0000 <= h < 0x060C0000: continue
        k = min(((h - int(a, 16), q) for (mm, a), q in NAME.items() if mm == st and 0 <= h - int(a, 16) < 0x900), default=None)
        x, y = 160 + z * (c0[0] + (w[16] - 0x4000) / 16), 112 + z * (c0[1] + (w[17] - 0x4000) / 16)
        if k and -20 < x < 340 and -20 < y < 244: O.append((k[1], w[4], w[19], x, y, n))
    for c in C:
        q = c['xy']; x, y = sum(p[0] for p in q) / 4, sum(p[1] for p in q) / 4; near = [(math.hypot(o[3] - x, o[4] - y) / z, o) for o in O if ALL or o[2] >> 4 == c['colr'] >> 4]
        if not near: continue
        d, o = min(near)
        if ALL and math.hypot(160 + z * c0[0] - x, 112 + z * c0[1] - y) / z < max(d, 45): continue
        if d < (40 if ALL else 90): out.append((st, o[0], o[1] if o[0] == 'r19' else 0, c['src'], c['w'], c['h'], q[1][0] != q[0][0] and q[1][1] != q[0][1], os.path.basename(fn), o[5]))
    return out
if __name__ == '__main__':
    F = sorted(set(glob.glob('/home/claude/rom/saturn_save/*.st')) | set(glob.glob(os.path.join(R0, '../assets/original/romdata/states/leynos2/**/*.st*'), recursive=True))); G = defaultdict(lambda: defaultdict(lambda: [0, 0])); S = defaultdict(set)
    with Pool(4) as p:
        for q in p.imap_unordered(one, F):
            for st, k, par, src, w, h, rot, fn, n in q: G[k, par][w, h, src][rot] += 1; S[k, par].add((fn.split('.')[0], n))
    for k in sorted(G): v = sorted(G[k].items(), key=lambda t: -sum(t[1])); print(k[0], k[1] or '', '見た', len(S[k]), '回して描く絵', sum(1 for _, t in v if t[1]), '絵の種類', len(v), ' '.join('%dx%d@%X:%d%s' % (*a, sum(t), '回%d' % t[1] if t[1] else '') for a, t in v[:9]))
