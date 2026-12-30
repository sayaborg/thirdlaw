"""ガンハザード：海底出入口（デバッグの面 7-8、面 87 の場面 0）
  ghgate.py             入った時の状態 /tmp/ghgate_in.st と、曲が頼まれた時 /tmp/ghgate_曲.st を残す
  ghgate.py run [始め] [終わり]   ゲート 11 か所へ順に自機を運んで壊し、始めから終わりまで通す。壊した数ごとの状態 /tmp/ghgate_nN.st と、壊す前後の画面 /tmp/ghgate_see_*.png、会話の頁を残す"""
import sys
from PIL import Image
from ghplay import SUIT, Play, cam, u
from ghplant import glide, songs, things
from gunhazard import STAGES, WRAM, Game

AT = [(856, 424), (1352, 488), (1560, 232), (1944, 376), (2264, 264), (2568, 344), (2888, 424), (3224, 184), (3416, 584), (3720, 424), (4472, 696)]   # 右に壁のある所は OPEN に無い
OPEN = {1352, 1944, 2568, 2888, 3720}   # 口が右へ開いているゲートの横


def enter():
    g = Game(); e = g.e; e.load(g.menu); had = []
    for key, n in (('DOWN', 5), ('RIGHT', STAGES.index('7-8'))):
        for _ in range(n): e.tap(key, 4, 6)
    e.tap('START', 6, 0)
    for _ in range(420): e.step([]); songs(e.ram()[WRAM], e, had)
    w = e.ram()[WRAM]; print('段 %X' % u(w, 0x1CE4), cam(w), things(w), '点', u(w, 0x1C0A)); open('/tmp/ghgate_in.st', 'wb').write(e.save())


def run(a=0, b=11, n=6000):
    a, b = int(a), int(b); had = []; p = Play(f'/tmp/ghgate_{"n%d" % a if a else "in"}.st', 'ghgate'); p.save = lambda *a: None; k, still, gone, was = a, 0, 0, None
    see = lambda t: p.e.img().save(f'/tmp/ghgate_see_{t}.png')
    for f in range(int(n)):
        w = p.w(); now = (u(w, 0x1CE4), u(w, 0x1CDE)); songs(w, p.e, had); t = p.talk()
        if now != was: print(f, '段 %X 数 %d' % now, cam(w), things(w)[:260], flush=True); was = now
        if k < b and t is None and f > 420:
            x, y = AT[k]; left = 60 if x in OPEN else -60
            near = any(u(w, s) and u(w, s + 0x30) == 0xCBBE and abs(cam(w)[0] + u(w, s + 0x16) - x) < 40 for s in range(0xE40, 0x1340, 0x40))   # 壁に当たって口の前まで行けなくても、ゲートが画面に入っていれば足りる
            if glide(p, x + left, y - 8, 9) or near: still += 1
            if still == 20: see('%02da' % k)
            if still > 24:
                for s in range(0xE40, 0x1340, 0x40):
                    if u(w, s) and u(w, s + 0x30) == 0xCBBE and abs(cam(w)[0] + u(w, s + 0x16) - x) < 40 and 0 < u(w, s + 0x24) < 0x7000: p.put(s + 0x24, 0)
        if k < b and u(w, 0x1CDE) > k:
            gone += 1
            if gone == 60: open(f'/tmp/ghgate_n{k + 1}.st', 'wb').write(p.e.save()); see('%02db' % k); k += 1; still = gone = 0
        if f % 400 == 60: see('f%04d' % f)
        p.guard(); p.step(t or [])
        if k >= b and b < 11: break
        if k >= 11: still += 1
        if still > 900: break
    p.sheet()


if __name__ == '__main__': {'run': run}.get(''.join(sys.argv[1:2]), enter)(*sys.argv[2:])
