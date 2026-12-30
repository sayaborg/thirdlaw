"""ガンハザード 面 8-5：逃げる輸送機の追跡（護衛 → ナイトゴーント → 砲台 3 門 → ホセの脱出艇・ジェノス・近衛隊長）
  /tmp/venv/bin/python romtools/scratch/verify/ghchase.py start  → 面を始め、/tmp/ghchase_in.st と始めの曲の状態を残す
  /tmp/venv/bin/python romtools/scratch/verify/ghchase.py go /tmp/ghchase_in.st  → 敵の耐久を順に 0 にして終わりまで進める。段と画面の位置と敵を並べ、段ごとの状態 /tmp/ghchase_<段>.st と、曲の始まりの状態 /tmp/ghchase_song<番号>.st を残す
  /tmp/venv/bin/python romtools/scratch/verify/ghchase.py beat 定義 状態 f [横 縦]  → その定義の敵の、命令ごとの f・横・速さ。横 縦（画面）を渡すと自機をそこに留め、受けた傷と、敵の撃った弾の速さも並べる
  /tmp/venv/bin/python romtools/scratch/verify/ghchase.py edge 状態  → 上下左右に押し続けて、自機が行ける画面の端を見る
  gunhazard_stage.py chase が読む状態は 10・36・45、gunhazard_song.py が読む状態は song16・song49"""
import sys
sys.path[:0] = [__file__.rsplit('/', 1)[0], __file__.rsplit('/', 3)[0]]
from gunhazard import WRAM, Game
from ghplay import Play, two, four, u, SUIT

BY = (0xD8A2, 0xC202, 0xC308, 0xE000, 0xE6A5)   # 倒さない物：脱出艇、ジェノス、近衛隊長、爆発
slots = lambda w, a0=0xE40: (a for a in range(a0, 0x1340, 0x40) if a != SUIT and u(w, a))


def keep(e, name): open(f'/tmp/ghchase_{name}.st', 'wb').write(e.save())


def pin(p, w, x, y):
    for o in (0xC, 0xE, 0x10, 0x12): p.put(SUIT + o, 0)
    for o, v in ((0x16, x), (0x1A, y)): p.put(SUIT + o, two(w, SUIT + o) + max(-4, min(4, v - two(w, SUIT + o))) & 0xFFFF)


def heard(e, had):   # 新しい曲が頼まれた所の状態を残す
    w = e.ram()[WRAM]
    if w[0x1F00] == 0x10 and w[0x1F01] not in had: had.append(int(w[0x1F01])); keep(e, 'song%02X' % had[-1])


def start():
    g = Game(); e = g.e; old = e.step; had = []
    def step(k, *a, **q): r = old(k, *a, **q); heard(e, had); return r
    e.step = step; g.start(3, '8-5'); keep(e, 'in')


def go(state):
    p = Play(state, 'c'); p.save = lambda *a: None; now, had, age = None, [0x16], {}
    for f in range(12000):
        w = p.w(); heard(p.e, had); at = u(w, 0x1CE4)
        if at != now or f % 300 == 0: print(f, '段', at, '図', u(w, 0x89), u(w, 0x8B), ' '.join(f'{u(w, a + 0x30):04X}/{u(w, a + 0x3A):04X}@{two(w, a + 0x16)},{two(w, a + 0x1A)}:{u(w, a + 0x24)}' for a in slots(w)), flush=True)
        if at != now: keep(p.e, at); now = at
        if at >= 62: break
        talk = p.talk(); p.guard()
        if talk is None:
            for a in slots(w):
                if 0xA000 < u(w, a + 0x30) and u(w, a + 0x30) not in BY and 0 < u(w, a + 0x24) < 0x8000:
                    age[a] = age.get(a, 0) + 1
                    if age[a] > 90: p.put(a + 0x24, 0); age[a] = 0
            pin(p, w, 200, 150)
        p.step(talk or [])


def beat(kind, state, n, *spot):
    p = Play(state, 'c'); p.save = lambda *a: None; kind = int(kind, 16); last = hp = None; was = {}
    for f in range(int(n)):
        w = p.w(); now = u(w, SUIT + 0x24)
        if spot and hp is not None and now < hp: print(f, '  自機の傷', hp - now)
        p.guard(); hp = u(p.w(), SUIT + 0x24)
        if spot: pin(p, w, *map(int, spot))
        for a in slots(w, 0x880):
            k = u(w, a + 0x30)
            if k == kind and a >= 0xE40:
                if u(w, a + 0x3A) != last: last = u(w, a + 0x3A); print(f, '%04X' % last, two(w, a + 0x16), round(four(w, a + 0xC), 2))
                p.put(a + 0x24, 0x7000)
            elif spot and a < 0xE00 and was.get(a) != k: print(f, '  弾 %04X' % k, two(w, a + 0x16), two(w, a + 0x1A), '速さ', round(four(w, a + 0xC), 2), round(four(w, a + 0x10), 2))
        was = {a: u(w, a + 0x30) for a in slots(w, 0x880)}; p.step(p.talk() or [])


def edge(state):
    p = Play(state, 'c'); p.save = lambda *a: None
    for k in ('UP', 'DOWN', 'LEFT', 'RIGHT'):
        for _ in range(330): p.guard(); p.step(p.talk() or [k])
        w = p.w(); print(k, two(w, SUIT + 0x16), two(w, SUIT + 0x1A), '図', u(w, 0x89), u(w, 0x8B))


if __name__ == '__main__': {'start': start, 'go': go, 'beat': beat, 'edge': edge}[sys.argv[1]](*sys.argv[2:])
