"""検証 360：ヴァルケンの敵の機体が、着地の段にいる間も撃つかを実機で数える。武器 $84:9FD5 の弾（ひな形 $83:9281）が枠に出た f の、一番近い機体の段を記す
   python3 vlandshot.py 状態 f [lift]   lift：地上の段に 90 f いた機体を 60 px 持ち上げて着地を起こす。自機の耐久は戻す"""
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
SETS = {0x93D1: '10', 0xA093: '36', 0xC342: '66', 0xC3B2: '68', 0xC736: '6E'}
rom = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read()
RW = lambda a: rom[0x18000 + (a & 0x7FFF)] | rom[0x18000 + (a & 0x7FFF) + 1] << 8
BH = RW(0x9281); e = Emu('v'); e.load(open('assets/original/romdata/states/' + sys.argv[1] + '.bin', 'rb').read()); LIFT = len(sys.argv) > 3
U = lambda r, a: struct.unpack_from('<H', r, a)[0]; S = lambda r, a: struct.unpack_from('<h', r, a)[0]
def put(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
cur = {}; frames = collections.Counter(); shots = collections.Counter(); old = {}; when = []; dist = []
for f in range(int(sys.argv[2])):
    put(0x14D4, 0x100); e.step([]); r = e.ram()[0x7E0000]; near = []
    for s in range(0x1578, 0x17F6, 0x3A):
        k = U(r, s + 0x2A); h = U(r, s)
        if not h or k not in SETS: cur.pop(s, None); continue
        n = {RW(k): '地上', RW(k + 2): '着地'}.get(h, '空中'); c = cur.get(s)
        if not c or c[0] != n: cur[s] = c = [n, f]
        frames[SETS[k], n] += 1; near.append((S(r, s + 0x22), S(r, s + 0x26), SETS[k], n, f - c[1]))
        if LIFT and n == '地上' and f - c[1] == 90: put(s + 0x26, S(r, s + 0x26) - 60)
    new = {}
    for s in range(0x600, 0x1A00, 2):
        if U(r, s) and U(r, s + 2) in (0x8283, 0x8483) and U(r, s) == BH:
            x, y = S(r, s + 0x22), S(r, s + 0x26); new[s] = (x, y); p = old.get(s)
            if (p is None or abs(p[0] - x) + abs(p[1] - y) > 24) and near:
                q = min(near, key=lambda q: abs(q[0] - x) + abs(q[1] - y)); d = abs(q[0] - x) + abs(q[1] - y)
                if d < 70: shots[q[2], q[3]] += 1; dist.append(d); (when.append(q[4]) if q[3] == '着地' else None)
    old = new
print(sys.argv[1], '弾の処理 %04X' % BH); [print('  種類', *k, v, 'f 弾', shots[k]) for k, v in sorted(frames.items())]; print('  着地してから撃つまで f', when[:20], '離れ', dist[:12])
