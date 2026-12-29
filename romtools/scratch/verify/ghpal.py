"""ガンハザード：大統領官邸（デバッグの面 5-7）を通す：ghpal.py [絵の置き場] [f 数] [始めの状態]（始めの状態 /tmp/ghpal_in.st が無ければ作って終わるので、もう一度動かす）
下の階を右へ、棚の塔（横 2544〜2672）を上って、上の階を左の奥の執務室まで進む。塔は、位置を書いて上の階へ置く。話の後は、来た道を引き返して左の端から出る。段が替わるごとに状態 /tmp/ghpal_<段>.st、会話を /tmp/ghpal_talk.png に残す。/tmp/ghpal_still.st は、執務室の曲 0A を録るための、会話が終わって段が進まない状態（曲は途中から鳴る。くり返し 86.676 秒。頼まれた所からの曲にするには、録った音の頭の 2.066 秒を切る）"""
import os, sys
from ghplay import SUIT, Play, cam, two, u
from gunhazard import Game

IN = '/tmp/ghpal_in.st'

if __name__ == '__main__':
    if not os.path.exists(IN): g = Game(); g.start(0, '5-7', wait=400); open(IN, 'wb').write(g.e.save()); sys.exit()
    out, n, frm = (sys.argv + ['', '', ''])[1:4]; p = Play(frm or IN, 'ghpal'); last, stuck, x0, t0, seen, way = None, 0, 0, 0, {}, 'RIGHT'
    for f in range(int(n or 6000)):
        w = p.w(); c, q = cam(w), u(w, 0x1CE4); x, y = two(w, SUIT + 0x16) + c[0], two(w, SUIT + 0x1A) + c[1]; p.put(SUIT + 0x24, 7000); t = p.talk()
        for a in range(0xE40, 0x1340, 0x40):
            k = (u(w, a + 0x30), u(w, a + 0x38)) if u(w, a) else None
            if k != seen.get(a):
                seen[a] = k
                if k: print('  ', f, f'枠 {a:X} 定義 {k[0]:X} 脚本 {k[1]:X} 横 {two(w, a + 0x16) + c[0]} 縦 {two(w, a + 0x1A) + c[1]} 耐久 {two(w, a + 0x24)}', flush=True)
        if q != last: print(f, '段', q, '画面', c, '横', x, '縦', y, flush=True); p.save(str(q)); last, t0 = q, f
        if f % 40 == 0: stuck = stuck + 1 if t is None and abs(x - x0) < 6 else 0; x0 = x
        if y > 154 and x > 2560 and q == 0: p.put(SUIT + 0x16, 2600 - c[0]); p.put(SUIT + 0x1A, max(150, y - 6) - c[1] & 0xFFFF); [p.put(SUIT + o, 0) for o in (0xC, 0xE, 0x10, 0x12)]
        if y < 200 and x > 2590 and q >= 15: p.put(SUIT + 0x16, 2600 - c[0]); p.put(SUIT + 0x1A, y + 60 - c[1])   # 塔を下りる
        way = 'LEFT' if (y < 200) == (q < 4) else 'RIGHT'
        p.step(t if t is not None else [way] + ['B'] * (stuck > 0 and f % 40 < 25) + ['Y'] * (f % 6 < 3))
        if out and f % 100 == 0: p.e.img().save(out + '/h_%05d.png' % f)
        if q >= 15 and not u(p.w(), SUIT): print(f, '終わり', c, x); break
    p.sheet(); p.e.load(open('/tmp/ghpal_5.st', 'rb').read()); p.e.step([]); p.put(0x1CE4, 3); [p.step([]) for _ in range(120)]; open('/tmp/ghpal_still.st', 'wb').write(p.e.save())
