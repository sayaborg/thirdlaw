# レイノス：光の砲 $69DA（8a）・$69C6（8b）が、自機側（$B030〜$B1E8）と敵側（$B3A0〜$B558）のどちらの枠に居て、その光 $2E3A がだれに当たるか（検証 313 章）。python3 lybeam.py 状態 [f 数]
import collections, os, struct, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from emu import Emu
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets/original/romdata/states/leynos/')
N = int(sys.argv[2]) if len(sys.argv) > 2 else 3000; e = Emu('l'); e.load(open(D + sys.argv[1], 'rb').read()); C = collections.Counter(); old = {}; K = [int(x, 16) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else [0x69DA, 0x69C6]
P = [('飾り', 0xA950, 0xACC0), ('自機の弾', 0xACC0, 0xAE78), ('敵の弾', 0xAE78, 0xB030), ('自機側', 0xB030, 0xB1E8), ('敵', 0xB3A0, 0xB558)]
for f in range(N):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
    e.step((['RIGHT'] if f % 400 < 250 else ['LEFT'] if f % 400 < 300 else []) + (['UP'] if f % 200 < 40 else []) + (['B'] if f % 90 < 25 else []))
    b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; now = {}
    for nm, a0, a1 in P:
        for a in range(a0, a1, 0x2C):
            h, y, x = struct.unpack_from('>H', b, a)[0], *struct.unpack_from('>h2xh', b, a + 8)
            if h: now[a] = (nm, h, x, y, struct.unpack_from('>b', b, a + 0x14)[0], b[a + 0x18])
    for a, v in now.items():
        o = old.get(a)
        if v[1] in K and (not o or o[1] != v[1]): C['出た', v[0], '%04X' % v[1]] += 1
        if v[1] == 0x2E3A and (not o or o[1] != v[1]): C['光', v[0], '＋18=%d' % v[5]] += 1
        if o and o[1] == v[1] and v[0] in ('自機側', '敵') and v[4] < o[4]:
            near = [q for q in old.values() if q[1] == 0x2E3A and abs(q[2] - o[2]) < 40 and abs(q[3] - o[3]) < 40]
            if near and a != 0xB030: C['光のそばで減った', v[0], '%04X' % v[1], o[4] - v[4], near[0][0]] += 1
    old = now
for k, v in sorted(C.items(), key=str): print(sys.argv[1], *k, v)
