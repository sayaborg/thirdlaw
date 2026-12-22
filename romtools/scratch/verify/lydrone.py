"""検証 341：レイノス 8c の最後の相手（$3DE6）が出す「追って撃つ小さい敵」（$CE76 → $4C58 → $4CB8 → $B9AC、弾 $4CBE）を実機で測る。
 python3 lydrone.py [最後の相手が出てからの f 数] [shot=絵を残す f]"""
import sys, os, collections
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from leynos_verify import nav
from leynos_watch import emu, mem, w16, s16, s32, D, SLOTS
N = int(sys.argv[1]) if len(sys.argv) > 1 else 900; shot = next((int(a[5:]) for a in sys.argv if a.startswith('shot=')), None)
e = emu(); e.load(open(D + 'st_scene8c.bin', 'rb').read()); e.run(1)
bot = nav('8c', [(73, 128), (1250, 1430), (2400, 1390)], gravity=False, margin=(10, 14))
put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
clk = halt = last = None; m = mem(e); g = None; live = {}; born = []; ends = []; shots = {}; hits = []; mx = 0
for f in range(20000):
    put(0xB044, 100); e.step(bot(f, m) if g is None else (['A' if f // 16 % 2 else 'START'] if halt and f % 8 < 4 else [])); m = mem(e)
    if g is None:
        if any(w16(m, a) == 0x3DE6 for a in SLOTS): g = 0; print('f', f, '最後の相手が出た')
        else: continue
    halt = w16(m, 0x8076) == clk; clk = w16(m, 0x8076); g += 1; now = {}
    q = w16(m, 0x8000) << 16 | w16(m, 0x8002)
    if 'st' in sys.argv and q != last: print(g, 'f 係 %X' % q, '時計', clk, '自機', '%04X' % w16(m, 0xB030)); last = q
    if m[0xB044] < 100: hits.append((g, 100 - m[0xB044]))
    for a in SLOTS:
        h = w16(m, a)
        if h in (0x4C58, 0x4CB8):
            p = live.get(a) or {'g': g, 'at': (s16(w16(m, a + 0xC)), s16(w16(m, a + 8))), 'hp': m[a + 0x14], 'path': []}
            if a not in live: born.append((g, w16(m, 0x804C) & 31, p['at'], p['hp']))
            p['path'].append((g, h, s32(m, a + 0xC), s32(m, a + 8), w16(m, a + 0x2A), m[a + 0x10])); now[a] = p
        elif h == 0x4CBE:
            if a not in shots: shots[a] = 1; print(g, 'f 弾 威力', m[a + 0x13], '速さ', round(s32(m, a + 0x1E), 2), round(s32(m, a + 0x22), 2), '自機との差', s16(w16(m, a + 0xC)) - s16(w16(m, 0xB03C)), s16(w16(m, a + 8)) - s16(w16(m, 0xB038))) if len(shots) < 9 else None
        else: shots.pop(a, 0)
    for a, p in live.items():
        if a not in now: ends.append((p['g'], g, p['path']))
    live = now; mx = max(mx, len(live))
    if shot == g: e.img().save('/tmp/drone.png')
    if g >= N: break
print('出た数', len(born), '出た f の間', collections.Counter(b[0] - a[0] for a, b in zip(born, born[1:])).most_common(4), '時計＆31', collections.Counter(b[1] for b in born), '耐久', {b[3] for b in born}, '同時に', mx)
print('出た所', [b[2] for b in born][:12])
P = [p['path'] for p in live.values()] + [x[2] for x in ends]
for q in P[:3]:
    pre = sum(1 for x in q if x[1] == 0x4C58); r = [x for x in q if x[1] == 0x4CB8]
    turn = [b[0] for a, b in zip(r, r[1:]) if a[4] != b[4]]
    print('現れる f', pre, '箱', {x[5] for x in r}, '曲がる f の間', [b - a for a, b in zip(turn, turn[1:])][:8], '速さ', collections.Counter((round(b[2] - a[2], 2), round(b[3] - a[3], 2)) for a, b in zip(r, r[1:])).most_common(4))
print('消えた', len(ends), [(b - a, c[-1][2:4]) for a, b, c in ends][:5], '自機の傷', hits[:12], len(hits))
