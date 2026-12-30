"""ガンハザード：水上艦隊（デバッグの面 7-3、面 82 の場面 0）
  ghfleet.py             入った時の状態 /tmp/ghfleet_in.st と、曲が頼まれた時 /tmp/ghfleet_曲.st を残す
  ghfleet.py run [始め] [終わり]   ノズル 18 基へ順に自機を運んで壊し、始めから終わりまで通す。壊した数ごとの状態 /tmp/ghfleet_nN.st と、壊す前後の画面 /tmp/ghfleet_see_*.png、会話の頁を残す"""
import sys
from PIL import Image
from ghplay import SUIT, Play, cam, u
from ghplant import glide, songs, things
from gunhazard import STAGES, WRAM, Game

AT = [(744, 184), (1112, 392), (1016, 392), (1784, 328), (2248, 168), (2600, 168), (2712, 392), (2840, 392), (3416, 328), (3912, 328), (4280, 168), (4680, 168), (4792, 392), (4920, 392), (5368, 184), (5640, 392), (6328, 344), (6392, 344)]


def enter():
    g = Game(); e = g.e; e.load(g.menu); had = []
    for key, n in (('DOWN', 5), ('RIGHT', STAGES.index('7-3'))):
        for _ in range(n): e.tap(key, 4, 6)
    e.tap('START', 6, 0)
    for _ in range(420): e.step([]); songs(e.ram()[WRAM], e, had)
    w = e.ram()[WRAM]; print('段 %X' % u(w, 0x1CE4), cam(w), things(w), '点', u(w, 0x1C0A)); open('/tmp/ghfleet_in.st', 'wb').write(e.save())


def run(a=0, b=18, n=6000):
    a, b = int(a), int(b); had = []; p = Play(f'/tmp/ghfleet_{"n%d" % a if a else "in"}.st', 'ghfleet'); p.save = lambda *a: None; k, still, was = a, 0, None
    see = lambda t: p.e.img().save(f'/tmp/ghfleet_see_{t}.png')
    for f in range(int(n)):
        w = p.w(); now = (u(w, 0x1CE4), u(w, 0x1CDE)); songs(w, p.e, had); t = p.talk()
        if now != was: print(f, '段 %X 数 %d' % now, cam(w), things(w)[:260], flush=True); was = now
        if k < b and t is None and f > 420:
            x, y = AT[k]; left = -46 if y < 200 else 46
            if glide(p, x + left, y - 8, 9): still += 1
            if still == 20: see('%02da' % k)
            if still > 24:
                for s in range(0xE40, 0x1340, 0x40):
                    if u(w, s) and u(w, s + 0x30) == 0xCBBE and abs(cam(w)[0] + u(w, s + 0x16) - x) < 40 and 0 < u(w, s + 0x24) < 0x7000: p.put(s + 0x24, 0)
            if u(w, 0x1CDE) > k: open(f'/tmp/ghfleet_n{k + 1}.st', 'wb').write(p.e.save()) if still > 60 else None
            if u(w, 0x1CDE) > k and still > 60: see('%02db' % k); k += 1; still = 0
        if f % 400 == 60: see('f%04d' % f)
        p.guard(); p.step(t or [])
        if k >= b and b < 18 : break
        if k >= 18: still += 1
        if still > 900: break
    p.sheet()


if __name__ == '__main__': {'run': run}.get(''.join(sys.argv[1:2]), enter)(*sys.argv[2:])
