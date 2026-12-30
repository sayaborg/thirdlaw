"""ガンハザード 面 8-2（クスコ村。グラントとの戦い）：村を右へ進み、グラントと戦い、駆けこむ子供たちとアニタの会話まで
  /tmp/venv/bin/python romtools/scratch/verify/ghvillage.py start → デバッグ画面から始めた状態 /tmp/ghvillage_in.st
  /tmp/venv/bin/python romtools/scratch/verify/ghvillage.py go [始める段] [f]  → 段ごとの状態を /tmp/ghvillage_<段>.st、会話の頁を /tmp/ghvillage_talk.npy に残す"""
import sys
sys.path[:0] = [__file__.rsplit('/', 1)[0], __file__.rsplit('/', 3)[0]]
from ghplant import glide, songs, things
from ghplay import SUIT, Play, cam, two, u
from gunhazard import Game


def start(): g = Game(); g.start(3, '8-2'); open('/tmp/ghvillage_in.st', 'wb').write(g.at)


def go(at='in', n=4000):
    p = Play(f'/tmp/ghvillage_{at}.st', 'ghvillage'); p.save = lambda *a: None; had = []; was = None
    for f in range(int(n)):
        w = p.w(); now = u(w, 0x1CE4); c = cam(w); songs(w, p.e, had)
        if now != was or f % 300 == 0: print(f, '段', now, c, things(w)[:420], '残りの点', u(w, 0x1C0A), flush=True)
        if now != was: open(f'/tmp/ghvillage_{now}.st', 'wb').write(p.e.save()); was = now
        t = p.talk(); p.guard()
        if t is None and now < 4: glide(p, 4040, 300 if c[0] < 3700 else 400, 8)
        for a in range(0xE80, 0x1240, 0x40):   # グラントは、段 11 で耐久を使い切った事にする
            if u(w, a) and two(w, a + 0x24) > 1 and (f % 300 > 280 and now in (4, 11)): p.put(a + 0x24, 0)
        p.step(t if t is not None else ['Y'] if f % 40 < 3 and now in (4, 11) else [])
    p.sheet()


if __name__ == '__main__': {'start': start, 'go': go}[sys.argv[1]](*sys.argv[2:])
