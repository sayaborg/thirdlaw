"""ガンハザード：鉄橋（デバッグの面 7-2、面 81 の場面 0）
  ghrail.py             入った時の状態 /tmp/ghrail_in.st と、曲が頼まれた時 /tmp/ghrail_曲.st を残す
  ghrail.py run [f] [減らす耐久]   倒す点の合計を 0 にして、始めから終わりまで通す。段ごとの状態 /tmp/ghrail_段.st と会話の頁を残す。40 f ごとに画面の敵の耐久を減らす"""
import sys
from ghplay import Play, cam, u
from ghplant import songs, things
from gunhazard import STAGES, WRAM, Game


def enter():
    g = Game(); e = g.e; e.load(g.menu); had = []
    for key, n in (('DOWN', 5), ('RIGHT', STAGES.index('7-2'))):
        for _ in range(n): e.tap(key, 4, 6)
    e.tap('START', 6, 0)
    for _ in range(420): e.step([]); songs(e.ram()[WRAM], e, had)
    w = e.ram()[WRAM]; print('段 %X' % u(w, 0x1CE4), cam(w), things(w), '点', u(w, 0x1C0A)); open('/tmp/ghrail_in.st', 'wb').write(e.save())


def run(n=5000, hit=40, state='in'):
    had = []; p = Play(f'/tmp/ghrail_{state}.st', 'ghrail'); p.save = lambda *a: None; was = None
    for f in range(int(n)):
        if f == 300: p.put(0x1C0A, 0)
        w = p.w(); now = u(w, 0x1CE4); songs(w, p.e, had)
        if now != was or f % 100 == 0: print(f, '段 %X' % now, cam(w), '点', u(w, 0x1C0A), things(w)[:300], flush=True)
        if now != was: was = now; open(f'/tmp/ghrail_{now:X}.st', 'wb').write(p.e.save())
        for a in range(0xF00, 0x1340, 0x40):
            h = u(w, a + 0x24)
            if u(w, a) and f % 40 == 39 and 0 < h < 0x7000: p.put(a + 0x24, max(0, h - int(hit)))
        p.guard(); p.step(p.talk() or [])
    p.sheet()


if __name__ == '__main__': {'run': run}.get(''.join(sys.argv[1:2]), enter)(*sys.argv[2:])
