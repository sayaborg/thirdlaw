"""検証 82：任務 6 の人型の機体 R21（＋04＝$060A3870）の動きの段（r10＋36）の移り変わりと長さを書く（実）。
  python3 l2_r21_states.py l2_m6_37a4.st 3000"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
from collections import Counter, defaultdict
SAVE = '/home/claude/rom/saturn_save/'; OT = 0x06018824
e = Sat(); e.run(2); e.load(open(SAVE + sys.argv[1], 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v >= 32768 else v
cur = {}; edges = Counter(); lens = defaultdict(list)
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8, 9000 >> 8); e.poke8(0x060189A9, 9000 & 255); e.step([])
    for n in range(9, 113):
        if L(OT + 120 * n + 4) != 0x060A3870: continue
        r10 = 0x06018800 + 120 * n; st = L(r10 + 36)
        if n not in cur: cur[n] = (st, f); continue
        if cur[n][0] != st:
            edges[('%08X' % cur[n][0], '%08X' % st)] += 1; lens['%08X' % cur[n][0]].append(f - cur[n][1])
            print(f, '枠', n, '%08X → %08X' % (cur[n][0], st), '長さ', f - cur[n][1], '速さ', s16(e.peek16(OT + 120 * n + 0x10)) / 16, s16(e.peek16(OT + 120 * n + 0x12)) / 16, '＋16', s16(e.peek16(r10 + 16)))
            cur[n] = (st, f)
print('移り変わり'); [print(' ', a, '→', b, c) for (a, b), c in sorted(edges.items())]
print('長さ'); [print(' ', k, sorted(v)) for k, v in sorted(lens.items())]
