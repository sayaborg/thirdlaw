"""ガンハザード 面 8-3（遺跡のゲリラの基地。グラントとの 2 度目の戦い）：遺跡を右へ登り、グラントと戦い、アニタの会話と爆撃の終わりまで
  /tmp/venv/bin/python romtools/scratch/verify/ghruins.py start → デバッグ画面から始めた状態 /tmp/ghruins_in.st
  /tmp/venv/bin/python romtools/scratch/verify/ghruins.py go [始める段] [f]  → 段ごとの状態を /tmp/ghruins_<段>.st、会話の頁を /tmp/ghruins_talk.npy に残す"""
import sys
sys.path[:0] = [__file__.rsplit('/', 1)[0], __file__.rsplit('/', 3)[0]]
from ghplant import glide, songs, things
from ghplay import SUIT, Play, cam, two, u
from gunhazard import Game


def start(): g = Game(); g.start(3, '8-3'); open('/tmp/ghruins_in.st', 'wb').write(g.at)


def go(at='in', n=5000):
    p = Play(f'/tmp/ghruins_{at}.st', 'ghruins'); p.save = lambda *a: None; had = []; was = None; t0 = 0
    for f in range(int(n)):
        w = p.w(); now = u(w, 0x1CE4); songs(w, p.e, had)
        if now != was or f % 300 == 0: print(f, '段', now, cam(w), things(w)[:420], 'アニタ', two(w, 0x196) + cam(w)[0], flush=True)
        if now != was: open(f'/tmp/ghruins_{now}.st', 'wb').write(p.e.save()); was = now; t0 = f
        t = p.talk(); p.guard()
        if t is None and now < 5: glide(p, 4220 if now > 2 else 3900, 300, 8)
        for a in range(0xE80, 0x1240, 0x40):   # グラントは、段 5 で 240 f 戦ってから、退く耐久（0x300 未満）にする。戦い始めにすぐ減らすと、会話が進まなくなる
            if now == 5 and f - t0 > 240 and u(w, a) and two(w, a + 0x24) > 0x2F0: p.put(a + 0x24, 0x2F0)
        p.step(t if t is not None else [])
    p.sheet()


if __name__ == '__main__': {'start': start, 'go': go}[sys.argv[1]](*sys.argv[2:])
