"""ガンハザード：海岸（デバッグの面 7-5、面 84）
  ghshore.py             入った時の状態 /tmp/ghshore_in.st と、曲が頼まれた時 /tmp/ghshore_曲.st を残す
  ghshore.py run [f] [始める状態] [与える傷] [横,縦 …]   通す点を順にたどり、段ごとの状態 /tmp/ghshore_段.st と会話の頁を残す
    駆逐艦は、自機が宙にいる間は撃たない。位置を書いて運ぶ間は砲撃が起きない"""
import sys
from PIL import Image
from ghplay import SUIT, Play, two, u
from ghplant import songs
from gunhazard import STAGES, WRAM, Game



def things(w): return ' '.join('%04X@%d,%d:%d' % (u(w, a + 0x30), two(w, a + 0x16) + u(w, 0x89), two(w, a + 0x1A) + u(w, 0x8B), u(w, a + 0x24)) for a in range(0xE00, 0x1340, 0x40) if u(w, a))


def enter():
    g = Game(); e = g.e; e.load(g.menu); had = []
    for key, n in (('DOWN', 5), ('RIGHT', STAGES.index('7-5'))):
        for _ in range(n): e.tap(key, 4, 6)
    e.tap('START', 6, 0)
    for _ in range(420): e.step([]); songs(e.ram()[WRAM], e, had)
    w = e.ram()[WRAM]; print('段 %X' % u(w, 0x1CE4), (u(w, 0x89), u(w, 0x8B)), things(w), '点', u(w, 0x1C0A)); open('/tmp/ghshore_in.st', 'wb').write(e.save())


def run(n=5000, state='in', hit=40, *way):
    had = []; p = Play(f'/tmp/ghshore_{state}.st', 'ghshore'); p.save = lambda *a: None; was = None; at = [(600, 90), (1000, 150), (1500, 330), (2000, 380), (2600, 480), (3000, 540), (3200, 480)] if state == 'in' else [tuple(map(int, q.split(','))) for q in way]; S = []
    for f in range(int(n)):
        w = p.w(); now = u(w, 0x1CE4); songs(w, p.e, had); t = p.talk()
        if now != was or f % 200 == 0: print(f, '段 %X' % now, (u(w, 0x89), u(w, 0x8B)), things(w)[:420], flush=True)
        if now != was: was = now; open(f'/tmp/ghshore_{now:X}.st', 'wb').write(p.e.save())
        if t is None and at and now != 0xD:   # この面は地図の送りが $89・$8B にある
            x, y = at[0]; dx, dy = x - u(w, 0x89) - two(w, SUIT + 0x16), y - u(w, 0x8B) - two(w, SUIT + 0x1A); [p.put(SUIT + o, 0) for o in (0xC, 0xE, 0x10, 0x12)]
            p.put(SUIT + 0x16, two(w, SUIT + 0x16) + max(-6, min(6, dx)) & 0xFFFF); p.put(SUIT + 0x1A, two(w, SUIT + 0x1A) + max(-6, min(6, dy)) & 0xFFFF)
            if abs(dx) + abs(dy) < 10: at.pop(0)
        for a in range(0xE40, 0x1340, 0x40):
            h = u(w, a + 0x24)
            if u(w, a) and u(w, a + 0x30) not in (0xE000, 0, 0xDBFA, 0xBC41) and now in (0, 7, 0x10, 0x14) and f % 40 == 39 and 0 < h < 0x7000: p.put(a + 0x24, max(0, h - int(hit)))
        if f % 220 == 100: S.append(p.e.img().convert('RGB').crop((0, 0, 256, 224)))
        p.guard(); p.step(t or [])
    if not S: return
    O = Image.new('RGB', (6 * 260, 228 * -(-len(S) // 6)))
    for i, im in enumerate(S): O.paste(im, (i % 6 * 260, i // 6 * 228))
    O.save('/tmp/ghshore_see.png')
    if len(p.pages): p.sheet()


if __name__ == '__main__': {'run': run}.get(''.join(sys.argv[1:2]), enter)(*sys.argv[2:])
