"""検証 351：レイノスのくじで出る物が、画面のどこに出るか（横＝＋C、縦＝＋8。画面の座標）を実機で集める。
 出やすさ $F0BC を上げてくじを速く回し、出た物は 1 f で枠から消して枠を空ける（位置の決まりには触らない）。 python3 lyspawnpos.py 状態 f"""
import sys, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s32, D
S, F = sys.argv[1], int(sys.argv[2]); e = emu(); e.load(open(D + S + '.bin', 'rb').read())
def w(a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
R = collections.defaultdict(list); prev = {}
for f in range(F):
    w(0xF0BC, 0x1000); e.step([]); m = mem(e)
    for a in range(0xA950, 0xB710, 0x2C):
        h = w16(m, a)
        if h and not prev.get(a): R[h].append((s32(m, a + 0xC), s32(m, a + 8), s32(m, a + 0x1E), s32(m, a + 0x22), '%X' % a)); 
        if h and a >= 0xB030 and h in (0x582A, 0x2E3A, 0x40EC, 0x4E46, 0x4E6A, 0x50B8, 0x599C, 0x5A6C, 0x4E8E, 0x2AB8, 0x2916, 0x31F6, 0x2EEA, 0x576A, 0x5368, 0x5720, 0x404A, 0x3060, 0x4ED8, 0x4EF0, 0x4EA6, 0x33F0, 0x544E, 0x4058, 0x408C, 0x412E, 0x2B1C): w(a, 0); h = 0
        prev[a] = h
for h, l in sorted(R.items()):
    if h in (0x582A, 0x2E3A, 0x40EC, 0x4E46, 0x4E6A, 0x50B8, 0x599C, 0x5A6C, 0x4E8E, 0x2AB8, 0x2916, 0x31F6, 0x2EEA, 0x576A, 0x5368, 0x3060, 0x4ED8, 0x4EF0, 0x4EA6, 0x33F0, 0x544E, 0x4058, 0x408C, 0x412E, 0x2B1C): print(S, '%X' % h, len(l), '横', sorted({int(q[0]) for q in l})[:40], '縦', sorted({int(q[1]) for q in l}), '速さ', collections.Counter((round(q[2], 3), round(q[3], 3)) for q in l).most_common(3))
