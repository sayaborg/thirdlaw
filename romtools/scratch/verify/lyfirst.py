# レイノス：敵が画面に入ってから 1 発目までの f を、敵の処理ごとに実機で測る（検証 434 章）
# 使い方：python3 romtools/scratch/verify/lyfirst.py f数 状態 …   自機は 160 f ごとに 80 f 右へ歩く。弾の持ち主は、出た f に 48 px 以内でいちばん近い敵。届くまで：弾が自機の 16 px 以内に来るまでの f
import os, sys, collections; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', '..')]
from leynos_watch import emu, mem, w16, s16, D
NAME = {0x4E46: '機体', 0x4E52: '機体', 0x4E5E: '機体', 0x4E8E: '機体2', 0x4E9A: '機体2'}; N = int(sys.argv[1]); R = collections.defaultdict(lambda: [[], 0, [], 0, 0, 0, 0])
for S in sys.argv[2:]:
    e = emu(); e.load(open(D + S + '.bin', 'rb').read()); E = {}; old = set(); fly = {}
    for f in range(N):
        e.data.memory.assign(0xFFB044, '|u1', 16); e.step((['RIGHT'] if f % 160 < 80 else []) + (['A'] if f % 40 < 2 else [])); m = mem(e); g = lambda a: s16(w16(m, a)); me = (g(0xB038), g(0xB03C))
        for a in range(0xB3A0, 0xB710, 0x2C):
            h = w16(m, a)
            if not h:
                if a in E and E[a][1] is not None and E[a][2] is None and E[a][1] >= 0 and f - E[a][1] > 300: R[E[a][0]][1] += 1
                E.pop(a, None); continue
            if a not in E: E[a] = [None, None if f else -1, None]
            E[a][0] = NAME.get(h, E[a][0] or '%04X' % h)
            if E[a][1] is None and 0 <= g(a + 8) < 224 and 0 <= g(a + 0xC) < 320: E[a][1] = f
        for a, z in E.items():
            if 0 <= g(a + 8) < 224 and 0 <= g(a + 0xC) < 320: q = R[z[0]]; q[3] += 1; q[5] += abs(g(a + 8) - me[0]) < 12; q[6] += w16(m, a) in (0x4E46, 0x4E8E, 0x4EA6, 0x4ED8, 0x4EF0)
        new = {o for o in range(0xAE78, 0xB030, 0x2C) if w16(m, o)}
        for o in new - old:
            q = [(abs(g(a + 8) - g(o + 8)) + abs(g(a + 0xC) - g(o + 0xC)), a) for a in E]
            if q and min(q)[0] < 48:
                z = E[min(q)[1]]; R[z[0]][4] += 1; fly[o] = (f, z[0])
                if z[2] is None and z[1] is not None: z[2] = f; z[1] >= 0 and R[z[0]][0].append(f - z[1])
        for o in list(fly):
            if o not in new: fly.pop(o)
            elif max(abs(g(o + 8) - me[0]), abs(g(o + 0xC) - me[1])) < 16: R[fly[o][1]][2].append(f - fly.pop(o)[0])
        old = new
for k, (v, n, t, on, sh, lv, air) in sorted(R.items()): print(k, '1 発目まで', len(v), '回 中央', sorted(v)[len(v) // 2] if v else '-', '並び', sorted(v)[:40:max(1, len(v) // 14)], '撃たずに 300 f 以上', n, '届くまで', len(t), '発 中央', sorted(t)[len(t) // 2] if t else '-', '見えている 1000 f あたりの弾 %.1f' % (1000 * sh / max(1, on)), '（見えた f', on, '）自機と縦 12 px 以内の割合 %.2f' % (lv / max(1, on)), '宙の割合 %.2f' % (air / max(1, on)))
