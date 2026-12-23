# レイノス2：足もとの火花（台本 $06023384〜）と砂ぼこり（$060230FE〜・$06023058〜）が、歩く・ダッシュ・着地の、いつ出るか（試作 519）
# 使い方：python3 romtools/scratch/verify/l2spark.py　出力：f・自機の状態 $06018976・横の速さ（px/f）・出ている物
import os, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D, os.path.join(D, '..', '..')]
import numpy as np
from saturn_emu import Sat
e = Sat(); e.run(2)
def seen():
    v = np.frombuffer(e.ram()[0x118000:0x120000], '<u2'); hi = v[:-1] == 0x0602; lo = v[1:]   # 物体の枠のある所
    return ''.join(n for n, a, z in (('火', 0x3384, 0x33FA), ('砂', 0x30FE, 0x3384), ('着', 0x3058, 0x30FE)) if (hi & (lo >= a) & (lo < z)).any())
def vx(): v = e.peek16(0x0601899C); return (v - 65536 if v > 32767 else v) / 256
R, L, G = ['RIGHT'], ['LEFT'], ['R2']
for name, plan in (('歩いて止まる', [(40, R), (40, [])]), ('ダッシュ・離す', [(50, R + G), (60, [])]), ('ダッシュ・逆へ', [(50, R + G), (70, L + G)]), ('ダッシュのボタンだけ', [(40, G)]), ('跳ぶ', [(20, ['A']), (70, [])])):
    e.load(open('/home/claude/rom/saturn_save/l2_m1_play.st', 'rb').read()); e.run(2); f = 0; last = None; o = []
    for n, k in plan:
        for _ in range(n):
            e.step(k); f += 1; q = (e.peek8(0x06018976), seen())
            if q != last: o.append('f%d 状%d %.1f %s' % (f, q[0], vx(), q[1] or '－')); last = q
    print(name, '／'.join(o), flush=True)
