# レイノス2：任務の終わりの印を書いてから、画面の明るさ（全体の平均）と会話の番号を毎 f 見て、暗くなり始めから黒になるまでの f を測る（検証 463 章）。使い方：python3 l2fadelen.py 状態 印の値 f数 [書く間]
import sys; sys.path[:0] = ['romtools']
import numpy as np
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % sys.argv[1], 'rb').read()); e.run(1); O3 = 0x06018824 + 360; N = int(sys.argv[3]); e.poke8(0x0602F9D0, int(sys.argv[2])); B = []; T = []
for f in range(N):
    e.poke8(O3 + 0x1C, 3); e.poke8(O3 + 0x1D, 0xE7); t = e.peek16(0x06018A58); B.append(float(np.asarray(e.img())[::4, ::4].mean())); T.append(t); e.step(['A'] if t >> 8 and f % 16 < 4 else [])
for f in range(1, N):
    if T[f] != T[f - 1]: print('f', f, '会話 %04X' % T[f])
print('明るさ（決めた間おき）', ' '.join('%d:%.0f' % (f, B[f]) for f in range(0, N, int(sys.argv[4]) if len(sys.argv) > 4 else 8)))
