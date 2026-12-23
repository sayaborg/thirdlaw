# ヴァルケン：敵が画面に入ってから 1 発目までの f を、敵の組（枠 ＋2A）ごとに実機で測る（検証 434 章）
# 使い方：python3 -W ignore romtools/scratch/verify/vfirst.py f数 状態 …   自機は 160 f ごとに 80 f 右へ歩く。弾の持ち主は、出た f に 64 px 以内でいちばん近い敵
import sys, os, struct, collections; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..', '..')]
from emu import Emu
D = os.path.join(H, '..', '..', '..', 'assets', 'original', 'romdata', 'states'); e = Emu('v'); R = collections.defaultdict(lambda: [[], 0]); N = int(sys.argv[1])
for S in sys.argv[2:]:
    e.load(open(os.path.join(D, S + '.bin'), 'rb').read()); E = {}; old = set()
    for f in range(N):
        e.data.memory.assign(0x7E14D4, '<u2', 256); e.step((['RIGHT'] if f % 160 < 80 else []) + (['A'] if f % 40 < 2 else [])); r = e.ram()[0x7E0000]
        u = lambda a: struct.unpack_from('<H', r, a)[0]; s = lambda a: struct.unpack_from('<h', r, a)[0]; cx, cy = s(0x19CC), s(0x19CE); on = lambda a: 0 <= s(a + 0x22) - cx < 256 and 0 <= s(a + 0x26) - cy < 224
        for a in range(0x1578, 0x17BC, 0x3A):
            k = u(a + 0x2A)
            if not u(a): 
                if a in E and E[a][1] is not None and E[a][2] is None and f - E[a][1] > 300: R[E[a][0]][1] += 1   # 300 f より長く見えていて撃たなかった
                E.pop(a, None); continue
            if a not in E or E[a][0] != k: E[a] = [k, None if f else -1, None]   # 状態の始めからいた物は数えない（-1）
            if E[a][1] is None and on(a): E[a][1] = f
        new = {o for o in range(0x1286, 0x14CA, 0x3A) if u(o)}
        for o in new - old:
            q = [(abs(s(a + 0x22) - s(o + 0x22)) + abs(s(a + 0x26) - s(o + 0x26)), a) for a in E]
            if q and min(q)[0] < 64:
                z = E[min(q)[1]]
                if z[2] is None and z[1] is not None: z[2] = f; z[1] >= 0 and R[z[0]][0].append(f - z[1])
        old = new
for k, (v, n) in sorted(R.items()): print('組 %04X' % k, '1 発目まで f', len(v), '回 中央', sorted(v)[len(v) // 2] if v else '-', '並び', sorted(v)[:14], '撃たずに 300 f 以上', n)
