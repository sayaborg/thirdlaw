# レイノス 6c：最後の番人（$3620）を倒したあとの動き（$3B38 → $3BB6）を実機で見る（検証 452 章）。番人を自機の右の画面の中へ移し、動き出す印 $8086 を立ててから耐久を −1 にする
# 使い方：python3 -W ignore ly6cend.py [絵の行き先]
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, sb, D
e = emu(); e.load(open(D + 'st_scene6c.bin', 'rb').read()); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
def word(a, v): byte(a, v >> 8); byte(a + 1, v)
u = lambda m, a: w16(m, a) & 0xFFFF; s = lambda v: v - 65536 if v > 32767 else v; T = 0xB3A0; out = sys.argv[1] if len(sys.argv) > 1 else ''; txt0 = 0; k0 = None; n = 0; pt = None
for f in range(2200):
    m = mem(e); byte(0xB044, 16)
    if f == 20: word(0x8086, 1); word(T + 8, s(u(m, 0xB038)) - 8); word(T + 0xC, s(u(m, 0xB03C)) + 100)
    if f == 120: k0 = f; byte(T + 0x14, -1)
    txt = u(m, 0xDA1A) << 16 | u(m, 0xDA1C); e.step(['A'] if txt and f % 16 < 3 else []); m = mem(e)
    if k0 is None: 
        if f % 40 == 0: print('f', f, '処理 %04X' % u(m, T), '画面の位置', s(u(m, T + 0xC)), s(u(m, T + 8)), '自機', s(u(m, 0xB03C)), s(u(m, 0xB038)))
        continue
    if '%X' % txt != pt and u(m, 0xDA1A) : print(' +%d' % (f - k0), '数え', w16(m, 0x8076), '文 %X' % txt)
    pt = '%X' % txt; c = w16(m, 0x8076)
    if u(m, 0xB750) and not txt0: txt0 = 1; print(' +%d' % (f - k0), '数え', c, '成功の旗', u(m, 0xB750))
    if u(m, T) == 0x3BB6 and c != n and c % 10 == 0: print('   数え', c, '待ち', w16(m, T + 0x2A), '画面の位置', s(u(m, T + 0xC)), s(u(m, T + 8)), '速さ %.2f %.2f' % (s(u(m, T + 0x1E)) + u(m, T + 0x20) / 65536, s(u(m, T + 0x22)) + u(m, T + 0x24) / 65536))
    if out and u(m, T) == 0x3BB6 and c != n and c % 30 == 0:
        from PIL import Image; Image.fromarray(e.em.get_screen()).save('%s/6c_%04d.png' % (out, c))
    n = c
    if txt0 and f - k0 > 900: break
