"""ガンハザード：砂漠を走る陸上戦艦ガレオン（デバッグの面 4-3）を通す：ghgale.py（引数無し。始めの状態 /tmp/ghgale_in.st が無ければ作って終わるので、もう一度動かす）
外の甲板のハッチを壊して中へ入り、置き場・出入口・段を書く。状態を /tmp/ghgale_*.st に残す"""
import os, sys
from ghdura import posts
from ghhorn import Walk, idle, leave
from ghplay import SUIT, Play, cam, two, u
from gunhazard import WRAM, Game

IN = '/tmp/ghgale_in.st'; HATCH = (2216, 440)


def note(p, name): p.save(name); w = p.w(); print(name, p.f, '場面', u(w, 0x1BA9) & 255, '段', u(w, 0x1CE4), '画面', cam(w), '自機', Walk(p).me()); posts(p, name)


def lift(p, x, y):
    """位置を書いて、横 x・縦 y（体の中心）の足場の上へ置く。画面は毎フレーム 1 px ずつ右へ送られるので、段を登る間に過ぎてしまう"""
    c = cam(p.w()); p.put(SUIT + 0x16, x - c[0]); p.put(SUIT + 0x1A, y - c[1] & 0xFFFF); [p.put(SUIT + o, 0) for o in (0xC, 0xE, 0x10, 0x12)]


def songs():
    """面を読みこむ間に曲を頼んだ所の状態を /tmp/ghgale_<曲>.st に残す（gunhazard_song.py が録る）。外 03・B 3C・D 44。監房は 4B で始まり、ルヴェンと話すと 44"""
    g = Game()
    for stage, came in (('4-3', 0), ('4-3B', 0), ('4-3D', 0)):
        e = g.e; step, seen = e.step, set()
        def watch(keys):
            step(keys); w = e.ram()[WRAM]; k = '%02X' % w[0x1F01]
            if w[0x1F00] == 0x10 and w[0x1F01] and k not in seen: seen.add(k); open(f'/tmp/ghgale_{k}.st', 'wb').write(e.save()); print(stage, k)
        e.step = watch; g.start(0, stage, marks=0xFF, came=came, wait=400); e.step = step


if __name__ == '__main__':
    if sys.argv[1:] == ['songs']: songs(); sys.exit()
    if not os.path.exists(IN): g = Game(); g.start(0, '4-3', marks=0xFF, wait=540); open(IN, 'wb').write(g.e.save()); sys.exit()
    p = Play(IN, 'ghgale'); idle(p, 700); note(p, 'yard')
    
    while cam(p.w())[0] < 2130: p.guard(); idle(p, 10)
    s = Walk(p, False)
    for y in range(640, 410, -6): p.guard(); lift(p, 2342, y); p.step([]); p.step([])   # 画面の縦が付いて来るだけの速さで
    for x in range(2342, 2256, -6): p.guard(); lift(p, x, 412); p.step([])
    idle(p, 60); print('甲板', s.me(), cam(p.w())); p.save('up'); idle(p, 30); p.save('deck')
    slot = lambda: next((a for a in range(0xE80, 0x1340, 0x40) if u(p.w(), a) and u(p.w(), a + 0x30) == 0xCBBE), None)
    a = slot(); print('ハッチの枠', a and hex(a), a and two(p.w(), a + 0x24))
    if a: p.put(a + 0x24, 1)
    for f in range(400): s.tick((['DOWN'] if f % 60 < 30 else []) + ['Y'] * (f % 14 < 7))
    a = slot(); print('撃った後', a and two(p.w(), a + 0x24), s.me()); p.save('open')
    s.go(2216, 420, 3); idle(p, 40); leave(p); idle(p, 500); note(p, 'room'); p.sheet()
