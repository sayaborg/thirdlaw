"""ガンハザード：無人の揚陸艇（デバッグの面 7-6、面の表 85）。艇（定義 CF25、係 $C1:85B5）が横 X まで進むと段が進む
  ghsea.py                                入った時の状態 /tmp/ghsea_s0.st を残す
  ghsea.py run f 状態 核へ与える傷        艇の後ろ寄りに自機を乗せたまま f 進め、400 f ごとの状態 /tmp/ghsea_<状態>_<f>.st と会話の頁を残す
  ghsea.py hull 状態 縦 出力.png          艇に沿って自機を動かし、画面に出た所だけを集めて、BG1 の艇の絵をつなぐ（縦を替えて 2 回とり、重ねる）
  ghsea.py sky 状態                       上空の艦隊の係（$C1:8956）が替わるたびに状態 /tmp/ghsea_sky_<係>.st を残し、光線の先の横を書く
  ghsea.py deck 状態                      艇のまん中からの横を替えて自機を落とし、乗れる幅と高さを見る"""
import sys
import numpy as np
from PIL import Image
from ghplay import SUIT, Play, two, u
import bg
from gunhazard import STAGES, WRAM, Game
from ghplant import songs

slots = lambda w, ok: [a for a in range(0xE40, 0x1340, 0x40) if u(w, a) and ok(a)]
craft = lambda w: next(iter(slots(w, lambda a: u(w, a + 0x30) == 0xCF25)), None)
at = lambda w, a: (two(w, a + 0x16) + u(w, 0x89), two(w, a + 0x1A) + u(w, 0x8B))
state = lambda n: f'/tmp/ghsea_{n}.st'


def carry(p, x, y=None, v=7):
    """自機を、世界の横 x（と縦 y）へ、1 f に v px まで動かす"""
    w = p.w(); was = at(w, SUIT); p.put(SUIT + 0x16, (two(w, SUIT + 0x16) + max(-v, min(v, int(x) - was[0]))) & 0xFFFF)
    if y is not None: [p.put(SUIT + o, 0) for o in (0xC, 0xE, 0x10, 0x12)]; p.put(SUIT + 0x1A, (two(w, SUIT + 0x1A) + max(-v, min(v, int(y) - was[1]))) & 0xFFFF)


def enter():
    g = Game(); e = g.e; e.load(g.menu)
    for key, n in (('DOWN', 5), ('RIGHT', STAGES.index('7-6'))):
        for _ in range(n): e.tap(key, 4, 6)
    e.tap('START', 6, 0); had = []
    for _ in range(420): e.step([]); songs(e.ram()[WRAM], e, had)
    open(state('s0'), 'wb').write(e.save())


def run(n, name, hit=0):
    p = Play(state(name), 'ghsea'); p.save = lambda *a: None
    for f in range(int(n)):
        w = p.w(); t = p.talk(); c = craft(w)
        if f % 200 == 0: print(f, '段 %X' % u(w, 0x1CE4), '左上', (u(w, 0x89), u(w, 0x8B)), '艇', c and at(w, c), ' '.join('%04X@%d,%d:%d' % (u(w, a + 0x30), *at(w, a), u(w, a + 0x24)) for a in slots(w, lambda a: True))[:300], flush=True)
        if f and f % 400 == 0: open(state(f'{name}_{f}'), 'wb').write(p.e.save())
        if t is None and c: carry(p, at(w, c)[0] - 60)
        if int(hit) and f % 40 == 39: [p.put(a + 0x24, max(0, u(w, a + 0x24) - int(hit))) for a in slots(w, lambda a: u(w, a + 0x30) == 0xCF4B)]
        p.guard(); p.step(t or [])
    if p.pages: p.sheet()


def hull(name, high, out):
    p = Play(state(name), 'ghsea'); p.save = lambda *a: None; H = np.zeros((256, 480, 4), np.uint8)   # 絵の横 0 は、艇のまん中の 228 px 左
    for f in range(900):
        w = p.w(); X = at(w, craft(w))[0]; t = p.talk()
        if t is None: carry(p, X - 330 + 660 * min(1, max(0, f - 150) / 600), high)
        if f > 220 and f % 20 == 19:
            im, _, r = bg.bgmap(p.e.save(), 0, 4)[:3]; h, v = [(q & 0xFFFF ^ 0x8000) - 0x8000 for q in (r['h'], r['v'])]; rows = np.arange(max(0, v + 8), min(256, v + 216))
            for c in range(8, 248):
                if 0 <= h + c + 20 < 480: H[rows, h + c + 20] = im[rows, (h + c) % 256]
        p.guard(); p.step(t or [])
    Image.fromarray(H).save(out)


def sky(name):
    p = Play(state(name), 'ghsea'); p.save = lambda *a: None; was = None
    for f in range(1700):
        w = p.w(); a = slots(w, lambda a: 0x8956 <= u(w, a) < 0x89F6)
        if a and (u(w, a[0]), u(w, a[0] + 8)) != was: was = u(w, a[0]), u(w, a[0] + 8); print(f, '係 %X 絵 %X' % was, at(w, a[0]), '光線の始めと終わり', u(w, a[0] + 0x1E), u(w, a[0] + 0x3E), flush=True); open(state('sky_%X_%X' % was), 'wb').write(p.e.save())
        p.guard(); p.step(p.talk() or [])


def deck(name):
    s0 = open(state(name), 'rb').read(); p = Play(state(name), 'ghsea')
    for off in range(-210, 211, 15):
        p.e.load(s0)
        for f in range(75): X = at(p.w(), craft(p.w()))[0]; carry(p, X + off, 330 if f < 20 else None, 40); p.guard(); p.step(p.talk() or [])
        print(off, at(p.w(), SUIT)[1], flush=True)


if __name__ == '__main__': {'run': run, 'hull': hull, 'sky': sky, 'deck': deck}.get(''.join(sys.argv[1:2]), enter)(*sys.argv[2:])
