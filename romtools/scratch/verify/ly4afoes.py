# レイノス 4a：落ちている間に出る物（枠のすべて）の、画面の中の 1 f の動きと、書いてある速さ（検証 498 章）。使い方：python3 ly4afoes.py [f 1500]
import sys, os; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, R)
from leynos_stages import mem, w16
from leynos_watch import SLOTS
from emu import Emu
e = Emu('l'); e.load(open(os.path.join(R, '..', 'assets/original/romdata/states/leynos/st_stage4_play.bin'), 'rb').read()); s = lambda v: v - 65536 if v > 32767 else v
T = {}; N = int(sys.argv[1]) if len(sys.argv) > 1 else 1500; l = lambda m, a: (s(w16(m, a)) * 65536 + w16(m, a + 2)) / 65536; out = {}
for f in range(N):
    e.data.memory.assign(0xFFB044, '|u1', 20); e.step([]); m = mem(e)
    for a in SLOTS:
        h = w16(m, a); k = T.get(a)
        if not h or a == 0xB030: T.pop(a, None); continue
        p = (l(m, a + 12), l(m, a + 8), l(m, a + 0x1E), l(m, a + 0x22))
        if not k or k[0] != h: T[a] = k = (h, f, []); out.setdefault(h, []).append(k)
        k[2].append(p)
for h, L in out.items():
    for _, f0, P in L[:4]:
        if len(P) < 8: continue
        i = [0, 5, 10, 20, 40]; print(hex(h), '出た f', f0, '数', len(L), '長さ', len(P), '位置と速さ欄（横, 縦, 横の速さ, 縦の速さ）', [tuple(round(v, 2) for v in P[j]) for j in i if j < len(P)], '縦の 1 f の動き', round((P[-1][1] - P[0][1]) / (len(P) - 1), 2))
