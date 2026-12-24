# ヴァルケン：ステージ1 の最後の敵の砲台 2 基の地図の縦を、画面の上端 $19CE ごとに集める（検証 593 章）。使い方：python3 vguntrack.py 状態 f 数
import sys, collections; sys.path[:0] = ['romtools']
from emu import Emu
S, F = sys.argv[1], int(sys.argv[2]); e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % S, 'rb').read())
W = lambda r, a: int(r[a]) | int(r[a + 1]) << 8; sg = lambda v: v - 65536 if v > 32767 else v; D = collections.defaultdict(list); T = collections.defaultdict(set)
for f in range(F):
    [e.data.memory.assign(0x7E0000 + 0x14D4 + i, '|u1', v) for i, v in ((0, 200), (1, 0))]; e.step([]); r = e.ram()[0x7E0000]; C = W(r, 0x19CE)
    for a in range(0x1578, 0x17BC, 0x3A):
        if W(r, a) == 0xA019 and f > 400: D[C, C + sg(W(r, 0x14F0))].append(C + sg(W(r, a + 0x26))); T[C, C + sg(W(r, 0x14F0))].add(C + W(r, a + 0x38))
for k, v in sorted(D.items()):
    if len(v) > 300: v.sort(); print('画面の上端 %d 自機の縦 %d：砲台の縦 %d〜%d 中央 %d（自機から %d）、目標 %d〜%d、f %d' % (k + (v[0], v[-1], v[len(v) // 2], v[len(v) // 2] - k[1], min(T[k]), max(T[k]), len(v))))
