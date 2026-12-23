# レイノス：5 面目の強い機体（$4FCE）と 8c の 2 回目の相手（$5240）が画面へ入る所・動き（検証 458 章）。使い方：python3 -W ignore lyenter58.py 5|8c
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
e = emu(); big = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF); s = lambda v: v - 65536 if v & 32768 else v; k = sys.argv[1]; T = None; seen = {}
H = {'5': (0x4FCE, 0x50A8), '8c': (0x5240, 0x5368)}[k]; e.load(open(D + {'5': 'st_stage5_play', '8c': 'st_scene8c'}[k] + '.bin', 'rb').read()); txt = None
for f in range(4000):
    m = mem(e); e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 100)
    if k == '5':
        if 100 <= f < 260 and w16(m, 0x8076) > 60: big(0xF096, 640); big(0xB03C, 808 - 640)   # 味方（地図の 808）に触れる所へ
        if w16(m, 0x8076) in range(200, 7000) and T is None and f > 500: big(0x8076, 7100)
    elif T is None: big(0xF096, 500 + 2 * max(0, f - 60)); big(0xF098, 1330); big(0xB03C, 160); big(0xB038, 100)
    for a in range(0xB3A0, 0xB559, 0x2C):
        h = w16(m, a)
        if H[0] <= h < H[1] and T is None: T = (a, w16(m, 0x8076)); last = -1; print('出た f', f, '画面', w16(m, 0xF096), w16(m, 0xF098), '時計', w16(m, 0x8076))
    if T and T[0]:
        a, f0 = T; n = w16(m, 0x8076) - f0   # 会話の間は時計が止まるので、時計で数える
        if n != last and (n < 4 or n % 20 == 0): last = n; print('＋%d' % n, '%04X' % w16(m, a), '画面の', s(w16(m, a + 0xC)), s(w16(m, a + 8)), '速さ', s(w16(m, a + 0x1E)) + w16(m, a + 0x20) / 65536, s(w16(m, a + 0x22)) + w16(m, a + 0x24) / 65536, '耐久', w16(m, a + 0x14) >> 8, 'カメラ', w16(m, 0xF096), w16(m, 0xF098), '自機', s(w16(m, 0xB03C)), s(w16(m, 0xB038)))
        if n > 260: break
    t = w16(m, 0xDA1A) << 16 | w16(m, 0xDA1C)
    if t != txt and t: print('f', f, '文 %X' % t); txt = t
    e.step(['A'] if f % 12 < 3 else [])
