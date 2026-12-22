"""検証 358：レイノスの機体が、空中（共通の処理 $CEFC）と地上（$CF5E）で 1 回に撃つ弾の数を実機で数える。
   $CEFC は撃つ処理を 2 回続けて呼ぶ（$CF14・$CF18）。$CF5E は 1 回。
   python3 lyairshot.py 状態 f [lift]   lift を付けると、撃つ拍子の少し前に機体を 50 px 持ち上げ、操縦を種類 2（拍子ごとに必ず撃つ）にする。付けなければ手を入れない（自機の耐久だけ戻す）"""
import sys, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import watch, s32
from leynos_stages import w16
ST = {}
for n, t in (('敵', 0xD02A), ('落ちる敵', 0xD08E), ('山なり', 0xD0AA), ('山なり2', 0xD0C6), ('味方', 0xB05E), ('味方2', 0xB082), ('無重力でも動く機体', 0xD174)):
    r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read() if not ST else r
    g, a = (int.from_bytes(r[t + o:t + o + 2], 'big') for o in (0x18, 0x1A)); ST[g] = (n, '地上'); ST[a] = (n, '空中')
LIFT = len(sys.argv) > 3; N = int(sys.argv[2]); old = {}; prev = {}; C = collections.Counter(); ex = collections.defaultdict(list); lifted = {}
def put(e, a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
def rec(e, m, f):
    put(e, 0xB044, 0x1000); U = []
    for a in range(0xB1E8, 0xB558, 0x2C):
        h = w16(m, a)
        if prev.get(a) in ST: U.append((a, ST[prev[a]], s32(m, a + 12), s32(m, a + 8), int(m[a + 0x1B])))
        prev[a] = h   # 撃った時の段は、その f の始めの処理＝前の f の終わりの番地
    new = collections.defaultdict(list)
    for a in list(range(0xACC0, 0xB030, 0x2C)) + list(range(0xB558, 0xB710, 0x2C)):
        h = w16(m, a); x, y = s32(m, a + 12), s32(m, a + 8); p = old.get(a); old[a] = (h, x, y)   # 枠はすぐ使い回されるので、位置が飛んだら新しい弾と数える
        if h in (0x6ED4, 0x6FE4) and (not p or p[0] != h or abs(x - p[1]) + abs(y - p[2]) > 14):
            q = min(U, key=lambda u: abs(u[2] - x) + abs(u[3] - y), default=None)
            if q and abs(q[2] - x) < 22 and abs(q[3] - y) < 14 and abs(s32(m, a + 0x1E)) == 2:   # 横 2 px／f＝機体の弾（近くの上の砲 4 px／f を除く）
                new[q[0]].append((q, '%X' % h, round(s32(m, a + 0x1E), 3), round(s32(m, a + 0x22), 3), round(x - q[2], 1), round(y - q[3], 1), int(m[a + 0x13])))
    for k, v in new.items():
        q = v[0][0]; n = sum(1 for b in range(0xAE78, 0xB030, 0x2C) if w16(m, b)); C[q[1] + (len(v), '枠が満ちた f' if n >= 9 and q[1][0][0] != '味' else '')] += 1
        if len(ex[q[1]]) < 4: ex[q[1]].append((f, [z[1:] for z in v]))
    if LIFT:
        for a, (n, st), x, y, c in U:
            put(e, a + 0x14, (int(m[a + 0x14]) << 8) | 2)
            if st == '地上' and (c & 63) == 50 and 60 < y < 220 and (f // 64) % 2: put(e, a + 8, w16(m, a + 8) - 50)
watch(sys.argv[1], frames=N, bot=lambda f, m: [], hold=False, hook=rec)
for k, v in sorted(C.items()): print(k[0], k[1], '1 回に', k[2], '発', k[3], '：', v, '回')
for k, v in ex.items(): print(' 例', k, v)
