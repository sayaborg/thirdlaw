# レイノス：敵の艦が出す物（$592A、威力 3）が自機に当たった時の傷を、来る速さを変えて測る（検証 322 章）。1 f に 4 点を調べ、当たった点の数だけ引く
# 使い方：python3 romtools/scratch/verify/lycruisershot.py
import sys; sys.path.insert(0, 'romtools')
from leynos_watch import emu, mem, w16, D
e = emu(); st = open(D + 'st_stage2_play.bin', 'rb').read()
put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>i2', v - 65536 if v > 32767 else v); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
for vx in (0, 2, 4, 6):
    for dy in (-4, 6):
        for up in (0, 1):
            e.load(st); e.run(1)
            for f in range(40):
                for a in range(0xB3A0, 0xB558, 0x2C): put(a, 0)
                for a in range(0xACC0, 0xB030, 0x2C): put(a, 0)
                e.step([])
            m = mem(e); byte(0xB044, 100); a = 0xAE78
            for o in range(0, 0x2C, 2): put(a + o, 0)
            put(a, 0x592A); put(a + 6, up); put(a + 8, w16(m, 0xB038) + dy); put(a + 0xC, w16(m, 0xB03C) + 40); byte(a + 0x13, 3); put(a + 0x18, 1); put(a + 0x1E, -vx)
            for f in range(60):
                e.step([]); m = mem(e)
                for x in range(0xB3A0, 0xB558, 0x2C): put(x, 0)
                h = int(m[0xB044])
                if h < 100: break
            print('始めの速さ', -vx, '縦', dy, '向き', up, '→ %d f 目に −%d' % (f, 100 - h))
