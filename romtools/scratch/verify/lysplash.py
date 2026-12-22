# レイノス：敵の弾が地形や自機に当たったあとの爆発で、自機がどれだけ減るかを測る（検証 323 章）
# 使い方：python3 romtools/scratch/verify/lysplash.py。敵の弾の枠に処理と威力を書いて、自機の横 dx・上 up px から落とす（状態 st_stage2_play、立っている）
import sys; sys.path.insert(0, 'romtools')
from leynos_watch import emu, mem, w16, D
e = emu(); st = open(D + 'st_stage2_play.bin', 'rb').read(); s16 = lambda v: v - 65536 if v > 32767 else v
put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>i2', v - 65536 if v > 32767 else v); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
EX = (0x7A30, 0x7A24, 0x7992, 0x796C)
for name, h, pw in (('飛ぶ敵の爆弾', 0x6FE4, 2), ('砲弾', 0x567E, 3), ('山なりの砲弾', 0x680E, 5), ('追う弾', 0x6876, 3), ('最後の番人の弾', 0x6E48, 3), ('ふつうの弾', 0x6ECA, 1)):
    for dx in (0, 14):
        e.load(st); e.run(1)
        for f in range(50):
            for a in range(0xB3A0, 0xB558, 0x2C): put(a, 0)
            for a in range(0xA950, 0xB030, 0x2C): put(a, 0)
            e.step([])
        m = mem(e); byte(0xB044, 100); a = 0xAE78
        for o in range(0, 0x2C, 2): put(a + o, 0)
        put(a, h); put(a + 2, 0x27); put(a + 8, w16(m, 0xB038) - (30 if dx == 0 else 0)); put(a + 0xC, w16(m, 0xB03C) + dx); byte(a + 0x13, pw); put(a + 0x18, 0x100); put(a + 0x22, 2)
        hp = 100; L = []; ex = {}
        for f in range(90):
            e.step([]); m = mem(e)
            for x in range(0xB3A0, 0xB558, 0x2C): put(x, 0)
            for x in range(0xA950, 0xB030, 0x2C):
                if w16(m, x) in EX: ex.setdefault('%X' % w16(m, x), set()).add(x)
            v = int(m[0xB044])
            if v < hp: L.append('f%d −%d' % (f, hp - v))
            hp = v
        print(name, '%04X' % h, '横', dx, '→', L or 'なし', '爆発', {k: len(v) for k, v in ex.items()})
