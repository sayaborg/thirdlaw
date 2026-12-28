# 自機のダッシュとバーニアのユニットを替えて、速さ・続く長さ・上がり方を測る：python romtools/scratch/verify/ghunits.py（装備は主記憶 $7E7548 バーニア・$7E7549 ダッシュ、1 から）
import sys, os; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from ghplay import *; import gunhazard as H
g = H.Game(); g.start(0, '5-1'); e = g.e; st = e.save(); L = ['LEFT']
put = lambda a, v: e.data.memory.assign(0x7E0000 + a, '|u1', v)
def run(keys, n):
    out = []
    for f in range(n):
        e.step(keys(f)); w = e.ram()[WRAM]; out.append((two(w, SUIT + 0x0D) / 256, two(w, SUIT + 0x1A) + u(w, 0x8b), two(w, SUIT + 0x11) / 256, u(w, 0x1C5C)))
    return out
for k in (1, 2, 3, 4):   # 左を 2 度押して、押し続ける
    e.load(st); put(0x7549, k); o = run(lambda f: L if f < 4 or f >= 8 else [], 150)
    print('ダッシュ', k, '10 f ごとの横の速さ', ' '.join('%.2f' % v[0] for v in o[8::10]), '最高 %.2f' % -min(v[0] for v in o))
from gunhazard_dis import ROM
rw = lambda a: ROM[a] | ROM[a + 1] << 8
for k in (1, 2, 3, 4, 5):   # 跳んで、宙で押し直して噴射する。噴射の長さと力は、面に入る時に $C4:2379 が表 $C2:E9CE（4 バイトずつ：燃料、?、力）と熟練度から作るので、できあがった値を入れる（始めの熟練度の倍率は、ユニット 3 の値から）
    e.load(st); w = e.ram()[WRAM]; T = 0x2E9CE; fuel = round(2 * ROM[T + 4 * k - 4] * u(w, 0x1C5E) / (2 * ROM[T + 8])); thr = round(rw(T + 4 * k - 2) * u(w, 0x1C62) / rw(T + 10)) & 0xFFFF
    for a, v in ((0x1C5A, 0xE9CE + 4 * k - 4), (0x1C5E, fuel), (0x1C62, thr)): e.data.memory.assign(0x7E0000 + a, '<u2', v)
    o = run(lambda f: ['B'] if f < 4 or f >= 40 else [], 330); y0 = o[0][1]
    print('バーニア', k, '燃料 %d f 力 %.3f px/f²（落ちる加速 0.148）' % (fuel, thr / 65536), '10 f ごとの高さ px', ' '.join('%d' % (y0 - v[1]) for v in o[::10]), '縦の速さ', ' '.join('%.1f' % -v[2] for v in o[::10]))
