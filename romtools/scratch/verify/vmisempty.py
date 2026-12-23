# ヴァルケン：MISSILE の残り $7E0060 を 2 にして撃ち続け、尽きたあと戻るかを見る（検証 420 章）。使い方：python3 romtools/scratch/verify/vmisempty.py 状態 [フレーム]
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); b = open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read(); W = lambda a: (lambda r: int(r[a]) | int(r[a + 1]) << 8)(e.ram()[0x7E0000])
def poke(a, v): [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
e.load(b); e.step([]); [poke(0x66 + 2 * i, 1 if i in (2, 0) else 0) for i in range(5)]; n = 0
while W(0x1F0) != 2 and n < 6: e.step(['X']); [e.step([]) for _ in range(40)]; n += 1
[e.step([]) for _ in range(60)]; poke(0x60, 2); born = []; o = 0; N = int(sys.argv[2]) if len(sys.argv) > 2 else 1800; hold = N // 2
for f in range(N):
    e.step(['Y'] if f < hold or f > hold + 600 else []); c = W(0x112A); poke(0x14D4, 200) if W(0x14D4) < 100 else None
    if c == 0x976A and o != c: born.append(f)
    o = c
print(sys.argv[1], '武器', W(0x1F0), '残りを 2 にしてから', N, 'f（途中 600 f は離す）：出た弾', born, '終わりの残り', W(0x60))
