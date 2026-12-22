"""検証 296：選んである武器（枠 2 番）を替えて、倍率の目標 $060202F8 と今の倍率 $06018A14 を読む。行 +37 × 16 になるか。
  python3 romtools/scratch/verify/l2wzoom.py [状態 ...]"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
e = W.e
for st in sys.argv[1:] or ['l2_m1_play.st']:
    out = []
    W.load(st); e.run(2); cur = e.peek8(0x060FB7E7); s0 = e.peek8(0x060FB7E0 + cur) if cur < 10 else cur
    print(st, '選んである枠', cur, s0, '武器', e.peek16(W.SLOT + 64*s0) >> 8 if s0 < 8 else '-', '目標', e.peek16(0x060202F8), '今', e.peek16(0x06018A14), '印 7FE', '%02x' % e.peek8(0x060FB7FE))
    if s0 > 7: continue
    for k in (13, 11, 12, 28, 35, 51, 52, 53, 41):
        W.load(st); e.run(2); W.setslot(s0, k); e.run(3); t = e.peek16(0x060202F8); e.run(150)
        out.append('%s +37=%d ×16=%d 目標%d 今%d' % (W.N[str(k)], W.R[str(k)][18] & 255, (W.R[str(k)][18] & 255)*16, t, e.peek16(0x06018A14)))
    print('  ' + '\n  '.join(out))
# 任務の途中で武器を持ちかえる（任務 1、Y＝散弾）と、武器を持たない状態で作られていた任務 5 に任務 1 の装備を写した時
W.load('l2_m1_play.st'); e.run(2); tr = []
for f in range(60):
    e.step(['Y'] if f < 4 else [])
    if f % 10 == 0 or f == 59: tr.append((f, e.peek16(0x060202F8), e.peek16(0x06018A14)))
print('任務 1 で Y（f, 目標, 今）', tr)
W.load('l2_m1_play.st'); e.run(2); kit = [e.peek8(W.SLOT + i) for i in range(0x200)]
for n in ('l2_begin_m5.st', 'l2_run_m5_1500.st'):
    W.load(n); e.run(2); a = (e.peek16(0x060202F8), e.peek8(0x060FB7E7))
    for i, v in enumerate(kit): e.poke8(W.SLOT + i, v)
    e.run(150); print(n, '装備なし（目標, 選ぶ枠）', a, '→ 装備を写すと 目標', e.peek16(0x060202F8), '今', e.peek16(0x06018A14))
print('装備が無い時の行 $0602A74C の +37 =', e.peek8(0x0602A74C + 37))
