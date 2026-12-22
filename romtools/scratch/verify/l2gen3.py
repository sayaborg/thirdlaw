# レイノス2：任務 2 の基地の「敵を出す物」（gen3 $060A8F84）が出す艇の、出た高さと高さの下の限り（検証 374 章）。居る艇を消して枠を空け、次に出た艇を見る
# 使い方：python3 romtools/scratch/verify/l2gen3.py f
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
F = int(sys.argv[1]); e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m2_base.st', 'rb').read()); e.run(1)
OT = 0x06018824; s = lambda v: v - 65536 if v > 32767 else v; L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2); s32 = lambda v: v - (1 << 32) if v >> 31 else v; base = lambda: s32(L(0x06018A00)); Y = lambda n: (s(e.peek16(OT + 120 * n + 0x22)) + base()) / 16
G = [n for n in range(81, 113) if L(OT + 120 * n + 4) == 0x060A8F84]; print('出す物', [(n, Y(n), 'x', s(e.peek16(OT + 120 * n + 0x20)) / 16, '残り', e.peek8(OT + 120 * n - 36)) for n in G])
for n in (81, 82, 83, 84, 85, 86):
    for i in range(4): e.poke8(OT + 120 * n + 4 + i, 0)
seen = {}
for f in range(F):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188); e.step([])
    for n in range(81, 100):
        o = OT + 120 * n; k = L(o + 4)
        if k in (0x060A05D4, 0x060A0708) and k != seen.get(n): print('f', f, '物', n, '%X' % k, '高さ', Y(n), '横', s(e.peek16(o + 0x20)) / 16, '値 r10＋16', s32(L(o - 20)) / 16, '目標 r10＋20', s32(L(o - 16)) / 16)
        seen[n] = k
        if k == 0x060A0708 and f % 60 == 0: print('   f', f, n, '高さ', Y(n), '目標', s32(L(o - 16)) / 16)
