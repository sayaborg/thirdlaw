"""面 1-3 のタッドポール：爆弾の間・飛ぶ時間・引き上げを測る（係は C1:7F6D〜8056。docs/GUNHAZARD.md）。
  python3 romtools/scratch/verify/ghtad.py go    … 面の終わりまで進め、戦いの間の状態を /tmp/ghtad.st に残す（2 分ほど）
  python3 romtools/scratch/verify/ghtad.py       … その状態から、係の番地が変わる所と、爆弾の間（f）・爆発の箱を出す"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..', '..')]
import gunhazard as H
from ghplay import WRAM, two, u
from gunhazard_map import cam

g = H.Game(); e = g.e; put = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF); SHIP = 0xF40


def go():
    e.load(g.menu)
    for key, n in (('DOWN', 5), ('RIGHT', H.STAGES.index('1-3'))):
        for _ in range(n): e.tap(key, 4, 6)
    for f in range(430): e.step(['START'] if f < 6 else [])
    for f in range(5200):   # 地形に触れないように持ち上げて運ぶ
        w = e.ram()[WRAM]; put(0xE24, u(w, 0xE3E)); ph = u(w, 0x1CE4)
        if u(w, SHIP) == 0x7FE4: break
        if cam(w)[0] < 3500 and ph < 3 and f > 60 and two(w, 0xE16) > 60:
            put(0xE1A, min(60, two(w, 0xE1A))); put(0xE12, 0); put(0xE10, 0); put(0xE16, min(200, two(w, 0xE16) + 5))
        e.step((['A'] if f % 16 < 4 else []) + ['RIGHT'])
    open('/tmp/ghtad.st', 'wb').write(e.save())


def see():
    e.load(open('/tmp/ghtad.st', 'rb').read()); last, drops, was = None, [], None
    for f in range(4200):
        w = e.ram()[WRAM]; put(0xE24, u(w, 0xE3E)); st = u(w, SHIP)
        if st == 0: break
        for a in range(0x2C0, 0x2C0 + 0x18 * 0x30, 0x30):   # 傷の続く爆発（係 $C1:A1C7）の箱：左・幅・上・高さ（1 バイトの板の後ろに 2 バイトずつ）
            if u(w, a) == 0xA1C7 and u(w, a + 0x1C) == 0x2F: b = u(w, a + 0x20); box = [int.from_bytes((w if b < 0x2000 else H.data[0x20000:])[b + q:][:2], 'little', signed=True) for q in (1, 3, 5, 7)]; print(f, '爆発の箱', box, '1 回の傷', u(w, a + 0x24)) if box != was else None; was = box
        if st != last:
            if st == 0x8001: drops.append(f)
            else: print(f, hex(st), '所', two(w, SHIP + 0x16), two(w, SHIP + 0x1A), '残り', two(w, SHIP + 0x1C))
            last = st
        e.step(['A'] if f % 16 < 4 and st not in (0x7FE4, 0x8001) else [])
    print('爆弾の間', [b - a for a, b in zip(drops, drops[1:])])


go() if sys.argv[1:] == ['go'] else see()
