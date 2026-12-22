"""検証 359：ヴァルケンの敵の機体が着地したあと、着地の段（組の ＋02。$82:9EFE・D3C1・DA0B）に何 f いるか、その間の横の動きと撃った数を実機で記録する。
   python3 vland.py 状態 f [lift]   lift を付けると、地上の段に 90 f いた機体を 60 px 持ち上げる（置き方だけ手を入れる）。自機の耐久は戻す"""
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
SETS = {0x93D1: '10', 0xA093: '36', 0xA0C5: '12', 0xBB87: '58', 0xC342: '66', 0xC3B2: '68', 0xC736: '6E', 0xC1E9: '6C', 0xC288: '64'}
rom = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read()
RW = lambda a: rom[0x18000 + (a & 0x7FFF)] | rom[0x18000 + (a & 0x7FFF) + 1] << 8
st, N, LIFT = sys.argv[1], int(sys.argv[2]), len(sys.argv) > 3
e = Emu('v'); e.load(open('assets/original/romdata/states/' + st + '.bin', 'rb').read())
U = lambda r, a: struct.unpack_from('<H', r, a)[0]; S = lambda r, a: struct.unpack_from('<h', r, a)[0]
def put(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
cur = {}; out = collections.defaultdict(list)
for f in range(N):
    put(0x14D4, 0x100); e.step([]); r = e.ram()[0x7E0000]; cam = U(r, 0x19CC)
    for s in range(0x1578, 0x17F6, 0x3A):
        k = U(r, s + 0x2A); h = U(r, s)
        if not h or k not in SETS: cur.pop(s, None); continue
        name = {RW(k): '地上', RW(k + 2): '着地'}.get(h, '空中'); x = cam + S(r, s + 0x22); c = cur.get(s)
        if not c or c[0] != name:
            if c: out[SETS[k], c[0]].append((c[1], f - c[1], round(x - c[2]), c[3], c[4]))
            cur[s] = c = [name, f, x, round(S(r, s + 0x1C + 1) / 256, 2) if name == '着地' else None, 0]
        if LIFT and name == '地上' and f - c[1] == 90 and SETS[k] not in ('6C', '64'): put(s + 0x26, S(r, s + 0x26) - 60)
for (k, n), v in sorted(out.items()):
    if n == '着地' or '--all' in sys.argv: print('種類', k, n, '回数', len(v), '長さ f', collections.Counter(q[1] for q in v).most_common(6), '横に動いた px', [q[2] for q in v][:12])
