# レイノス2：色の番号（CRAM の語の番号、16 進）を使う絵を、描く命令から探す（検証 492 章。実装スレッドの問い）。使い方：python3 l2lampuser.py 色,色-色,… 状態… （f ごとに 60 f おき 10 回）
# 絵ごとに、使う点の数・大きさ・色の表の値と、いちばん近い物の処理の番地（敵 81〜112・味方 9〜18。命令の中心と物の画面の点の差 px）を書く
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import numpy as np
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
C = set()
for q in sys.argv[1].split(','): a, *b = [int(v, 16) for v in q.split('-')]; C |= set(range(a, (b or [a])[0] + 1))
e = Sat(); e.run(2)
for st in sys.argv[2:]:
    e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); R = {}; use0 = None; CH = {}; k0 = None
    for f in range(600):
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([])
        if f % 4 == 0:
            v1, _, cr = parse(e.save()); k = {c: int(cr[c]) for c in C}
            if k0: [CH.__setitem__(c, CH.get(c, 0) + 1) for c in C if k[c] != k0[c]]
            k0 = k
        if f % 60: continue
        by = v1.byteswap().tobytes()
        for c in cmds(v1):
            m = (c['pmod'] >> 3) & 7; n = c['w'] * c['h']
            if c['cmd'] > 2 or not n: continue
            if m < 2: d = np.frombuffer(by[c['src']:c['src'] + n // 2], np.uint8); px = np.concatenate([d >> 4, d & 15]); lut = [int(x) & 0x7FF if not int(x) & 0x8000 else -1 for x in v1[c['colr'] * 4:c['colr'] * 4 + 16]] if m == 1 else [((c['colr'] & 0xFFF0) + i) & 0x7FF for i in range(16)]
            elif m < 5: M = {2: 63, 3: 127, 4: 255}[m]; px = np.frombuffer(by[c['src']:c['src'] + n], np.uint8); lut = [((c['colr'] & ~M) + (i & M)) & 0x7FF for i in range(256)]
            else: continue
            h = np.bincount(px, minlength=len(lut)); u = {lut[i]: int(h[i]) for i in range(1, len(lut)) if h[i] and lut[i] in C}
            if not u: continue
            q = R.setdefault((c['src'], c['w'], c['h'], c['colr']), [0, u, [], f]); q[0] += 1; q[2].append((sum(p[0] for p in c['xy']) // len(c['xy']), sum(p[1] for p in c['xy']) // len(c['xy'])))
    H = {}
    for n in list(range(9, 19)) + list(range(81, 113)): a = 0x06018824 + 120 * n; h = e.peek16(a + 4) << 16 | e.peek16(a + 6); h >> 16 and H.setdefault('%X' % h, []).append(n)
    print('##', st, '色の替わった回数（4 f おき 149 回のうち）', {'%X' % c: n for c, n in sorted(CH.items())}); print('  物', H)
    for (s, w, h, col), q in sorted(R.items(), key=lambda t: -t[1][0]): print('  絵 %X %d×%d 色 %04X 回 %d 始めの f %d' % (s, w, h, col, q[0], q[3]), '使う色', {'%X' % c: n for c, n in q[1].items()}, '所', q[2][:3])
