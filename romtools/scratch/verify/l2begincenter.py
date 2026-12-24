"""検証 551：レイノス2 の任務の始まりの、画面の中心・自機・出ている味方と敵（表の px。中心 − 1024）を毎 f 並べる（実）。python3 l2begincenter.py 任務 [f の数]"""
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; u = lambda p: e.peek16(p) << 16 | e.peek16(p + 2); s32 = lambda p: (u(p) + (1 << 31) & 0xFFFFFFFF) - (1 << 31)
m = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 240; W.load('l2_begin_m%s.st' % m)
for f in range(N + 1):
    if f < 4 or f % 30 == 0 or 34 <= f <= 40:
        n = [k for k in list(range(9, 19)) + list(range(81, 113)) if u(W.OT + 120 * k + 4) not in (0, 0x06034FB8)]
        print('任務%s f%d 中心 (%.1f, %.1f) 自機 (%.1f, %.1f) 目の点 (%.1f, %.1f) 物 %s' % (m, f, s32(0x0602F954) / 16 - 1024, s32(0x0602F958) / 16 - 1024, s32(0x060189FC) / 16 - 1024, s32(0x06018A00) / 16 - 1024, W.s16(e.peek16(0x06018A16)) / 16, W.s16(e.peek16(0x06018A18)) / 16, n))
    e.step([])
