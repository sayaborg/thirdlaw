# レイノス 8a の横切る艦 $582A：落とす物 $592A の道すじと、艦のそばに出る光 $2E3A を測る（検証 313 章）。python3 lycruiser.py 状態 [f 数] [near]（near：自機を敵の艦と同じ高さの左へ毎 f 置き、前へ撃つ物を見る）
import os, struct, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from emu import Emu
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets/original/romdata/states/leynos/')
N = int(sys.argv[2]) if len(sys.argv) > 2 else 5000; e = Emu('l'); e.load(open(D + sys.argv[1], 'rb').read()); T = {}; old = {}; done = [0, 0, 0]; end = []
for f in range(N):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
    e.step((['RIGHT'] if f % 400 < 200 else ['LEFT']) + (['B'] if f % 90 < 25 else []))
    b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; H = lambda a: struct.unpack_from('>H', b, a)[0]; S = lambda a: struct.unpack_from('>h', b, a)[0]; L = lambda a: struct.unpack_from('>i', b, a)[0] / 65536
    now = {a: H(a) for a in [*range(0xACC0, 0xB1E8, 0x2C), *range(0xB3A0, 0xB558, 0x2C)]}; ships = [(a, S(a + 12), S(a + 8)) for a in now if now[a] == 0x582A]; clk = H(0x804C)
    for a, h in now.items():
        new = h and old.get(a) != h
        if h == 0x592A:
            if new: T[a] = [(H(a + 6), b[a + 0x13], ships and (S(a + 12) - ships[0][1], S(a + 8) - ships[0][2]))]
            T[a].append((L(a + 12), L(a + 8), L(a + 0x1E), L(a + 0x22)))
        elif a in T:
            q = T.pop(a)
            if done[0] < 6: done[0] += 1; print('落とす物 向き %d 威力 %d 艦から %s 生きた %d f' % (*q[0], len(q) - 1), '位置・速さ（1・9・17・33 f）', [tuple(round(v, 3) for v in q[k]) for k in (1, 9, 17, 33) if k < len(q)])
        if h == 0x2E3A and new and ships:
            for s, x, y in ships:
                if abs(S(a + 12) - x) < 90 and abs(S(a + 8) - y) < 12 and done[1 + (s >= 0xB3A0)] < 5: done[1 + (s >= 0xB3A0)] += 1; print('光', '自機の弾' if a < 0xAE78 else '敵の弾', '艦', '味方' if s < 0xB3A0 else '敵', 'ずれ', S(a + 12) - x, S(a + 8) - y, '速さ %.2f' % L(a + 0x1E), '威力', b[a + 0x13], '時計&3F', clk & 0x3F, 'f', f)
    if 'near' in sys.argv:
        for s, x, y in ships:
            if s >= 0xB3A0 and x > 120: e.data.memory.assign(0xFF0000 + 0xB038, '>i2', y + 4); e.data.memory.assign(0xFF0000 + 0xB03C, '>i2', 40)
    old = now
