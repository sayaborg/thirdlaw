"""ガンハザード：故郷の街（デバッグの面 5-6）を通す：ghhome.py [絵の置き場] [f 数] [始めの状態]（始めの状態 /tmp/ghhome_in.st が無ければ作って終わるので、もう一度動かす）
機体を降りて始まり、家の前で隣人と話し、見つかった後は左へ逃げて機体に乗る。可変機を倒し、街を東へ抜けて、ジェノスと戦う。段が替わるごとに状態 /tmp/ghhome_<段>.st、会話を /tmp/ghhome_talk.png に残す"""
import os, sys
from ghplay import SUIT, Play, cam, two, u
from gunhazard import Game

IN = '/tmp/ghhome_in.st'
MAN, PARK = 0xE40, 608   # 降りた人の枠と、機体を降りた横
LOOK = {17: 400, 31: 700}   # 1 対 1 の段で、倒す前に相手の動きを見る f 数

if __name__ == '__main__':
    if not os.path.exists(IN): g = Game(); g.start(0, '5-6', wait=400); open(IN, 'wb').write(g.e.save()); sys.exit()
    out, n, frm = (sys.argv + ['', '', ''])[1:4]; p = Play(frm or IN, 'ghhome'); last, stuck, x0, t0 = None, 0, 0, 0
    for f in range(int(n or 9000)):
        w = p.w(); c, q = cam(w), u(w, 0x1CE4); X = lambda a: two(w, a + 0x16) + c[0]; on = MAN if two(w, SUIT + 0x16) + c[0] == PARK and u(w, MAN + 0x30) == 0xEB9C else SUIT
        if f == 0 and q > 17: on = SUIT
        for a, v in ((MAN, 30000), (SUIT, 7000)): p.put(a + 0x24, v)
        x, t = X(on), p.talk(); foes = [a for a in range(0xE80, 0x1240, 0x40) if u(w, a) and u(w, a + 0x30) in (0xDF7A, 0xBB33, 0xC202)]
        if q != last: print(f, '段', q, '画面', c, '横', x, flush=True); p.save(str(q)); last, t0 = q, f
        if f % 40 == 0: stuck = stuck + 1 if t is None and abs(x - x0) < 6 else 0; x0 = x
        if on == MAN and q >= 10: k = ['LEFT'] if x > PARK + 1 else ['RIGHT'] if x < PARK - 1 else []
        elif q >= 24 and foes: d = X(foes[0]) - x; k = ['RIGHT' if d > 0 else 'LEFT'] * (abs(d) > 60 or f % 30 < 2)
        else: k = ['RIGHT'] + ['B'] * (stuck > 0 and f % 40 < 25)
        if q == 24 or f - t0 == LOOK.get(q): [p.put(a + 0x24, 1) for a in foes]
        p.step(t if t is not None else k + ['Y'] * (f % 6 < 3))
        if out and f % 100 == 0: p.e.img().save(out + '/h_%05d.png' % f)
        if q >= 32 and not u(p.w(), SUIT): break
    p.sheet()
