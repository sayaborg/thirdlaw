# レイノス2：状態の中の敵を種類ごとに見て、横・縦の速さ、自機との間、撃つ割合、段（考える処理 ＋0）の長さを数える。開発版の側は l2mind.js。
# 使い方：python3 romtools/scratch/verify/l2mindrom.py 状態 f数 [押すボタン,…]　始めの置き場は /tmp/l2/<状態>.json に書く（l2mind.js が同じ所に置く）
import sys, json, collections, ctypes, struct; sys.path.insert(0, 'romtools')
from saturn_emu import Sat
from rom_paths import SATURN_SAVE
st, N = sys.argv[1], int(sys.argv[2]); keys = sys.argv[3].split(',') if len(sys.argv) > 3 else []; T = 0x06018824; ME = 0x0601898C
KIND = {0x060A1E1C: 'r1', 0x060A1EB0: 'r1', 0x060A2C74: 'r1b', 0x060A0708: 'r3', 0x060A4B30: 'r2', 0x060A4238: 'r5', 0x060A86C8: 'r6', 0x060A5E24: 'r9', 0x060A67D4: 'r19', 0x060A3870: 'r21', 0x060A9668: 'r7', 0x060A0234: 'r14', 0x060A31A8: 'r15', 0x060A634C: 'r18', 0x060A1D58: 'r16', 0x060A746C: 'ally', 0x060A9F88: 'ally', 0x060A614C: 'ally', 0x060A6338: 'ally', 0x060A9684: 'ally',
        0x060A4628: 'd2', 0x060A1D74: 'd3', 0x060A5C98: 'd4', 0x060A78C0: 'd5'}   # 試合の 1 人目は R14 と同じ処理（下で d1 と読みかえる）
e = Sat(); e.run(2); e.load(open(SATURN_SAVE / (st + '.st'), 'rb').read()); e.run(1)
P = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2); S = lambda v: v - 65536 if v > 32767 else v; w16 = lambda a, v: (e.poke8(a, v >> 8 & 255), e.poke8(a + 1, v & 255))
n = e.peekL8(0x002FFC19) + 1; pos = lambda a: (S(e.peek16(a + 0x20)) / 16, S(e.peek16(a + 0x22)) / 16)
R = collections.defaultdict(lambda: collections.defaultdict(list)); prev = {}; seg = {}; hp0 = {}; first = None; shots = set(); me0 = None
hurt = []; gl = e.peekL8(0x002FFC00); slow = 0; tick = None
for f in range(N):
    w16(ME + 0x1C, 700); e.step(keys); d = 700 - e.peek16(ME + 0x1C); hurt.append(d) if d > 0 else None; B = struct.unpack('<18000H', ctypes.string_at(e.L.retro_get_memory_data(2) + 0x100000 + T - 0x06000000, 36000)); W = (P(0x060189FC) / 16, P(0x06018A00) / 16); m = pos(ME)
    if first is None: first = dict(n=n, gl=gl, me=W, objs=[])
    P2 = lambda a: B[(a - T) // 2] << 16 | B[(a - T) // 2 + 1]; H2 = lambda a: S(B[(a - T) // 2]); pos2 = lambda a: (H2(a + 0x20) / 16, H2(a + 0x22) / 16); cur = {}
    for k in range(4, 113):
        a = T + 120 * k; h = KIND.get(P2(a + 4), '%08X' % P2(a + 4) if k > 80 and P2(a + 4) >= 0x060A0000 else None)
        if h is None: continue
        if n == 3 and h == 'r14': h = 'd1'
        hp = H2(a + 0x1C)
        if hp <= 0: continue
        if k not in hp0: hp0[k] = hp
        w16(a + 0x1C, hp0[k]); x, y = pos2(a); x += W[0] - m[0]; y += W[1] - m[1]; cur[k] = (h, x, y, P2(a))
        if f == 0: first['objs'].append([h, x - W[0], y - W[1], hp, e.peek16(a + 0x1E), e.peek16(a + 0x10)])
    for k, (h, x, y, br) in cur.items():
        q = R[h]; q['gap'].append(abs(x - W[0])); q['up'].append(W[1] - y)
        if k in prev and prev[k][0] == h and abs(x - prev[k][1]) < 64: q['vx'].append(abs(x - prev[k][1])); q['vy'].append(abs(y - prev[k][2]))
        if k in seg and seg[k][0] == br: seg[k][1] += 1
        else:
            if k in seg and seg[k][2]: q['seg'].append((seg[k][0], seg[k][1]))
            seg[k] = [br, 1, k in seg]
    now = set()
    for k in range(113, 160):
        b = T + 120 * k; r = P2(b)
        if 0x060390EC <= r < 0x060390EC + 20 * 48 and P2(b + 4) in (0x06035374, 0x06035380):   # 枠 160〜 は火花で、＋0 に前の弾の記録が残る
           
            now.add((k, r))
            if (k, r) not in shots and cur:
                x, y = pos2(b); x += W[0] - m[0]; y += W[1] - m[1]; j = min(cur, key=lambda j: (cur[j][1] - x) ** 2 + (cur[j][2] - y) ** 2); d = ((cur[j][1] - x) ** 2 + (cur[j][2] - y) ** 2) ** .5
                R[cur[j][0] if d < 90 else '?']['shot'].append('%X' % (r & 0xFFFF))
    shots = now; prev = cur
json.dump(first, open(f'/tmp/l2/{st}.json', 'w'))
Q = lambda L: ' '.join('%.2f' % sorted(L)[int(len(L) * p)] for p in (.1, .5, .9, .99)) if L else '-'
print('原作', st, '任務', n, '難しさ', gl, '自機', W)
for h, q in sorted(R.items()):
    c = len(q['gap']) or 1; print(h, 'f', c, '| vx', Q(q['vx']), '| vy', Q(q['vy']), '| 間', Q(q['gap']), '| 上', Q(q['up']), '| 撃つ/1000f %.1f' % (1000 * len(q['shot']) / c), dict(collections.Counter(q['shot'])))
    D = collections.defaultdict(list); [D[b].append(l) for b, l in q['seg']]
    print('   ', ' '.join('%X×%d:%d' % (b & 0xFFFF, len(l), sorted(l)[len(l) // 2]) for b, l in sorted(D.items(), key=lambda t: -sum(t[1]))[:12]))
print('自機の傷', len(hurt), '回、', sum(hurt), dict(collections.Counter(hurt).most_common(8)))   # 開発版の側は HURT=1 node l2mind.js
