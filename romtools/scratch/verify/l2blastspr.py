"""レイノス2：自機の誘導弾の爆発（処理 $06021FD4）の間、毎 f 新しく VDP1 に出ている爆発の駒（色 $212x、番地 $71000〜$75FFF）を出す。
  python3 -W ignore romtools/scratch/verify/l2blastspr.py [武器の番号=41] [状態=l2_run_m4_12000.st] [枠=1｜2] [処理=06021FD4]"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
from leynos2_vdp1 import parse, cmds
e = W.e; a = sys.argv[1:]; k = int(a[0]) if a else 41; st = a[1] if len(a) > 1 else 'l2_run_m4_12000.st'; sl = int(a[2]) if len(a) > 2 else 1; H = int(a[3], 16) if len(a) > 3 else 0x06021FD4
u32 = lambda p: e.peek16(p) << 16 | e.peek16(p + 2); P = lambda n: W.OT + 120 * n
W.load(st); e.run(2)
if k: W.setslot(sl, k)
e.run(10); one = None; f0 = 0
for f in range(260):
    e.step(['X' if sl == 1 else 'B'] if f < 2 and k else []); now = [n for n in range(252) if u32(P(n) + 4) == H]
    if one is None and now: one, f0 = now[0], f; print('爆発', one, W.s16(e.peek16(P(one) + 32)) / 16, W.s16(e.peek16(P(one) + 34)) / 16, '絵 %08X' % u32(P(one) + 48))
    if one is None: continue
    if u32(P(one) + 4) != H: print('終わり', f - f0); break
    s = [('%X' % c['src'], c['w'], '%X' % c['colr'], abs(c['xy'][1][0] - c['xy'][0][0]), abs(c['xy'][2][1] - c['xy'][1][1]), (c['xy'][0][0] + c['xy'][2][0]) / 2, (c['xy'][0][1] + c['xy'][2][1]) / 2) for c in cmds(parse(e.save())[0]) if 0x71000 <= c['src'] < 0x76000 and c['colr'] >> 4 == 0x212]
    print(f - f0, len(now), s[:5], len(s))
