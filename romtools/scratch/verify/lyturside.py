# レイノス：実機の建物の砲台（$63DC・$644E・$64C6）を地図の置き場所と突き合わせ、撃った弾の向きを置く処理ごとに数える（検証 440 章）
# 使い方：python3 romtools/scratch/verify/lyturside.py 場面 状態 f数。画面の送りは、枠の位置と置き場所の差がいちばん多くそろう値で決める
import collections, json, os, struct, subprocess, sys
sys.path.insert(0, 'romtools')
from emu import Emu
sc, st, N = sys.argv[1], sys.argv[2], int(sys.argv[3])
P = json.loads(subprocess.check_output(['node', '-e', "console.log(JSON.stringify(require('./assets/original/leynosdata.js').LEYNOS['%s'].placed))" % sc]))
KIND = {0x63DC: ('CB1A',), 0x644E: ('CB44', 'CB56'), 0x64C6: ('CB9E', 'CBAA')}; ALL = sum(KIND.values(), ())
P = [p for p in P if p[2] in ALL]
e = Emu('l'); e.load(open('assets/original/romdata/states/leynos/' + st + '.bin', 'rb').read())
C = collections.defaultdict(collections.Counter); old = [0] * 10; seen = {}; n = 0
for f in range(N):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
    k = ['RIGHT'] if f % 480 < 300 else ['LEFT'] if f % 480 < 420 else []
    if f % 90 < 25: k = k + ['B']
    e.step(k); b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]
    W = lambda a: struct.unpack_from('>H', b, a)[0]; S = lambda a: struct.unpack_from('>h', b, a)[0]; L = lambda a: struct.unpack_from('>i', b, a)[0] / 65536
    T = [(o, W(o), S(o + 0xC), S(o + 8)) for o in range(0xB3A0, 0xB558, 0x2C) if W(o) in KIND]
    s = [W(0xAE78 + 0x2C * i) for i in range(10)]
    if len(T) >= 3:
        V = collections.Counter((p[0] - x, p[1] - y) for _, h, x, y in T for p in P if p[2] in KIND[h])
        (cam, c), = V.most_common(1)
        near = sum(v for q, v in V.items() if abs(q[0] - cam[0]) <= 1 and abs(q[1] - cam[1]) <= 1)
        if near >= 3 and near >= len(T) - 1:
            n += 1
            for o, h, x, y in T:
                m = [p for p in P if p[2] in KIND[h] and abs(p[0] - x - cam[0]) <= 2 and abs(p[1] - y - cam[1]) <= 2]
                if len(m) != 1: continue
                seen[tuple(m[0][:3])] = 1
                for i in range(10):
                    q = 0xAE78 + 0x2C * i
                    if s[i] and not old[i] and abs(L(q + 0xC) - x) <= 1 and abs(L(q + 8) - y) <= 1: C[m[0][2]]['%.1f,%.1f' % (L(q + 0x1E), L(q + 0x22))] += 1
    old = s
print(sc, st, 'そろった f', n, '見た台', dict(collections.Counter(k[2] for k in seen)))
for k, v in sorted(C.items()): print('  ', k, '（右,下）', ' '.join('%s×%d' % t for t in v.most_common()))
