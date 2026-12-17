"""検証 187：レイノスの GL の爆発（$7A30 敵に当たった時・$7A24 地形の時）が何回威力を入れるかを実で数える。
  python3 lyglboom.py [f数]   状態は環境変数 ST（既定 st_stage2_play.bin）。装備の枠 0 を品 5（GL）、弾の数 99 にして右へ進みながら撃つ。
  爆発ごとに（消えた拍も数える。処理は当たり $4D10 のあとで消える）：出た f・時計、消えるまでの f、その間に当たりを見る拍（時計 & 15／& 7 が 0）の数、縦の動き、
  その拍に耐久力（＋$14）が 1 減った敵（$B374〜$B558）の数を出す。"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from leynos_watch import emu, mem, w16, D, bot_right
N = int(sys.argv[1]) if len(sys.argv) > 1 else 1500
e = emu(); e.load(open(D + os.environ.get('ST', 'st_stage2_play.bin'), 'rb').read()); e.run(1)
put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v)
bot = bot_right(shoot=True, jump=False)
EN = range(0xB374, 0xB558, 0x2C)
live = {}; done = []; m0 = mem(e)
for f in range(N):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
    put(0xD056, 5); put(0x8096, 0); put(0xD09A, 0x99)
    hp0 = {a: (w16(m0, a), m0[a + 0x14]) for a in EN}
    e.step(bot(f, m0)); m = mem(e); clk = w16(m, 0x804C)
    drops = [a for a in EN if w16(m, a) and hp0[a][0] == w16(m, a) and (hp0[a][1] - m[a + 0x14]) & 255 == 1]
    for a in range(0xA950, 0xB710, 0x2C):
        h = w16(m, a)
        if h in (0x7A30, 0x7A24):
            y = w16(m, a + 8)
            if a not in live or live[a]['h'] != h or live[a]['gone']:
                live[a] = dict(h=h, f=f, c=clk, n=0, y0=y, ymin=y, hits=0, gone=0, last=f)
            L = live[a]; L['last'] = f; L['ymin'] = min(L['ymin'], y)
            if not clk & (15 if h == 0x7A30 else 7): L['n'] += 1; L['hits'] += len(drops)
        elif a in live and not live[a]['gone']:
            L = live[a]; L['gone'] = 1; done.append(L)
            if not clk & (15 if L['h'] == 0x7A30 else 7): L['n'] += 1; L['hits'] += len(drops)   # 消えた拍も当たりを見てから消える（$7A3A が $7AF4 より先）
            L['last'] = f
    m0 = m
for L in done:
    print('%s 出た f%5d 時計 %5d（&15=%2d） 生きた %2d f 当たりの拍 %d 縦の上がり %d px 同じ拍に耐久 −1 の敵 %d' % (
        '敵' if L['h'] == 0x7A30 else '地形', L['f'], L['c'], L['c'] & 15, L['last'] - L['f'] + 1, L['n'], (L['y0'] - L['ymin']) & 0xFFFF, L['hits']))
import collections
c = collections.Counter(('敵' if L['h'] == 0x7A30 else '地形', L['n'], L['last'] - L['f']) for L in done if L['last'] - L['f'] <= 33)
print('まとめ（種類、当たりの拍、生きた f）:', sorted(c.items()))
