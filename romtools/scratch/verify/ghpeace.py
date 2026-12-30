"""ガンハザード：和平会議場（デバッグの面 6-7、面 74 の場面 0）
  ghpeace.py        入った時の状態 /tmp/ghpeace_in.st と、曲が頼まれた時 /tmp/ghpeace_曲.st を残す
  ghpeace.py deep   首相の所へ行き、段ごとの状態 /tmp/ghpeace_段.st と会話の頁 /tmp/ghpeace_talk.npy を残す"""
import sys
import numpy as np
from ghplay import SUIT, Play, cam, two, u
from gunhazard import STAGES, WRAM, Game


def songs(w, e, had):
    if w[0x1F00] == 0x10 and w[0x1F01] and w[0x1F01] not in had: had.append(w[0x1F01]); open(f'/tmp/ghpeace_{w[0x1F01]:02X}.st', 'wb').write(e.save()); print('曲 %02X' % w[0x1F01])


def enter():
    g = Game(); e = g.e; e.load(g.menu); had = []
    for key, n in (('DOWN', 5), ('RIGHT', STAGES.index('6-7'))):
        for _ in range(n): e.tap(key, 4, 6)
    e.tap('START', 6, 0); put = e.data.memory.assign
    for _ in range(400): put(0x7E7599, '|u1', 0); e.step([]); songs(e.ram()[WRAM], e, had)
    open('/tmp/ghpeace_in.st', 'wb').write(e.save())


def things(w): return ' '.join('%04X@%d,%d:%d' % (u(w, a + 0x30), two(w, a + 0x16) + cam(w)[0], two(w, a + 0x1A) + cam(w)[1], u(w, a + 0x24)) for a in range(0xE00, 0x1340, 0x40) if u(w, a))


def deep(n=6000):
    had = []; p = Play('/tmp/ghpeace_in.st', 'ghpeace'); p.save = lambda *a: None; was, t = None, 0
    for f in range(int(n)):
        w = p.w(); now = u(w, 0x1CE4); songs(w, p.e, had)
        if now != was or f % 300 == 0: print(f, '段 %X' % now, cam(w), things(w), flush=True)
        if now != was: was, t = now, f; open(f'/tmp/ghpeace_{now:X}.st', 'wb').write(p.e.save())
        p.guard(); p.step(p.talk() or (['RIGHT'] if now < 5 else []))
    p.sheet()


def on(n=4200):
    """段 9（機体へ戻る所）から左へ歩いて乗り、将軍を倒して終わりまで。乗った所を /tmp/ghpeace_on.st に残す"""
    had = []; p = Play('/tmp/ghpeace_9.st', 'ghpeace2'); p.save = lambda *a: None; was, rode = None, 0
    for f in range(int(n)):
        w = p.w(); now = u(w, 0x1CE4); songs(w, p.e, had); man = None
        if now != was or f % 300 == 0: print(f, '段 %X' % now, cam(w), things(w), flush=True)
        if now != was and was is not None: open(f'/tmp/ghpeace_{now:X}.st', 'wb').write(p.e.save())
        was = now
        for a in range(0xE00, 0x1340, 0x40):
            if u(w, a) and u(w, a + 0x30) == 0xEB9C: p.put(a + 0x24, 600); man = a
            if u(w, a) and u(w, a + 0x30) == 0xBC85 and rode and f - rode == 500: p.put(a + 0x24, 0)
        if not man and not rode and f > 600: rode = f; open('/tmp/ghpeace_on.st', 'wb').write(p.e.save())
        p.guard(); p.step(p.talk() or (['LEFT'] if man and f > 420 else []))
    p.sheet()


def fight(n=1500):
    """将軍の動き：4 f おきに、脚本の番地・横・縦・絵・体の状態（枠の ＋34）"""
    p = Play('/tmp/ghpeace_on.st', 'ghpeace_fight'); p.save = lambda *a: None
    for f in range(int(n)):
        w = p.w(); c = cam(w); b = next((a for a in range(0xE40, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == 0xBC85), 0)
        if b:
            if f % 4 == 0: print(f, '%04X' % u(w, b + 0x3A), two(w, b + 0x16) + c[0], two(w, b + 0x1A) + c[1], '%04X %04X' % (u(w, b + 8), u(w, b + 0x34)), '残り', two(w, b + 0x24))
            p.put(b + 0x24, 8000)
        p.guard(); p.step(p.talk() or (['LEFT'] if f // 200 % 2 else ['RIGHT']))


if __name__ == '__main__': {'deep': deep, 'on': on, 'fight': fight}.get(''.join(sys.argv[1:2]), enter)(*sys.argv[2:])
