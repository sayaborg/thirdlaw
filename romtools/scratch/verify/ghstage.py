"""ガンハザードの面を、始めから終わりまで進めて測る（面を選ばない道具）
  /tmp/venv/bin/python romtools/scratch/verify/ghstage.py start 面 名前  → 面を始め、/tmp/gh<名前>_in.st と、始めの曲の状態を残す
  /tmp/venv/bin/python romtools/scratch/verify/ghstage.py go 名前 横 縦 終わりの段 [倒さない定義…]  → 自機を画面の（横, 縦）に留め、右へ送りながら、敵の耐久を順に 0 にして進める。段と画面の位置と敵を並べ、段ごとの状態 /tmp/gh<名前>_<段>.st と、曲の始まりの状態 /tmp/gh<名前>_song<番号>.st を残す
  /tmp/venv/bin/python romtools/scratch/verify/ghstage.py beat 定義 状態 f [横 縦]  → その定義の敵の、命令ごとの f・横・速さ。横 縦（画面）を渡すと自機をそこに留め、受けた傷と、敵の撃った弾の速さも並べる
  /tmp/venv/bin/python romtools/scratch/verify/ghstage.py edge 状態  → 上下左右に押し続けて、自機が行ける画面の端を見る
  面 8-5（逃げる輸送機）：start 8-5 chase、go chase 200 150 62 D8A2 C202 C308。面 9-1（待ち合わせの街）：start 9-1 rally、go rally 128 60 21 E002 DCC6"""
import sys
sys.path[:0] = [__file__.rsplit('/', 1)[0], __file__.rsplit('/', 3)[0]]
from gunhazard import WRAM, Game
from ghplay import Play, two, four, u, SUIT

BY = (0xE000, 0xE6A5)   # 倒さない物：爆発
slots = lambda w, a0=0xE40: (a for a in range(a0, 0x1340, 0x40) if a != SUIT and u(w, a))


def keep(e, name, tag): open(f'/tmp/gh{name}_{tag}.st', 'wb').write(e.save())


def pin(p, w, x, y):
    for o in (0xC, 0xE, 0x10, 0x12): p.put(SUIT + o, 0)
    for o, v in ((0x16, x), (0x1A, y)): p.put(SUIT + o, two(w, SUIT + o) + max(-4, min(4, v - two(w, SUIT + o))) & 0xFFFF)


def heard(e, had, name):   # 新しい曲が頼まれた所の状態を残す
    w = e.ram()[WRAM]
    if w[0x1F00] == 0x10 and w[0x1F01] not in had: had.append(int(w[0x1F01])); keep(e, name, 'song%02X' % had[-1])


def start(stage, name):
    g = Game(); e = g.e; old = e.step; had = []
    def step(k, *a, **q): r = old(k, *a, **q); heard(e, had, name); return r
    e.step = step; g.start(3, stage); keep(e, name, 'in')


def go(name, x, y, last, *by):
    by = {int(k, 16) for k in by} | set(BY); p = Play(f'/tmp/gh{name}_in.st', 'c'); p.save = lambda *a: None; now, had, age = None, [], {}
    for f in range(12000):
        w = p.w(); heard(p.e, had, name); at = u(w, 0x1CE4)
        if at != now or f % 300 == 0: print(f, '段', at, '図', u(w, 0x89), u(w, 0x8B), ' '.join(f'{u(w, a + 0x30):04X}/{u(w, a + 0x3A):04X}@{two(w, a + 0x16)},{two(w, a + 0x1A)}:{u(w, a + 0x24)}' for a in slots(w)), flush=True)
        if at != now: keep(p.e, name, at); now = at
        if at >= int(last): break
        talk = p.talk(); p.guard()
        if talk is None:
            for a in slots(w):
                if 0xA000 < u(w, a + 0x30) and u(w, a + 0x30) not in by and 0 < u(w, a + 0x24) < 0x8000:
                    age[a] = age.get(a, 0) + 1
                    if age[a] > 90: p.put(a + 0x24, 0); age[a] = 0
            pin(p, w, int(x), int(y))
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
