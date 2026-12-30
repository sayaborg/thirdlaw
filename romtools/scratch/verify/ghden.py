"""ガンハザード：野営地の地下の基地（デバッグの面 6-3B・6-3C）：ghden.py（始めの状態 /tmp/ghtentB_in.st・/tmp/ghtentC_in.st と、新しい敵 B090 の見える /tmp/ghden_foe.st を作る）
ghden.py foe … 敵 B090 と弾の係・絵・横縦・速さを、替わるたびに書く。暗視装置は 6-3C の横 712・縦 168 の箱（品 1:14、係 $C0:6F30、会話 $C6:723B）"""
import sys
from ghplay import SUIT, Play, cam, four, two, u
from gunhazard import STAGES, Game

FOE, FOES = 0xB090, range(0xE80, 0x1340, 0x40)


def enter(name, out):
    g = Game(); e = g.e; e.load(g.menu)
    for key, n in (('DOWN', 5), ('RIGHT', STAGES.index(name))):
        for _ in range(n): e.tap(key, 4, 6)
    e.tap('START', 6, 0)
    for f in range(400): e.data.memory.assign(0x7E7599, '|u1', 0); e.step([])   # この地域の済んだ印を消しておく
    open(out, 'wb').write(e.save())


def carry(p, x, y, pace=6):
    """自機を、傷つかないまま (x, y) へ運ぶ"""
    w = p.w(); at = [two(w, SUIT + o) + cam(w)[i] for i, o in enumerate((0x16, 0x1A))]
    for f in range(900):
        w = p.w()
        for i, (o, to) in enumerate(((0x16, x), (0x1A, y))): at[i] += max(-pace, min(pace, to - at[i])); p.put(SUIT + o, (at[i] - cam(w)[i]) & 0xFFFF)
        for o, v in ((0xC, 0), (0x10, 0), (0x24, 7000)): p.put(SUIT + o, v)
        p.guard(); p.step([])
        if at == [x, y] and f % 20 == 19: return


def foe(p):
    was, shots = {}, set()
    for f in range(3000):
        w = p.w()
        for a in FOES:
            if not u(w, a) or u(w, a + 0x30) != FOE: continue
            p.put(a + 0x24, 150); k = u(w, a), u(w, a + 8)
            if was.get(a) != k and 0 < two(w, a + 0x16) < 256: print(f, f'{a:X} 係 {k[0]:04X} 絵 {k[1]:04X}', two(w, a + 0x16), two(w, a + 0x1A), '自機', two(w, SUIT + 0x16), two(w, SUIT + 0x1A), '速さ %.2f' % four(w, SUIT + 0xC), '耐久', two(w, SUIT + 0x24))
            was[a] = k
        for a in range(0x8C0, 0xE00, 0x40):
            if not u(w, a): shots.discard(a)
            elif a not in shots: shots.add(a); print('  弾', f, f'係 {u(w, a):04X}', two(w, a + 0x16), two(w, a + 0x1A), '速さ %.2f %.2f' % (four(w, a + 0xC), four(w, a + 0x10)), '威力', u(w, a + 0x24))
        if two(w, SUIT + 0x24) < 6800: p.put(SUIT + 0x24, 7000)
        p.guard(); t = p.talk(); p.step(t if t is not None else (['RIGHT'] if (f + 70) // 150 % 2 == 0 else ['LEFT']) + ['B'] * ((f + 70) % 230 < 30))


if __name__ == '__main__':
    if sys.argv[1:] == ['foe']: p = Play('/tmp/ghden_foe.st', 'ghden'); p.save = lambda *a: None; foe(p); sys.exit()
    for q in 'BC': enter('6-3' + q, f'/tmp/ghtent{q}_in.st')
    p = Play('/tmp/ghtentB_in.st', 'ghden'); p.save = lambda *a: None; carry(p, 850, 620); open('/tmp/ghden_foe.st', 'wb').write(p.e.save())
