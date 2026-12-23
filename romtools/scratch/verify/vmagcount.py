# ヴァルケン：VULCAN を撃ち切るまでの弾倉の数え $7E005C の動き＝1 つの弾倉で何発か（検証 419 章）。使い方：python3 romtools/scratch/verify/vmagcount.py 状態…
import sys; sys.path.insert(0, 'romtools')
from emu import Emu
e = Emu('v')
for st in sys.argv[1:]:
    e.load(open('assets/original/romdata/states/' + st + '.bin', 'rb').read()); R = lambda a: (lambda m: int(m[a]) | int(m[a + 1]) << 8)(e.ram()[0x7E0000])
    seq = []; prev = R(0x5C)
    for f in range(420):
        e.step(['Y']); v = R(0x5C)
        if v != prev: seq.append((f, prev, v)); prev = v
    runs = []; n = 0
    for f, a, b in seq:
        if b < a: n += 1
        else: runs.append((f, n, a, b)); n = 0
    print(st, '始め', seq[:3], '弾倉ごと（満ちた f, 撃った回数, 前, 後）', runs)
