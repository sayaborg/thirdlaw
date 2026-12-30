"""面 9-5 の空中戦艦を測る。先に ghstage.py start 9-5 brio
  /tmp/venv/bin/python romtools/scratch/verify/ghrio.py states  → 会話を送って進め、艦の横を通る所の状態 /tmp/ghbrio_meet・pass・nose.st を残す
  /tmp/venv/bin/python romtools/scratch/verify/ghrio.py guns    → 自機を回らせて、砲塔の回る速さと、撃つ所・弾の速さを並べる
  /tmp/venv/bin/python romtools/scratch/verify/ghrio.py sink    → 本体の耐久を 0 にして、面が終わるまでの段と f を並べる"""
import collections
import math
import sys
sys.path[:0] = [__file__.rsplit('/', 1)[0], __file__.rsplit('/', 3)[0]]
from ghplay import Play, two, four, u, SUIT

SHIP, GUNS, CORE, OTHERS = 0x1180, (0x10C0, 0x1100, 0x1140), 0x24, (0xBB33, 0xC202)   # 艦の枠・砲塔の枠・耐久の欄・先に消す敵（可変機とジェノス）


def clean(p, w): [p.put(a, 0) for a in range(0xE40, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) in OTHERS]


def hang(p, w, x, y):   # 自機を画面の（x, y）へ寄せて留める
    for o, v in ((0x16, x), (0x1A, y)): p.put(SUIT + o, (two(w, SUIT + o) + max(-4, min(4, v - two(w, SUIT + o)))) & 0xFFFF)
    for o in (0xC, 0xE, 0x10, 0x12): p.put(SUIT + o, 0)


def shots(p, w, old):
    for b in range(0x640, 0xE00, 0x40):
        c = u(w, b)
        if c == 0xDDE2 and old.get(b) != c: yield b, min(GUNS, key=lambda g: abs(two(w, b + 0x16) - two(w, g + 0x16)) + abs(two(w, b + 0x1A) - two(w, g + 0x1A)))
        old[b] = c


if __name__ == '__main__':
    mode = sys.argv[1]; p = Play('/tmp/ghbrio_%s.st' % ('in' if mode == 'states' else 'pass'), 'c'); p.save = lambda *a: None; turn, old, was = [], {}, None
    for f in range({'states': 901, 'guns': 700, 'sink': 420}[mode]):
        w = p.w(); p.guard()
        if mode == 'states':
            hang(p, w, 90, 120)
            if f in (230, 860, 900): open('/tmp/ghbrio_%s.st' % {230: 'meet', 860: 'pass', 900: 'nose'}[f], 'wb').write(p.e.save())
        else: clean(p, w)
        if mode == 'guns':
            x, y = 128 + int(100 * math.sin(f / 60)), 100 + int(60 * math.cos(f / 60)); p.put(SUIT + 0x16, x); p.put(SUIT + 0x1A, y); hang(p, p.w(), x, y); a = u(w, GUNS[0] + 0x36)
            if was is not None: turn.append((((a - was + 0x8000) & 0xFFFF) - 0x8000) / 256)
            was = a
            for b, g in shots(p, w, old): print(f, '砲塔 %X' % g, '銃口', two(w, b + 0x16) - two(w, g + 0x16), two(w, b + 0x1A) - two(w, g + 0x1A), '速さ', round(four(w, b + 0xC), 2), round(four(w, b + 0x10), 2), '向き', u(w, g + 0x36) >> 8)
        if mode == 'sink':
            hang(p, w, 120, 120)
            if f == 60: p.put(SHIP + CORE, 0)
            q = u(w, 0x1CE4)
            if q != was: print(f, '段', q, '艦の縦', two(w, SHIP + 0x1A) + two(w, 0x8B)); was = q
        p.step(p.talk() or [])
    if turn: print('回る速さ（1 周 256）', collections.Counter(round(x, 2) for x in turn).most_common(4))
