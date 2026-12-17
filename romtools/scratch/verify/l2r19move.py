"""検証 214：任務 6 の 68 機の敵 R19（毎 f の処理 $060A67D4）の位置の動き（実）。自機は動かさない（位置は自機からの相対）。
  物ごとに、始めの位置からの最大のずれと、ほかの物と同じだけ動いたか（親に付いて動くか）を並べる。python3 l2r19move.py 状態… f数"""
import sys, collections; sys.path.insert(0, '/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2); s16 = lambda v: v - 65536 if v >= 32768 else v
N = int(sys.argv[-1])
for st in sys.argv[1:-1]:
    e.load(open('/home/claude/rom/saturn_save/' + st, 'rb').read()); e.run(1)
    first = {}; mx = collections.defaultdict(float); tr = collections.defaultdict(list)
    for f in range(N):
        e.poke8(0x060189A8, 9000 >> 8); e.poke8(0x060189A9, 9000 & 255); e.step([])
        px, py = s16(e.peek16(0x06018994 + 24)), s16(e.peek16(0x06018994 + 26))
        for k in range(4, 113):
            b = OT + 120 * k
            if L(b + 4) != 0x060A67D4: continue
            x, y = s16(e.peek16(b + 0x20)) - px, s16(e.peek16(b + 0x22)) - py
            first.setdefault(k, (x, y)); d = ((x - first[k][0]) ** 2 + (y - first[k][1]) ** 2) ** .5 / 16
            mx[k] = max(mx[k], d); tr[k].append((x - first[k][0], y - first[k][1]))
    moved = [k for k in mx if mx[k] > 0]
    print(st, 'R19 の数', len(mx), '動かない', len(mx) - len(moved), '動いた', [(k, round(mx[k], 1)) for k in moved][:20])
