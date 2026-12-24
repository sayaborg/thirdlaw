"""検証 551：レイノス2 の任務の始まりの倍率と画面の中心（実）。l2_begin_* は装備の無い状態なので、任務 1 の装備（l2_m1_play の枠）を写してから数える。python3 l2beginzoom.py 任務 [f の数] [0＝写さない]"""
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; u = lambda p: e.peek16(p) << 16 | e.peek16(p + 2); s32 = lambda p: (u(p) + (1 << 31) & 0xFFFFFFFF) - (1 << 31)
m = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 240; K = len(sys.argv) < 4 or sys.argv[3] != '0'
W.load('l2_m1_play.st'); e.run(2); kit = [e.peek8(W.SLOT + i) for i in range(0x200)]; sel = e.peek8(0x060FB7E7)
W.load('l2_begin_m%s.st' % m)
if K: [e.poke8(W.SLOT + i, v) for i, v in enumerate(kit)]; e.poke8(0x060FB7E7, sel)
print('任務 %s 装備 %s' % (m, '写した' if K else '無し')); q = None
for f in range(N + 1):
    z = e.peek16(0x06018A14)
    if f in (0, 1, 2, 3, 5, 10, 20, 30, 38, 45, 60, 80, 120, 160, 200, 240) or (z != q and z == 320):
        n = [k for k in list(range(9, 19)) + list(range(81, 113)) if u(W.OT + 120 * k + 4) not in (0, 0x06034FB8)]
        print('  f%d 倍率 %d 目標 %d 中心−自機 (%.1f, %.1f) 中心の縦 %.1f 物 %d' % (f, z, e.peek16(0x060202F8), (s32(0x0602F954) - s32(0x060189FC)) / 16 - 1024, (s32(0x0602F958) - s32(0x06018A00)) / 16 - 1024, s32(0x0602F958) / 16 - 1024, len(n)))
    q = z; e.step([])
