"""ガンハザード：抜け道のルークとジェノス（デバッグの面 5-9）を通す：ghway.py [絵の置き場] [f 数] [始めの状態]（始めの状態 /tmp/ghway_in.st が無ければ作って終わるので、もう一度動かす）
右へ進み、ルーク（枠 F40 の DC3E）とジェノス（C202）には、向き合って撃つ。1 つの段が 900 f を超えたら相手の耐久を 10 にして、先を見る。段が替わるごとに状態 /tmp/ghway_<段>.st、会話を /tmp/ghway_talk.{npy,png} に残す"""
import os, sys
from ghplay import SUIT, Play, cam, two, u
from gunhazard import Game

IN = '/tmp/ghway_in.st'

if __name__ == '__main__':
    if not os.path.exists(IN): g = Game(); g.start(0, '5-9', wait=400); open(IN, 'wb').write(g.e.save()); sys.exit()
    out, n, frm = (sys.argv + ['', '', ''])[1:4]; p = Play(frm or IN, 'ghway'); last, stuck, x0, t0, seen, way, song = None, 0, 0, 0, {}, 'RIGHT', 0
    for f in range(int(n or 6000)):
        w = p.w(); c, q = cam(w), u(w, 0x1CE4); x, y = two(w, SUIT + 0x16) + c[0], two(w, SUIT + 0x1A) + c[1]; p.put(SUIT + 0x24, 7000); t = p.talk()
        for a in range(0xE40, 0x1340, 0x40):
            k = (u(w, a + 0x30), u(w, a + 0x38)) if u(w, a) else None
            if k != seen.get(a):
                seen[a] = k
                if k: print('  ', f, f'枠 {a:X} 定義 {k[0]:X} 脚本 {k[1]:X} 横 {two(w, a + 0x16) + c[0]} 縦 {two(w, a + 0x1A) + c[1]} 耐久 {two(w, a + 0x24)}', flush=True)
        if w[0x1F00] == 0x10 and w[0x1F01] != song: song = int(w[0x1F01]); print('  ', f, '曲 %02X' % song, flush=True)
        if q != last: print(f, '段', q, '画面', c, '横', x, '縦', y, flush=True); p.save(str(q)); last, t0 = q, f
        if f % 40 == 0: stuck = stuck + 1 if t is None and abs(x - x0) < 6 else 0; x0 = x
        if stuck > 3 and q < 3: p.put(SUIT + 0x16, two(w, SUIT + 0x16) + 90); p.put(SUIT + 0x1A, 24); stuck = 0   # 塔や壁につかえたら、位置を書いて越える
        foe = next((a for a in range(0xE40, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) in ((0xDC3E, 0xC202) if q >= 5 else (0xAF46, 0xB10A))), None) if q >= 4 else None
        way = 'RIGHT' if foe is None or two(w, foe + 0x16) > two(w, SUIT + 0x16) else 'LEFT'
        if foe and f - t0 > (900 if q >= 5 else 60) and two(w, foe + 0x24) > 10: p.put(foe + 0x24, 10)
        p.step(t if t is not None else [way] + ['B'] * (stuck > 0 and f % 40 < 25) + ['Y'] * (f % 6 < 3))
        if out and f % 100 == 0: p.e.img().save(out + '/h_%05d.png' % f)
        if q >= 40 and not u(p.w(), SUIT): print(f, '終わり', c, x); break
    if p.pages: p.sheet()
