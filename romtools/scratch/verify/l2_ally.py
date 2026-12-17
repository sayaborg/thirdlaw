"""検証 138：任務 1・2・4 の味方の機体 R26・R27・R30（＋04＝動きの番地）の段（r10＋36）の移り変わり、r10＋0（指図の数）、r10＋24、銃の段（r10＋28）と出た弾（動き $06035374 の記録 r10＋36・r11＋1）を記録する（実）。
  python3 l2_ally.py 状態 f数 動きの番地(16進。任務 2＝060A9F88、任務 1＝060A746C、任務 4＝060A614C)"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
from collections import Counter, defaultdict
SAVE = '/home/claude/rom/saturn_save/'; OT = 0x06018824
e = Sat(); e.run(2); e.load(open(SAVE + sys.argv[1], 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v >= 32768 else v
MV = int(sys.argv[3], 16); MV0 = 0x060A9F88 - MV   # 任務 2 からのずれ
gun = {}; gedges = Counter(); shots = Counter(); seen = set(); fire = defaultdict(list)
cur = {}; edges = Counter(); lens = defaultdict(list)
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8, 9000 >> 8); e.poke8(0x060189A9, 9000 & 255); e.step([])
    for n in range(9, 113):
        r = 0x06018800 + 120 * n
        if L(OT + 120 * n + 4) == 0x06035374:
            if n not in seen: seen.add(n); shots[('%08X' % L(r + 36), e.peek8(r + 45))] += 1
        else: seen.discard(n)
        if L(OT + 120 * n + 4) != MV: continue
        g = L(r + 28)
        if gun.get(n) != g:
            if n in gun: gedges[('%08X' % gun[n], '%08X' % g)] += 1
            if g == 0x060AA178 - MV0: fire[n].append(f)
            gun[n] = g
        r10 = 0x06018800 + 120 * n; st = L(r10 + 36)
        if n not in cur: cur[n] = (st, f); print(f, '枠', n, '始め %08X' % st, 'r10+0', e.peek8(r10), 'r10+24 %08X' % L(r10 + 24), '銃 %08X' % L(r10 + 28)); continue
        if cur[n][0] != st:
            edges[('%08X' % cur[n][0], '%08X' % st)] += 1; lens['%08X' % cur[n][0]].append(f - cur[n][1])
            print(f, '枠', n, '%08X → %08X' % (cur[n][0], st), '長さ', f - cur[n][1], 'r10+0', e.peek8(r10), 'r10+24 %08X' % L(r10 + 24))
            cur[n] = (st, f)
print('移り変わり'); [print(' ', a, '→', b, c) for (a, b), c in sorted(edges.items())]
print('銃の段（r10＋28）'); [print(' ', a, '→', b, c) for (a, b), c in sorted(gedges.items())]
print('撃った f（枠ごと）'); [print(' ', n, v[:40], len(v)) for n, v in sorted(fire.items())]
print('出た弾（記録, r11＋1）', dict(shots))
print('長さ'); [print(' ', k, sorted(v)) for k, v in sorted(lens.items())]
