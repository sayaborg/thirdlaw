"""ガンハザード：ナヴァル要塞の中（デバッグの面 4-5・4-5B・4-5C）の始めの状態を作る：ghcore.py 面（状態が無ければ作って終わるので、もう一度動かす）、または ghcore.py route（3 つの始めの状態から、絵と動きを測る所の状態を作る：broke 台地の通気口とタンクを壊した後、gun 粒子砲の前、gunbroke 壊した後、boss 出口の会話の後）
面を読みこむ間に頼まれる曲と、始まりの枠・置き場を出す。状態を /tmp/ghcore_<面>.st、曲ごとの状態を /tmp/ghcore_<面>_<曲>.st に残す"""
import os, sys
from ghdura import posts
from ghgale import lift
from ghplay import SUIT, Play, cam, two, u
from gunhazard import WRAM, Game

SHIFT = {'4-5B': (1376, 1104)}   # 4-5B は、物の位置にこれを足すと地図の px になる
slots = lambda p, *d: [a for a in range(0xE80, 0x1340, 0x40) if u(p.w(), a) and u(p.w(), a + 0x30) in d]
view = lambda p: [(v ^ 0x8000) - 0x8000 for v in cam(p.w())]


def fly(p, x, y, n, pace=3, talk=True):
    """物の位置で横 x・縦 y へ、pace px／f で自機を運ぶ（n f まで）。湧く敵は消す。1 f ごとに返す"""
    for f in range(n):
        w = p.w(); c = view(p); m = c[0] + two(w, SUIT + 0x16), c[1] + two(w, SUIT + 0x1A); p.guard(); lift(p, m[0] + max(-pace, min(pace, x - m[0])), m[1] + max(-pace, min(pace, y - m[1])))
        for a in slots(p, 0xB506, 0xAFCE): p.put(a + 0x24, 0); p.put(a + 0x1A, 65000)
        t = p.talk() if talk else None; p.step(t if t is not None else ['A'] if f % 12 < 3 else []); yield f


def route():
    p = Play('/tmp/ghcore_4-5.st', 'ghcore')
    for x, y in ((1550, 250), (2136, 120), (2360, 380), (2540, 440), (2900, 130)):
        for _ in fly(p, x, y, 500, 7): pass
        for a in slots(p, 0xCBA0): p.put(a + 0x24, 0)
        for _ in fly(p, x, y, 120): pass
    p.save('broke'); X, Y = SHIFT['4-5B']; p.e.load(open('/tmp/ghcore_4-5B.st', 'rb').read()); p.e.step([])
    for _ in range(760): p.guard(); p.step(p.talk() or [])   # 会話と、粒子砲の 1 度きりの光線
    for _ in fly(p, 700 - X, 200 - Y, 900): pass
    p.save('gun'); p.put(slots(p, 0xCEAA)[0] + 0x24, 0)
    for _ in fly(p, 1000 - X, 200 - Y, 700): pass
    p.save('gunbroke'); p.name = 'ghcoreB'; p.sheet(); p.name = 'ghcore'; p.e.load(open('/tmp/ghcore_4-5C.st', 'rb').read()); p.e.step([]); f = 0; p.pages = []
    while f < 400 or f < 3300 and view(p)[1] == -113: p.guard(); p.step(p.talk() or []); f += 1
    for _ in range(20): p.step([])
    p.save('boss'); p.sheet(); print('会話の頁', len(p.pages), '会話の終わり', f)


def maze():
    """route の後：台地の右の通気口（横 2929・縦 209）を壊し、上に立って下＋ジャンプで中へ入る。入った先が迷路の本来の始まり（/tmp/ghcore_maze.st）"""
    p = Play('/tmp/ghcore_broke.st', 'ghcore')
    for _ in range(300):
        for a in slots(p, 0xCBA0): p.put(a + 0x24, 0)
        p.guard(); lift(p, 2929, 150); p.step(p.talk() or [])
    for f in range(60): p.guard(); p.step(['DOWN', 'B'] if f > 40 else [])
    for _ in range(900): p.guard(); p.step(p.talk() or [])
    p.save('maze'); print('場面', u(p.w(), 0x1BA9) & 255, '画面', view(p))


def edge():
    """route の後：出口で右・左を押し続け、自機の画面の横の限りを出す"""
    p = Play('/tmp/ghcore_boss.st', 'ghcore')
    for k in ('RIGHT', 'LEFT'):
        for _ in range(200): p.guard(); p.step([k])
        print(k, two(p.w(), SUIT + 0x16))


if __name__ == '__main__':
    if sys.argv[1:] in (['maze'], ['edge']): globals()[sys.argv[1]](); sys.exit()
    if sys.argv[1:] == ['route']: route(); sys.exit()
    stage = sys.argv[1]; at = f'/tmp/ghcore_{stage}.st'
    if not os.path.exists(at):
        g = Game(); e = g.e; step, seen = e.step, set()
        def watch(keys):
            step(keys); w = e.ram()[WRAM]; k = '%02X' % w[0x1F01]
            if w[0x1F00] == 0x10 and w[0x1F01] and k not in seen: seen.add(k); open(f'/tmp/ghcore_{stage}_{k}.st', 'wb').write(e.save()); print('曲', k)
        e.step = watch; g.start(0, stage, marks=0xFF, wait=400); open(at, 'wb').write(e.save()); sys.exit()
    p = Play(at, 'ghcore_' + stage); w = p.w(); print('場面', u(w, 0x1BA9) & 255, '段', u(w, 0x1CE4), '画面', cam(w), '自機', [u(w, 0xE16), u(w, 0xE1A)])
    for a in range(0xE00, 0x1340, 0x40):
        if u(w, a): print(hex(a), '係 %04X 定義 %04X' % (u(w, a), u(w, a + 0x30)), '横', u(w, a + 0x16), '縦', u(w, a + 0x1A), '耐久', u(w, a + 0x24))
    posts(p, stage)
