# レイノス：6b から 6c へ自然に移して（画面と自機を入口 横 4150・縦 472 の先へ置く）、6c の出やすさ $F0BC・時計・くじを見る（検証 456 章）。使い方：python3 -W ignore ly6crate.py
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
e = emu(); e.load(open(D + 'st_scene6b.bin', 'rb').read()); old = None; big = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255); k0 = None
for f in range(5200):
    m = mem(e); byte(0xB044, 100); main = '%X%04X' % (w16(m, 0x8000), w16(m, 0x8002))
    if main == '0EAEA' and 60 <= f < 70: big(0xF096, 4100); big(0xF098, 400); big(0xB03C, 120); big(0xB038, 100)
    q = (w16(m, 0xF0BC), '%X%04X' % (w16(m, 0xF0B8), w16(m, 0xF0BA)), main)
    if q != old: print('f', f, '出やすさ', q[0], 'くじ', q[1], '主', q[2], '時計', w16(m, 0x8076), '画面', w16(m, 0xF096), w16(m, 0xF098)); old = q
    if main == '0EAF6': k0 = k0 or f
    if k0 and f - k0 > 1500: break
    e.step(['A'] if f % 30 < 3 and w16(m, 0xDA1A) else [])
