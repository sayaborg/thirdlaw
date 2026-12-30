"""ガンハザード 面 8-1 の 2 回目の訪問：市長の館 → 地下の兵器工場 → アニタの監房 → 工場の底（ルークとビショップ、輸送機）
  /tmp/venv/bin/python romtools/scratch/verify/ghlair.py go 状態 名前 段取り…  → 段ごとの状態を /tmp/gh<名前>_<面>_<場面>_<段>.st に残す
     段取りの書き方：g:x,y（機体を地図の点へ運ぶ）、G:x,y（人を運ぶ）、k:キー:f（押す）、w:f（待つ）
  /tmp/venv/bin/python romtools/scratch/verify/ghlair.py duo 状態 f L|B|A|- 横 名前  → ルークとビショップの脚本・位置・耐久の移り変わり。L・B・A は、1100 f でルーク、1700 f でビショップの耐久を 0 にする
  gunhazard_stage.py lair が読む状態の名前：duoA（duo）、free（監房の柱を壊した後）・last（工場の底で市長に追いついた後）（go）"""
import sys
sys.path[:0] = [__file__.rsplit('/', 1)[0], __file__.rsplit('/', 3)[0]]
from ghplant import songs
from ghplay import Play, two, u, SUIT

CAST = (0xDC3E, 0xBD73, 0xBDB9, 0xD85E, 0xC202)   # ルーク、ビショップ、その腕、ほか
slots = lambda w, a0=0xE00: (a for a in range(a0, 0x1340, 0x40) if u(w, a))
things = lambda w: ' '.join(f'{u(w, a + 0x30):04X}@{(two(w, a + 0x16) + u(w, 0x89)) & 0xFFFF},{(two(w, a + 0x1A) + u(w, 0x8B)) & 0xFFFF}:{u(w, a + 0x24)}' for a in slots(w))


def keep(p, name): open(f'/tmp/gh{name}.st', 'wb').write(p.e.save())


def go(state, name, *acts):
    p = Play(state, 'go'); p.save = lambda *a: None; S = [a.split(':') for a in acts]; had, now, f, left = [], None, 0, None
    while S and f < 9000:
        w = p.w(); songs(w, p.e, had); at = (u(w, 0xD4), u(w, 0x1BA9), u(w, 0x1CE4))
        if at != now or f % 240 == 0: print(f, '面・場面・段', at, '図', u(w, 0x89), u(w, 0x8B), things(w)[:420], '点', u(w, 0x1C0A), flush=True)
        if at != now: keep(p, '%s_%d_%d_%d' % (name, *at)); now = at
        talk = p.talk(); p.guard(); keys, a = talk or [], S[0]
        if talk is not None: pass
        elif a[0] in 'gG':
            x, y = map(int, a[1].split(',')); s = SUIT if a[0] == 'g' else 0xE00; d = (x - u(w, 0x89) - two(w, s + 0x16), y - u(w, 0x8B) - two(w, s + 0x1A))
            for o in (0xC, 0xE, 0x10, 0x12): p.put(s + o, 0)
            for o, v in zip((0x16, 0x1A), d): p.put(s + o, two(w, s + o) + max(-5, min(5, v)) & 0xFFFF)
            left = (left or 400) - 1
            if abs(d[0]) + abs(d[1]) < 8 or left == 1: S.pop(0); left = None
        else:
            left = (int(a[-1]) if left is None else left) - 1; keys = a[1].split('+') if a[0] == 'k' else []
            if left <= 0: S.pop(0); left = None
        p.step(keys); f += 1
    keep(p, name + '_end')


def duo(state, n, fell, x0, name):
    p = Play(state, 'duo'); p.save = lambda *a: None; had, now, prev, x0 = [], None, {}, int(x0)
    for f in range(int(n)):
        w = p.w(); songs(w, p.e, had); X, Y = u(w, 0x89), u(w, 0x8B)
        if u(w, 0x1CE4) != now: now = u(w, 0x1CE4); print('==', f, '段', now, '図', X, Y, flush=True); keep(p, f'{name}_{now}')
        for a in slots(w, 0xE40):
            d, s = u(w, a + 0x30), u(w, a + 0x3A)
            if d not in CAST: continue
            if prev.get(d) != s: print(f, '%04X 脚本 %04X' % (d, s), two(w, a + 0x16) + X, two(w, a + 0x1A) + Y, '絵%04X' % u(w, a + 8), '耐久', u(w, a + 0x24), flush=True); prev[d] = s
            if (d, f) in ((0xDC3E, 1100), (0xBD73, 1700)) and fell in ('A', 'L' if d == 0xDC3E else 'B'): p.put(a + 0x24, 0)
        talk = p.talk(); p.guard(); dx = x0 - X - two(w, SUIT + 0x16)
        p.step(talk if talk is not None else ['RIGHT'] if dx > 12 else ['LEFT'] if dx < -12 else ['Y'] if f % 9 < 5 else [])


if __name__ == '__main__': {'go': go, 'duo': duo}[sys.argv[1]](*sys.argv[2:])
