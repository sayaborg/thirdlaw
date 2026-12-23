# レイノス：歩く敵の砲弾 $567E が前から当たった時の傷の合計を、高さと拍子を変えて実機で測る（検証 493 章。323.2 の続き）。使い方：python3 lyshellhit.py
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
e = emu(); st = open(D + 'st_stage2_play.bin', 'rb').read(); put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v & 65535); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
for side, key in ((1, []), (-1, []), (-1, ['RIGHT'])):   # side：弾の来る側（1 右、−1 左）。右は地形の段が近く、高さ 0 より下の弾は段に当たる
    for dy in (-20, -16, -12, -8, -4, 0, 4, 8, 12, 16):
        T = []
        for lead in (0, 4, 8, 12):
            e.load(st)
            def clear(keep=()):
                for a in range(0xB3A0, 0xB558, 0x2C): put(a, 0)
                m = mem(e)
                for a in range(0xA950, 0xB030, 0x2C):
                    if w16(m, a) not in keep: put(a, 0)
            for f in range(50 + lead): clear(); e.step([])
            m = mem(e); byte(0xB044, 100); a = 0xAE78
            for o in range(0, 0x2C, 2): put(a + o, 0)
            put(a, 0x567E); put(a + 2, 0x27); put(a + 8, w16(m, 0xB038) - dy); put(a + 0xC, w16(m, 0xB03C) + 36 * side); put(a + 6, side < 0); byte(a + 0x13, 3); put(a + 0x18, 0x100); hp = 100; L = []
            for f in range(100):
                e.step(key if f > 10 else []); clear((0x567E, 0x7A30, 0x7A24, 0x7992, 0x796C)); v = int(mem(e)[0xB044])
                if v < hp: L.append(hp - v)
                hp = v
            T.append('%d（%s）' % (100 - hp, '＋'.join(map(str, L)) or '—'))
        print('右から' if side > 0 else '左から', '動き', key or '立つ', '高さ', dy, 'px（上が＋）→', '　'.join(T))
