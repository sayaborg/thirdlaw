"""検証 355：レイノスの機体を降ろす物（$31F6）が、降ろす前に撃破された時、機体（$4E8E）が出るかを見る。 python3 lylowerkill.py 出てから何 f で撃破するか"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s32, D
K = int(sys.argv[1]); e = emu(); e.load(open(D + 'st_auto4_EAB2.bin', 'rb').read())
def w(a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
m = mem(e); HP = w16(m, 0xB044); A = None; b = 0
for f in range(2600):
    w(0xF0BC, 0x200 if A is None else 0); w(0xB044, HP)
    if A and f - b == K: w(A + 0x14, 0xFF00 | int(m[A + 0x15]))
    e.step([]); m = mem(e); L = {a: w16(m, a) for a in range(0xB3A0, 0xB558, 0x2C)}
    if A is None:
        for a, h in L.items():
            if h == 0x31F6: A, b, prev = a, f, dict(L); break
        continue
    new = [('%X' % h, s32(m, a + 12), s32(m, a + 8), s32(m, a + 0x1E), s32(m, a + 0x22), int(m[a + 0x14])) for a, h in L.items() if h == 0x4E8E and prev.get(a) != h and prev.get(a) == 0]
    if f - b in (K - 1, K, K + 1, K + 4) or new: print('撃破', K, 'f', f - b, '運ぶ物 %X' % L[A], '横', s32(m, A + 12), '縦', s32(m, A + 8), '耐久', int(m[A + 0x14]), '印 %X' % m[A + 0x26], '出た機体', new)
    prev = L
    if L[A] == 0: print('消えた f', f - b); break
