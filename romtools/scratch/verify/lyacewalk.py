"""検証 539：レイノス 5 面目の強い機体（$4F56・$4FCE）の横の動きと、画面の外へ出た時（実）。自機の操作は引数の向き。合流 → 時計 $8076 を 7150 へ進める（ly5end.py と同じ）。
 python3 lyacewalk.py 押す向き（NONE・LEFT・RIGHT） [毎 f の耐久を保つ 1]"""
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, D
hold = sys.argv[1]; e = emu(); e.load(open(D + 'st_stage5_play.bin', 'rb').read()); e.step([])
def put(a, v, n=2):
    for i in range(n): e.data.memory.assign(0xFF0000 + a + i, '|u1', (v >> (8 * (n - 1 - i))) & 255)
met = ace = None; last = None; talk = []; f0 = 0; out = []
for f in range(20000):
    e.step(talk if talk else ([hold] if ace and hold != 'NONE' else [])); m = mem(e); T = w16(m, 0x8000) == 1 and 0x5000 <= w16(m, 0x8002) < 0x7000
    talk = [['A'], ['B'], ['C'], ['START']][f // 8 % 4] if T and f % 8 < 4 else []; put(0xB044, 16, 1)
    if met is None:
        for a in range(0xB05C, 0xB558, 0x2C):
            if w16(m, a) == 0x4298: [put(a + k, w16(m, 0xB030 + k)) for k in (8, 12)]
            if w16(m, a) == 0x4332: met = f; break
        continue
    if w16(m, 0x8076) == 40: put(0x8076, 7150)
    if ace is None:
        for a in range(0xB3A0, 0xB558, 0x2C):
            if w16(m, a) in (0x4F56, 0x4FCE): ace = a; f0 = f
    if ace:
        a = ace; h = w16(m, a); put(a + 0x14, 24, 1) if h in (0x4F56, 0x4FCE) else 0; x = s16(w16(m, a + 0xC)); n = w16(m, a + 0x28); s = '%X 種類%d 数%d 画面 %d,%d 地図 %d 自 %d 速 %.2f' % (h, m[a + 0x15], n, x, s16(w16(m, a + 8)), x + w16(m, 0xF096), s16(w16(m, 0xB03C)), s16(w16(m, a + 0x1E)) + w16(m, a + 0x20) / 65536)
        if h not in (0x4F56, 0x4FCE) and last in (0x4F56, 0x4FCE): print('去る', f - f0, s)
        elif not T and n % 100 == 0 and n != (out[-1] if out else -1): out.append(n); print(s)
        last = h
        if w16(m, 0xB750): print('成功', f - f0); break
