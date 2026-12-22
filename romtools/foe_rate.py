# 敵の機体が何 f に 1 発撃つか（1 機あたり）を、ヴァルケンとレイノスの実機で測る（設計の見直し 81）。試作の側は tools/foe_rate.js、レイノス2 の実機は romtools/scratch/verify/l2r1rate.py（自機の歩かせ方は 3 つとも同じ）
# 数えるのは、撃つ機体が画面の中（ヴァルケン 256×224、レイノス 320×224 px）にいる f と弾だけ
# 使い方：python3 romtools/foe_rate.py v 状態 f    ／    python3 romtools/foe_rate.py l 状態 f
import sys, math, collections
sys.path[:0] = ['romtools']
G, ST, F = sys.argv[1], sys.argv[2], int(sys.argv[3]); C = collections.defaultdict(lambda: [0, 0, 0])   # 機体の種類 → [機体の f, 弾, 機体の数]
walk = lambda f: ['RIGHT'] if f % 200 < 60 else []
if G == 'l':
    from leynos_watch import watch
    R = watch(ST + '.bin', F, lambda f, m: walk(f))
    # 画面の中（横 320・縦 224 px）にいる f だけ数える。画面の送りは、自機でなく記録した送り R.cam から
    on = lambda f, x, y: 0 <= x - R.cam[f][0] < 320 and 0 <= y - R.cam[f][1] < 224
    for o in R.objs:
        if o.grp == '敵' and o.h0 not in (0,):
            h = '$%X 操縦' % o.h0; C[h + str(o.pilot)][2] += 1; pil = {p[0]: p[5] for p in o.path}   # 操縦の種類は途中で替わる（768 f で 1 → 4 など）ので、f ごとの値で分ける
            for f, x, y, *_ in o.path: C[h + str(pil[f])][0] += on(f, x, y)
            for x in o.kids:
                if x.grp == 'AE78': p = next((q for q in reversed(o.path) if q[0] <= x.f0), o.path[0]); C[h + str(p[5])][1] += on(*p[:3])
else:
    from emu import Emu
    e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % ST, 'rb').read()); prev = {}; live = {}
    for f in range(F):
        for i, v in enumerate((0, 1)): e.data.memory.assign(0x7E14D4 + i, '|u1', v)
        e.step(walk(f)); r = e.ram()[0x7E0000]; W = lambda a: int(r[a]) | int(r[a + 1]) << 8; sg = lambda v: v - 65536 if v > 32767 else v; M = []
        for a in range(0x1578, 0x1A00, 0x3A):
            if W(a) and W(a + 2) in (0x8283, 0x8483) and W(a + 0x2A) >= 0x8000:   # ＋2A が値の組の番地の物（人型の機体）だけ
                k = '組 %04X' % W(a + 0x2A); sx, sy = sg(W(a + 0x22)), sg(W(a + 0x26)); C[k][0] += 0 <= sx < 256 and 0 <= sy < 224; C[k][2] += live.get(a) != k; live[a] = k; M.append((sx, sy, k))
            else: live.pop(a, None)
        for a in range(0x1286, 0x14CA, 0x3A):
            h = W(a)
            if h and not prev.get(a) and M:
                x, y = sg(W(a + 0x22)), sg(W(a + 0x26)); d, k = min((math.hypot(x - p, y - q), k) for p, q, k in M)
                if d < 64 and any(q2[2] == k and 0 <= q2[0] < 256 and 0 <= q2[1] < 224 and math.hypot(x - q2[0], y - q2[1]) == d for q2 in M): C[k][1] += 1
            prev[a] = h
for k, (n, s, c) in sorted(C.items()): print(ST, k, '%d 機・%d f・弾 %d' % (c, n, s), '1 発あたり %s' % ('%d f' % (n / s) if s else 'なし'))
