"""面 10-1 の敵を 1 種類だけ残して測る。先に ghstage.py start 117 sen
  /tmp/venv/bin/python romtools/scratch/verify/ghescort.py 定義 横 縦 f [follow]
  自機を画面の (横, 縦) に置き（follow なら敵の真下に付いて動き）、敵の絵・命令・位置と、弾の出方、自機の受けた傷を並べる。B796 攻撃機、B74A シヴァルツ、B3D6 照準機"""
import sys
sys.path[:0] = [__file__.rsplit('/', 1)[0], __file__.rsplit('/', 3)[0]]
from ghplay import Play, two, four, u, SUIT

FOES, SHOTS = range(0xE40, 0x1300, 0x40), range(0x640, 0xE00, 0x40)

if __name__ == '__main__':
    kind = int(sys.argv[1], 16); X, Y, N = map(int, sys.argv[2:5]); follow = 'follow' in sys.argv
    p = Play('/tmp/ghsen_in.st', 'c'); p.save = lambda *a: None; last, shots, hp = None, {}, None
    for f in range(N):
        w = p.w(); talk = p.talk(); h = u(w, SUIT + 0x24)
        if hp is not None and h < hp: print(f, '傷', hp - h)
        p.guard(); hp = u(p.w(), SUIT + 0x24); foes = [a for a in FOES if a != SUIT and u(w, a) and 0xA000 < u(w, a + 0x30) < 0xE000]; own = [a for a in foes if u(w, a + 0x30) == kind]
        if follow and own: X = max(24, min(230, two(w, own[0] + 0x16)))
        for o, v in ((0x16, X), (0x1A, Y)): p.put(SUIT + o, (two(w, SUIT + o) + max(-6, min(6, v - two(w, SUIT + o)))) & 0xFFFF)
        for a in foes:
            if a not in own: p.put(a + 0x24, 0); continue
            now = (u(w, a + 8), u(w, a + 0x3A))
            if now != last: last = now; print(f, '絵 %04X 命令 %04X' % now, two(w, a + 0x16), two(w, a + 0x1A), round(four(w, a + 0xC), 2), round(four(w, a + 0x10), 2))
        for a in SHOTS:
            c = u(w, a)
            if a in shots and c != shots[a][0]:
                c0, f0, L = shots.pop(a)
                if len(L) > 3 and any(abs(q[2]) + abs(q[3]) > 0.3 for q in L): print(f0, '弾 係 %04X' % c0, L[0], L[-1], len(L), 'f')
            if c: shots.setdefault(a, (c, f, []))[2].append((two(w, a + 0x16), two(w, a + 0x1A), round(four(w, a + 0xC), 2), round(four(w, a + 0x10), 2)))
        p.step(talk or [])
