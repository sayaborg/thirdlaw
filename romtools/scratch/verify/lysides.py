# レイノス：自機側の枠（$B030〜$B1E8）と敵の枠（$B3A0〜$B558）に、どの処理の物が出るかを場面ごとに数える（検証 314 章）。python3 lysides.py 状態 [f 数] [絵を出す処理番地 出力先]
import collections, os, struct, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from emu import Emu
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets/original/romdata/states/leynos/')
N = int(sys.argv[2]) if len(sys.argv) > 2 else 3000; e = Emu('l'); e.load(open(D + sys.argv[1], 'rb').read()); C = {'自機側': collections.Counter(), '敵': collections.Counter()}; old = {}; pos = {}
for f in range(N):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
    e.step((['RIGHT'] if f % 400 < 330 else ['LEFT']) + (['B'] if f % 90 < 25 else []) + (['A'] if f % 6 < 3 else []))
    b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; now = {}
    for nm, a0, a1 in (('自機側', 0xB05C, 0xB1E8), ('敵', 0xB3A0, 0xB558)):
        for a in range(a0, a1, 0x2C):
            h = now[a] = struct.unpack_from('>H', b, a)[0]
            if h and old.get(a) != h: C[nm]['%04X' % h] += 1
            if h: y, x = struct.unpack_from('>h2xh', b, a + 8); pos.setdefault((nm, '%04X' % h), []).append((f, x, y))
            if h and len(sys.argv) > 4 and h == int(sys.argv[3], 16) and len(pos[nm, '%04X' % h]) == 20:
                from PIL import Image; Image.fromarray(e.em.get_screen()).save(sys.argv[4])
    old = now
for nm in C: print(sys.argv[1], nm, dict(C[nm]))
if '4AAC' in C['自機側']: q = pos['自機側', '4AAC']; print('4AAC', len(q), 'f', q[0], q[len(q) // 2], q[-1])
