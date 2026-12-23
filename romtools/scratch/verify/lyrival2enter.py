# レイノス 8c の 2 回目の相手（$5240）が画面の外に置かれてから戦いが始まるまで（検証 458 章）。8c の道（leynos_verify の nav）で自然に進む。
# 使い方：python3 -W ignore lyrival2enter.py [出てから自機を止めるなら stop]
import sys; sys.path[:0] = ['romtools']
from leynos_verify import nav
from leynos_watch import emu, mem, w16, D
e = emu(); e.load(open(D + 'st_scene8c.bin', 'rb').read()); e.run(1); s = lambda v: v - 65536 if v & 32768 else v; STOP = 'stop' in sys.argv
bot = nav('8c', [(73, 128), (1250, 1430), (2400, 1390)], gravity=False, margin=(10, 14)); T = None; h0 = 0; m = mem(e)
for f in range(5000):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); e.step([] if T and STOP else bot(f, m)); m = mem(e)
    if T is None:
        for a in range(0xB3A0, 0xB559, 0x2C):
            if w16(m, a) == 0x5240: T = a, f
    if T:
        a, f0 = T; h = w16(m, a); n = f - f0
        if n < 3 or n % 40 == 0 or h != h0: print('＋%d' % n, '%04X' % h, '画面の', s(w16(m, a + 0xC)), s(w16(m, a + 8)), '速さ', round(s(w16(m, a + 0x1E)) + w16(m, a + 0x20) / 65536, 3), round(s(w16(m, a + 0x22)) + w16(m, a + 0x24) / 65536, 3), '耐久', m[a + 0x14], 'カメラ', w16(m, 0xF096), w16(m, 0xF098), '自機の画面', s(w16(m, 0xB03C)), s(w16(m, 0xB038)), '時計', w16(m, 0x8076))
        h0 = h
        if n > 700: break
