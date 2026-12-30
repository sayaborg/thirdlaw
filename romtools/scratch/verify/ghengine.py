"""面 10-2（センチネルのエンジン）を測る。先に ghstage.py start 10-2 eng
  /tmp/venv/bin/python romtools/scratch/verify/ghengine.py turret  → 甲板の砲台のそばで自機を回し、せり上がり・砲の向き（欄 ＋37）・弾を並べる。構えた状態 /tmp/gheng_gun.st を残す
  /tmp/venv/bin/python romtools/scratch/verify/ghengine.py break   → エンジンと台を順に壊して回り、数（主記憶 $1CDE）と面の段を並べる。状態 /tmp/gheng_brk・brk2・brk3.st を残し、最後に機内への扉（横 4016）で下とジャンプを押す"""
import sys
sys.path[:0] = [__file__.rsplit('/', 1)[0], __file__.rsplit('/', 3)[0]]
from ghplay import Play, two, four, u, SUIT

GUN, FLYER, HOLD = 0xB90E, 0xB74A, (0xCBBE, 0xCBA0)
FOES, SHOTS = range(0xE80, 0x1340, 0x40), range(0x640, 0xE00, 0x40)
PATH = [('brk', [(800, 150), (1000, 470), (1200, 470), (1540, 470), (1750, 470), (2090, 480), (2380, 480)]), ('brk2', [(2300, 200), (1700, 210), (1650, 470), (1650, 690), (2000, 690), (2400, 690), (2900, 690)]), ('brk3', [(3300, 690), (3500, 470), (2560, 20), (2900, 150), (3100, 150)]), (None, [(3300, 30), (3700, 30), (4016, 190)])]


def to(p, w, x, y):   # 自機を、面の（x, y）へ 1 f に 6 px まで寄せて留める
    for o in (0xC, 0xE, 0x10, 0x12): p.put(SUIT + o, 0)
    for o, v, c in ((0x16, x, 0x89), (0x1A, y, 0x8B)): n = two(w, SUIT + o); p.put(SUIT + o, (n + max(-6, min(6, v - u(w, c) - n))) & 0xFFFF)
    return abs(two(w, SUIT + 0x16) + u(w, 0x89) - x) < 8 and abs(two(w, SUIT + 0x1A) + u(w, 0x8B) - y) < 8


def turret(p):
    last, shots = None, {}
    for f in range(1100):
        w = p.w(); t = p.talk(); p.guard(); to(p, w, *((800, 150) if f < 40 else (1330, 200) if f < 700 else (1310, 244) if f < 850 else (1330, 140)))
        for a in FOES:
            if u(w, a + 0x30) == FLYER: p.put(a + 0x24, 0)
            if u(w, a + 0x30) == GUN and u(w, a):
                now = (two(w, a + 0x1A) + u(w, 0x8B), w[a + 0x37])
                if now != last: last = now; print(f, '砲台の縦 %d 向き %02X' % now)
        for a in SHOTS:
            if u(w, a) and u(w, a) != shots.get(a): print(f, '弾 %04X' % u(w, a), two(w, a + 0x16) + u(w, 0x89), two(w, a + 0x1A) + u(w, 0x8B), round(four(w, a + 0xC), 2), round(four(w, a + 0x10), 2))
            shots[a] = u(w, a)
        if f == 690: open('/tmp/gheng_gun.st', 'wb').write(p.e.save())
        p.step(t or [])


def ruin(p):
    f = 0
    for name, L in PATH:
        for x, y in L:
            for n in range(700):
                w = p.w(); t = p.talk(); p.guard(); there = t is None and to(p, w, x, y)
                for a in FOES:
                    d = u(w, a + 0x30)
                    if u(w, a) and u(w, a + 0x24) and (d == FLYER or name and d in HOLD): p.put(a + 0x24, 0); print(f, '%04X' % d, two(w, a + 0x16) + u(w, 0x89), two(w, a + 0x1A) + u(w, 0x8B), '数', u(w, 0x1CDE), '段', u(w, 0x1CE4))
                p.step(t or []); f += 1
                if n > 40 and there: break
        if name: open(f'/tmp/gheng_{name}.st', 'wb').write(p.e.save())
    for i in range(300):
        w = p.w(); p.guard(); t = p.talk(); n = two(w, SUIT + 0x16) + u(w, 0x89)
        if not u(w, 0x1200): print('扉に入った', i); break
        p.step(t if t is not None else ['LEFT'] if n > 4020 else ['RIGHT'] if n < 4012 else ['DOWN', 'B'] if i % 40 < 6 else ['DOWN'])


if __name__ == '__main__': p = Play('/tmp/gheng_in.st', 'c'); p.save = lambda *a: None; {'turret': turret, 'break': ruin}[sys.argv[1]](p)
