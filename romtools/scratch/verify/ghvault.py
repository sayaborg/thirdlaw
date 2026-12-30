"""ガンハザード：街の地下（デバッグの面 7-4、面 83）
  ghvault.py             入った時の状態 /tmp/ghvault_in.st と、曲が頼まれた時 /tmp/ghvault_曲.st を残す
  ghvault.py run [f] [始める状態] [与える傷] [横,縦 …]   穴から地下へ降りて、終わりまで通す。段ごとの状態 /tmp/ghvault_段.st と会話の頁を残す
    爆発の後（段 2A）は run 1500 2A 0 横,縦 … で、通る点を順に渡す。はさまれたルークの柱（定義 D2FB）は、段 2B から run 900 2B 999 で壊す"""
import sys
from PIL import Image
from ghplay import SUIT, Play, cam, u
from ghplant import glide, songs, things
from gunhazard import STAGES, WRAM, Game



def enter():
    g = Game(); e = g.e; e.load(g.menu); had = []
    for key, n in (('DOWN', 5), ('RIGHT', STAGES.index('7-4'))):
        for _ in range(n): e.tap(key, 4, 6)
    e.tap('START', 6, 0)
    for _ in range(420): e.step([]); songs(e.ram()[WRAM], e, had)
    w = e.ram()[WRAM]; print('段 %X' % u(w, 0x1CE4), cam(w), things(w), '点', u(w, 0x1C0A)); open('/tmp/ghvault_in.st', 'wb').write(e.save())


def run(n=5000, state='in', hit=40, *way):
    """穴から地下へ降りて、右の奥の兵士の機体と戦い、終わりまで通す。段ごとの状態 /tmp/ghvault_段.st と会話の頁を残す"""
    had = []; p = Play(f'/tmp/ghvault_{state}.st', 'ghvault'); p.save = lambda *a: None; was = None; at = [(700, 400), (752, 400), (752, 580), (1300, 580), (2400, 580), (3560, 530), (4300, 530), (4900, 580), (5240, 580)] if state == 'in' else [tuple(map(int, q.split(','))) for q in way]; S = []
    for f in range(int(n)):
        w = p.w(); now = u(w, 0x1CE4); songs(w, p.e, had); t = p.talk()
        if now != was or f % 200 == 0: print(f, '段 %X' % now, cam(w), things(w)[:420], flush=True)
        if now != was: was = now; open(f'/tmp/ghvault_{now:X}.st', 'wb').write(p.e.save())
        if t is None and f > 200 and at and glide(p, *at[0], 8): at.pop(0)
        for a in range(0xE40, 0x1340, 0x40):
            h = u(w, a + 0x24)
            if u(w, a) and u(w, a + 0x30) not in (0xE000, 0, 0xDBFA) and f % 40 == 39 and 0 < h < 0x7000: p.put(a + 0x24, max(0, h - int(hit)))
        if f % 220 == 100: S.append(p.e.img().convert('RGB').crop((0, 0, 256, 224)))
        p.guard(); p.step(t or [])
    if not S: return
    O = Image.new('RGB', (6 * 260, 228 * -(-len(S) // 6)))
    for i, im in enumerate(S): O.paste(im, (i % 6 * 260, i // 6 * 228))
    O.save('/tmp/ghvault_see.png'); p.sheet()


if __name__ == '__main__': {'run': run}.get(''.join(sys.argv[1:2]), enter)(*sys.argv[2:])
