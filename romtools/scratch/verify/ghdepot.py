"""ガンハザード 面 8-4（遺跡の下の兵器工場）：遺跡を右へ進み、輸送艦の離陸を見て、傭兵の会話を聞き、見つかって戦うまで
  /tmp/venv/bin/python romtools/scratch/verify/ghdepot.py start → デバッグ画面から始めた状態 /tmp/ghdepot_in.st
  /tmp/venv/bin/python romtools/scratch/verify/ghdepot.py go [始める段] [f]  → 段ごとの状態を /tmp/ghdepot_<段>.st に残す"""
import sys
sys.path[:0] = [__file__.rsplit('/', 1)[0], __file__.rsplit('/', 3)[0]]
from ghplant import glide, songs, things
from ghplay import Play, cam, u
from gunhazard import Game


def start(): g = Game(); g.start(3, '8-4'); open('/tmp/ghdepot_in.st', 'wb').write(g.at)


def go(at='in', n=3600):
    p = Play(f'/tmp/ghdepot_{at}.st', 'ghdepot'); p.save = lambda *a: None; had = []; was = None
    for f in range(int(n)):
        w = p.w(); now = u(w, 0x1CE4); songs(w, p.e, had)
        if now != was or f % 200 == 0: print(f, '段', now, cam(w), things(w)[:420], '残りの点', u(w, 0x1C0A), flush=True)
        if now != was: open(f'/tmp/ghdepot_{now}.st', 'wb').write(p.e.save()); was = now
        t = p.talk(); p.guard()
        if t is None and f > 200: glide(p, 4400, 200 if now < 1 else 430, 6)
        p.step(t if t is not None else [])


if __name__ == '__main__': {'start': start, 'go': go}[sys.argv[1]](*sys.argv[2:])
