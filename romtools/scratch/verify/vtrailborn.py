# ヴァルケン：飾りが生まれた f に、同じ場所の近くにいる持ち主の番地と、持ち主からの px を数える（検証 510）。使い方：python3 vtrailborn.py 状態 飾りの番地:絵の表の始め:終わり,… 持ち主の番地,… [f] [場面17=1 なら胸の部品を壊す]
import sys, collections, struct; sys.path[:0] = ['romtools']
from emu import Emu
st, D, O = sys.argv[1], [tuple(int(v, 16) for v in q.split(':')) for q in sys.argv[2].split(',')], [int(v, 16) for v in sys.argv[3].split(',')]; N = int((sys.argv + ['900'] * 5)[4]); s17 = len(sys.argv) > 5
e = Emu('v'); e.load(open(f'assets/original/romdata/states/{st}.bin', 'rb').read()); R = lambda: bytes(e.ram()[0x7E0000]); U = lambda r, a: struct.unpack_from('<H', r, a)[0]; S = lambda r, a: struct.unpack_from('<h', r, a)[0]; put = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
SL = [*range(0x854, 0x14CA, 0x3A), *range(0x1578, 0x2058, 0x3A)]; prev = {}; C = collections.defaultdict(list); there = collections.Counter(); life = collections.defaultdict(collections.Counter); age = {}
for f in range(N):
    put(0x14D4, 400); r = R()
    if s17: put(0x14EC, 100); put(0x14F0, 100)
    if s17 and f == 700: put(0x16D4 + 0xA, -1)
    e.step((['A'] if f % 16 < 3 else []) if s17 and S(r, 0x1B7A) else []); r = R(); own = [(U(r, a), S(r, a + 0x22), S(r, a + 0x26)) for a in SL if U(r, a) in O]
    for h, *_ in own: there[h] += 1
    for a in SL:
        k = next((i for i, (h, lo, hi) in enumerate(D) if U(r, a) == h and lo <= U(r, a + 0x10) < hi), None); n = U(r, a + 0x12)
        if k is None or prev.get(a, (None, 0))[0] != k or n < prev[a][1]:
            if a in age: life[age[a][0]][f - age[a][1]] += 1; del age[a]
            if k is not None:
                age[a] = (k, f); x, y = S(r, a + 0x22), S(r, a + 0x26); near = min(own, key=lambda o: abs(o[1] - x) + abs(o[2] - y), default=None); C[(k, near and near[0])].append((x - near[1], y - near[2]) if near else (0, 0))
        prev[a] = (k, n)
print(st, '持ち主のいた f の数', {'%04X' % k: v for k, v in there.items()})
for (k, h), v in sorted(C.items(), key=str): print('飾り %04X:%04X' % D[k][:2], '近い持ち主', h and '%04X' % h, '数', len(v), '横', min(q[0] for q in v), '〜', max(q[0] for q in v), '縦（下が＋）', min(q[1] for q in v), '〜', max(q[1] for q in v), '続く f', dict(life[k].most_common(3)))
