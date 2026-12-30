"""ガンハザード：プラント（デバッグの面 7-1、面 80 の場面 0）
  ghplant.py        入った時の状態 /tmp/ghplant_in.st と、曲が頼まれた時 /tmp/ghplant_曲.st を残す
  ghplant.py deep   首相の所へ行き、段ごとの状態 /tmp/ghplant_段.st と会話の頁 /tmp/ghplant_talk.npy を残す
  ghplant.py fly    段 16 から、右の奥のボスの部屋まで運ぶ（位置を書く）
  ghplant.py duel 段 [f] [減らす耐久]   段の状態から、立ったまま戦って終わりまで通す
  ghplant.py broke  タンク 5 種を壊した状態 /tmp/ghplant_broke.st を残す
  ghplant.py sea    水へ入った状態 /tmp/ghplant_sea.st を残す（水面の縦は $1BB1）"""
import sys
import numpy as np
from ghplay import SUIT, Play, cam, two, u
from gunhazard import STAGES, WRAM, Game


def songs(w, e, had):
    if w[0x1F00] == 0x10 and w[0x1F01] and w[0x1F01] not in had: had.append(w[0x1F01]); open(f'/tmp/ghplant_{w[0x1F01]:02X}.st', 'wb').write(e.save()); print('曲 %02X' % w[0x1F01])


def enter():
    g = Game(); e = g.e; e.load(g.menu); had = []
    for key, n in (('DOWN', 5), ('RIGHT', STAGES.index('7-1'))):
        for _ in range(n): e.tap(key, 4, 6)
    e.tap('START', 6, 0); put = e.data.memory.assign
    for _ in range(400): put(0x7E7599, '|u1', 0); e.step([]); songs(e.ram()[WRAM], e, had)
    open('/tmp/ghplant_in.st', 'wb').write(e.save())


def things(w): return ' '.join('%04X@%d,%d:%d' % (u(w, a + 0x30), two(w, a + 0x16) + cam(w)[0], two(w, a + 0x1A) + cam(w)[1], u(w, a + 0x24)) for a in range(0xE00, 0x1340, 0x40) if u(w, a))


def deep(n=6000):
    had = []; p = Play('/tmp/ghplant_in.st', 'ghplant'); p.save = lambda *a: None; was, t = None, 0
    for f in range(int(n)):
        w = p.w(); now = u(w, 0x1CE4); songs(w, p.e, had)
        if now != was or f % 300 == 0: print(f, '段 %X' % now, cam(w), things(w), flush=True)
        if now != was: was, t = now, f; open(f'/tmp/ghplant_{now:X}.st', 'wb').write(p.e.save())
        p.guard(); p.step(p.talk() or ['RIGHT'])
    p.sheet()


def glide(p, x, y, v=5):   # 位置を書いて、(x, y) へ v px/f で運ぶ
    w = p.w(); c = cam(w); dx, dy = x - c[0] - two(w, SUIT + 0x16), y - c[1] - two(w, SUIT + 0x1A)
    [p.put(SUIT + o, 0) for o in (0xC, 0xE, 0x10, 0x12)]; p.put(SUIT + 0x16, two(w, SUIT + 0x16) + max(-v, min(v, dx)) & 0xFFFF); p.put(SUIT + 0x1A, two(w, SUIT + 0x1A) + max(-v, min(v, dy)) & 0xFFFF)
    return abs(dx) + abs(dy) < 8


def fly(n=4500):
    """段 16（右へ進む所）から、右の奥のボスの部屋まで位置を書いて運ぶ。会話の頁と段ごとの状態を残す"""
    had = []; p = Play('/tmp/ghplant_16.st', 'ghplant2'); p.save = lambda *a: None; was, at = None, [(1100, 60), (2200, 40), (2300, 200), (2700, 200), (3300, 60), (3560, 60), (3700, 150), (3940, 264)]
    for f in range(int(n)):
        w = p.w(); now = u(w, 0x1CE4); songs(w, p.e, had)
        if now != was or f % 200 == 0: print(f, '段 %X' % now, cam(w), things(w)[:400], flush=True)
        if now != was: was = now; open(f'/tmp/ghplant_{now:X}.st', 'wb').write(p.e.save())
        p.guard(); t = p.talk()
        if t is None and at and glide(p, *at[0]): at.pop(0)
        p.step(t or [])
    p.sheet()


def duel(state='2D', n=4500, hit=60):
    """段 state の状態から、立ったまま戦う。60 f ごとに敵の耐久を hit ずつ減らして、終わりまで通す"""
    had = []; p = Play(f'/tmp/ghplant_{state}.st', 'ghplant3'); p.save = lambda *a: None; was = None; seen = set()
    for f in range(int(n)):
        w = p.w(); now = u(w, 0x1CE4); songs(w, p.e, had)
        if now != was or f % 150 == 0: print(f, '段 %X' % now, cam(w), things(w)[:420], flush=True)
        if now != was: was = now; open(f'/tmp/ghplant_{now:X}.st', 'wb').write(p.e.save())
        for a in range(0xE40, 0x1340, 0x40):
            d, h = u(w, a + 0x30), u(w, a + 0x24)
            if u(w, a) and f % 60 == 59 and f > 300 and d not in (0xE000, 0) and 0 < h < 0x7000: p.put(a + 0x24, max(0, h - int(hit)))
        p.guard(); p.step(p.talk() or [])
    p.sheet()


def broke():
    p = Play('/tmp/ghplant_16.st', 'x'); p.save = lambda *a: None; at = [(984, 200), (1112, 90), (1720, 60), (2040, 40), (1944, 100), (1720, 450), (1112, 460), (1048, 460)]; end = 60
    while end:
        w = p.w(); end -= not at
        if at and glide(p, *at[0], 7): at.pop(0)
        for a in range(0xE40, 0x1340, 0x40):
            if u(w, a) and u(w, a + 0x30) == 0xCBA0 and 20 < two(w, a + 0x16) < 236 and 20 < two(w, a + 0x1A) < 200 and 0 < u(w, a + 0x24) < 0x7000: p.put(a + 0x24, 0)
        p.guard(); p.step(p.talk() or [])
    open('/tmp/ghplant_broke.st', 'wb').write(p.e.save())


def sea():
    p = Play('/tmp/ghplant_16.st', 'x'); p.save = lambda *a: None; at = [(1100, 60), (1300, 100), (1300, 620)]; n = 60
    while n:
        n -= not at
        if at and glide(p, *at[0]): at.pop(0)
        p.guard(); p.step(p.talk() or [])
    w = p.w(); print('水面の縦', u(w, 0x1BB1)); open('/tmp/ghplant_sea.st', 'wb').write(p.e.save())


if __name__ == '__main__': {'deep': deep, 'fly': fly, 'duel': duel, 'broke': broke, 'sea': sea}.get(''.join(sys.argv[1:2]), enter)(*sys.argv[2:])
