"""検証 296：レーザー（51〜54）を押し続け、線の状態（$0602F93C）と敵（81〜112 番）の耐久力の減りを毎 f 読む。
  python3 romtools/scratch/verify/l2laser.py [番号=51] [状態=l2_run_m4_12000.st] [フレーム=200] [向きのボタン]"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
e = W.e; a = sys.argv[1:]; k = int(a[0]) if a else 51; st = a[1] if len(a) > 1 else 'l2_run_m4_12000.st'; N = int(a[2]) if len(a) > 2 else 200; ex = a[3:]
W.load(st); e.run(2); W.setslot(2, k); e.run(10)
T = 0x0602F93C
def hp(): return {n: W.s16(e.peek16(W.OT + 120*n + 0x1C)) for n in range(81, 113) if e.peek16(W.OT + 120*n + 4) | e.peek16(W.OT + 120*n + 6)}
h = hp(); fl = None
print(st, W.N[str(k)], '敵', h)
for f in range(N):
    e.step(['B'] + ex)
    q = hp(); g = W.slot(2)[4]; s = (e.peek8(T + 4), e.peek8(T + 5)); fuel = 0
    x = [W.s16(e.peek16(T + i))/16 for i in (6, 8, 10, 12)]
    d = {n: (h[n] - q[n], e.peek8(W.OT + 120*n + 12)) for n in q if n in h and q[n] != h[n]}
    if s != fl or d or f % 50 == 0: print('  f=%d 残り%d 印%02x,%d 端(%.0f,%.0f) 口(%.0f,%.0f) 減り(減り,傷を受けない残り) %s' % (f, g, *s, *x, d))
    h = q; fl = s
