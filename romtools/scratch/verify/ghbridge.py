"""面 10-3（センチネルの機内）を測る。先に ghstage.py start 10-3 sen3
  /tmp/venv/bin/python romtools/scratch/verify/ghbridge.py 状態 f [倒す] 横,縦 [横,縦…]  → 最後の点に「,扉」を付けると、そこで下とジャンプを押して扉に入る（面の扉は 横 1168・縦 80 と、場面 1 の 横 3050・縦 400）。自機を面の点へ順に運び（最後の点に留まる。画面の外へは出さない）、面の段（主記憶 $1CE4）が変わるたびに、画面の位置・いる物を並べ、状態 /tmp/ghbri_<段>.st と画面 /tmp/ghbri_<段>.png を残す。「倒す」と書くと、段が変わらないまま 400 f たつごとに、いる敵を倒す"""
import sys
sys.path[:0] = [__file__.rsplit('/', 1)[0], __file__.rsplit('/', 3)[0]]
from ghplay import Play, two, u, SUIT
from ghengine import to
from ghstage import slots, BY


def main(st, last, *path):
    kill = path[0] == '倒す'; door = path[-1].endswith(',扉'); path = [tuple(map(int, q.split(',')[:2])) for q in path[kill:]]; p = Play(st, 'c'); p.save = lambda *a: None; now = age = None; k = 0; had = -1
    for f in range(int(last)):
        w = p.w(); at = (w[0x1BA9], u(w, 0x1CE4)); see = lambda: ' '.join(f'{u(w, a + 0x30):04X}/{u(w, a + 0x3A):04X}@{two(w, a + 0x16) + u(w, 0x89)},{two(w, a + 0x1A) + u(w, 0x8B)}:{u(w, a + 0x24)}' for a in slots(w))
        if at != now or f % 600 == 0: print(f, '場面 %d 段 %d' % at, '図', u(w, 0x89), u(w, 0x8B), '自機', two(w, SUIT + 0x16) + u(w, 0x89), two(w, SUIT + 0x1A) + u(w, 0x8B), '曲 %02X' % w[0x1F01], see()[:420], flush=True)
        if at != now: now = at; age = 0; open('/tmp/ghbri_%d_%d.st' % at, 'wb').write(p.e.save()); p.e.shot('/tmp/ghbri_%d_%d.png' % at)
        t = p.talk(); p.guard()
        if path and not t and u(w, SUIT) and not (door and k == len(path) - 1 and age > 200): x, y = path[k]; c = u(w, 0x89), u(w, 0x8B); q = max(c[0] + 16, min(c[0] + 240, x)), max(c[1] + 24, min(c[1] + 200, y)); k += to(p, w, *q) and q == (x, y) and k < len(path) - 1; age += 1
        if not u(w, SUIT) and door: door, path = 0, None
        if kill and age and age % 400 == 0:
            for a in slots(w):
                if u(w, a + 0x30) not in BY and u(w, a + 0x24): p.put(a + 0x24, 0)
        p.step(t or (['DOWN', 'B'] if door and k == len(path) - 1 and age > 200 and f % 40 < 8 else []))
    p.e.shot('/tmp/ghbri_end.png'); open('/tmp/ghbri_end.st', 'wb').write(p.e.save())


if __name__ == '__main__': main(*sys.argv[1:])
