# レイノス 7b：大きい艦 $6A18 が 128 f ごとに出す浮く砲台 $5A34 → $5A4A を測る（検証 314 章）
import os, struct, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from emu import Emu
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets/original/romdata/states/leynos/')
e = Emu('l'); e.load(open(D + 'st_scene7b.bin', 'rb').read()); old = {}; T = {}; n = 0; shots = []
for f in range(1500):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); e.step(['LEFT'] if f < 60 else [])
    b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; H = lambda a: struct.unpack_from('>H', b, a)[0]; S = lambda a: struct.unpack_from('>h', b, a)[0]
    ship = next((a for a in range(0xB3A0, 0xB558, 0x2C) if H(a) == 0x6A18), None); now = {}
    for a in range(0xB3A0, 0xB558, 0x2C):
        h = now[a] = H(a)
        if h == 0x5A34 and old.get(a) != h: T[a] = [f, H(0x804C) & 0x7F, S(a + 12) - S(ship + 12) if ship else None, S(a + 8) - S(ship + 8) if ship else None, b[a + 0x14], []]
        if a in T and h in (0x5A34, 0x5A4A): T[a][5].append((f - T[a][0], '%04X' % h, S(a + 12) - (S(ship + 12) if ship else 0), S(a + 8) - (S(ship + 8) if ship else 0)))
        elif a in T:
            q = T.pop(a); n += 1
            if n < 8: k = next((i for i, v in enumerate(q[5]) if v[1] == '5A4A'), None); print('出た f %d 時計&7F %d 艦から %s %s 耐久 %d' % tuple(q[:5]), '5A4A に変わる', k, '生きた', len(q[5]), [q[5][i][2:] for i in range(0, len(q[5]), 32)])
    for a in range(0xAE78, 0xB030, 0x2C):
        h = now[a] = H(a)
        if h and old.get(a) != h:
            for t in T:
                if abs(S(a + 12) - S(t + 12)) < 8 and abs(S(a + 8) - S(t + 8)) < 8: shots.append((f, '%04X' % h, f - T[t][0], S(a + 0x1E) + H(a + 0x20) / 65536, S(a + 0x22) + H(a + 0x24) / 65536))
    old = now
print('弾', len(shots), [(q[1], q[2], round(q[3], 2), round(q[4], 2)) for q in shots[:16]])
for a, q in T.items(): k = next((i for i, v in enumerate(q[5]) if v[1] == '5A4A'), None); print('終わりまで居た：出た f %d 時計&7F %d 艦から %s %s 耐久 %d' % tuple(q[:5]), '5A4A に変わる', k, [q[5][i][2:] for i in range(0, len(q[5]), 64)])
