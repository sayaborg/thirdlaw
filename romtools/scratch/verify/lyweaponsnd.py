# レイノス：武器 1〜14 を 1 つずつ持って撃ち、効果音の頼み（語 $FF8088＝番号＋1）を数える。跳んで落ちた時の速さと着地の音も測る（検証 401 章）
#  使い方：python3 -W ignore romtools/scratch/verify/lyweaponsnd.py [状態.bin]
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s32, D
e = emu(); st = (sys.argv + ['st_stage2_play.bin'])[1]; B = open(D + st, 'rb').read()
put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>i2', v)
def run(keys, n, I=None):
    C = collections.Counter(); F = []
    for f in range(n):
        e.data.memory.assign(0xFFB044, '|u1', 16)
        if I is not None: put(0xD056, I); put(0x8096, 0); put(0xD09A, 0x99)
        put(0x8088, 0); e.step(keys); v = w16(mem(e), 0x8088)   # 毎 f 0 に戻し、その f に入った番号だけを見る
        if v: C['%02X' % (v - 1)] += 1; F.append('%d:%02X' % (f, v - 1))
    return dict(C), ' '.join(F[:10])
for I in range(1, 15):
    T = collections.Counter(); G = []
    for o in range(4):   # 頼みは 4 f に 1 回送られて 0 に戻る（その f に入った番号は見えない）ので、撃ち始めを 1 f ずつずらした 4 回を合わせる
        e.load(B); run([], 60 + o, I); c, F = run(['A'], 90, I); T.update(c); G += F.split()
    print('武器', I, dict(T), ' '.join(sorted(set(G), key=lambda q: int(q.split(':')[0]))[:16]))
for h in (2, 4, 6, 8, 12, 16, 24, 40):
  for o in range(4):
    e.load(B); run([], 40 + o); run(['B'], h); vy = 0; r = None
    for f in range(200):
        put(0x8088, 0); e.step([]); m = mem(e); v = w16(m, 0x8088); s = s32(m, 0xB052)
        if v: r = (f, '%02X' % (v - 1), round(vy, 2)); break
        vy = s
        if w16(m, 0xB030) == 0x1DDE: r = (f, '音なし'); break
    print('跳ぶボタン %d f：' % h, r, '最後の速さ px/f %.2f' % vy)
