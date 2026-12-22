# レイノス：敵の弾の枠（$AE78〜、0x2C × 10。取る処理 $BB18）が、遊びの中で埋まるかを数える（検証 312 章）。python3 lyshotcap.py 状態 [f 数]
import collections, os, struct, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from emu import Emu
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets/original/romdata/states/leynos/')
N = int(sys.argv[2]) if len(sys.argv) > 2 else 3000; e = Emu('l'); e.load(open(D + sys.argv[1], 'rb').read()); C = collections.Counter(); H = collections.Counter(); old = [0] * 10
for f in range(N):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
    k = ['RIGHT'] if f % 240 < 150 else ['LEFT'] if f % 240 < 180 else []
    if f % 90 < 25: k = k + ['B']
    if f % 6 < 3 and len(sys.argv) > 3: k = k + ['A']
    e.step(k); b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]
    s = [struct.unpack_from('>H', b, 0xAE78 + 0x2C * i)[0] for i in range(10)]; C[sum(1 for x in s if x)] += 1
    for a, c in zip(old, s):
        if c and a != c: H['%04X' % c] += 1
    old = s
print(sys.argv[1], '同時の数と f', sorted(C.items()), '埋まった割合 %.1f%%' % (100 * C[10] / N), H.most_common(6))
