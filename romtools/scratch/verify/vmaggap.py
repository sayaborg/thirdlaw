# ヴァルケン：VULCAN のレベルごとの、撃つ間と「弾倉の最後の 1 発 → 次の 1 発」の間（検証 419 章）。弾倉の数え $7E005C が減る f で見る
#  使い方：python3 romtools/scratch/verify/vmaggap.py 状態…
import sys; sys.path.insert(0, 'romtools')
from emu import Emu
from collections import Counter
e = Emu('v')
for st in sys.argv[1:]:
    for L in (1, 2, 3):
        e.load(open('assets/original/romdata/states/' + st + '.bin', 'rb').read()); e.data.memory.assign(0x7E0066, '|u1', L)
        prev = None; sh = []
        for f in range(700):
            e.step(['Y']); m = e.ram()[0x7E0000]; v = int(m[0x5C]) | int(m[0x5D]) << 8
            if prev is not None and v < prev: sh.append(f)
            prev = v
        g = [b - a for a, b in zip(sh, sh[1:])]
        print(st, 'レベル', int(m[0x66]), '撃つ間', Counter(g).most_common(4), '長い間が出る番め', [i + 1 for i, x in enumerate(g) if x > 12])
