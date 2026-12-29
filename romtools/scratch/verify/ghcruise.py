"""ガンハザード：砂漠の巡航ミサイル（デバッグの面 4-8）を通す：ghcruise.py [絵の置き場]（始めの状態 /tmp/ghcruise_in.st が無ければ作って終わるので、もう一度動かす）
右端（画面の左端 4032）まで自機を運び、巡航ミサイルとサカタの機体の場面を見る。段が替わるごとに状態 /tmp/ghcruise_<段>.st、会話を /tmp/ghcruise_talk.png、枠の動きを出す"""
import os, sys
from ghgale import lift
from ghhorn import idle
from ghplay import SUIT, Play, cam, two, u
from gunhazard import Game

IN = '/tmp/ghcruise_in.st'

if __name__ == '__main__':
    if not os.path.exists(IN): g = Game(); g.start(0, '4-8', marks=int(os.environ.get('MARKS', '0')), wait=400); open(IN, 'wb').write(g.e.save()); sys.exit()
    p = Play(IN, 'ghcruise'); idle(p, 60); x = cam(p.w())[0] + two(p.w(), SUIT + 0x16); y0 = cam(p.w())[1] + two(p.w(), SUIT + 0x1A)
    print('始め', cam(p.w()), x, y0)
    while u(p.w(), 0x1CE4) == 0 and p.f < 2500: x += 5; p.guard(); lift(p, x, cam(p.w())[1] + 60); p.step([])
    last, seen = None, {}
    for f in range(4200):
        p.guard(); p.step(p.talk() or []); w = p.w(); s = u(w, 0x1CE4)
        if s != last: print(f, '段', s, '画面', cam(w), '自機', two(w, SUIT + 0x16), two(w, SUIT + 0x1A), flush=True); p.save('%d' % s); last = s
        for a in range(0xE80, 0x1340, 0x40):
            k = u(w, a), u(w, a + 0x30)
            if k[0] and (f % 30 == 0 or seen.get(a) != k[1]) and 0x8000 <= k[1] < 0xE000: seen[a] = k[1]; print('   ', f, hex(a), '%04X %04X' % k, two(w, a + 0x16), two(w, a + 0x1A), '速さ %.2f %.2f' % (two(w, a + 0xE) + u(w, a + 0xC) / 65536, two(w, a + 0x12) + u(w, a + 0x10) / 65536), flush=True)
        if len(sys.argv) > 1 and f % (15 if 400 < f < 560 else 90) == 0: p.e.img().save(sys.argv[1] + '/cr_%04d.png' % f)
    p.sheet()
