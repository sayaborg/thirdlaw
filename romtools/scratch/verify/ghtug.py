"""面 9-8 の荷台を引く機体 B26A：脚本の F336（しゃがんで真上へミサイルを 2 発）の、絵の番地・位置・弾の位置を 4 f ごとに並べる。
先に ghstage.py で、機体と戦い始めた状態 /tmp/ghlone_33.st を作る。使い方：ghtug.py [自機を置く横]。弾の絵のための状態 /tmp/ghlone_vls.st も残す（gunhazard_arms.py missile）"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ghplay import SUIT, Play, two, u
from ghstage import pin

p, x, T = Play('/tmp/ghlone_33.st', 'ghlone'), int(sys.argv[1]) if len(sys.argv) > 1 else 90, None
for f in range(1300):
    w = p.w(); t = p.talk(); p.guard(); a = next(a for a in range(0xF40, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == 0xB26A)
    if t is None: pin(p, w, x, two(w, SUIT + 0x1A))
    if T is None and u(w, a + 0x3A) == 0xF336: T = f
    if T is not None:
        d = f - T; shots = [(two(w, b + 0x16), two(w, b + 0x1A)) for b in range(0x640, 0xE00, 0x40) if u(w, b + 8) == 0xA63F]
        if shots: p.save('vls')
        if d % 4 == 0: print(d, hex(u(w, a + 8)), two(w, a + 0x16), two(w, a + 0x1A), shots, flush=True)
        if d > 330: break
    p.step((['A'] if f % 16 < 8 else []) if t is not None else [])
