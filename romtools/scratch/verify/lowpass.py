# ヴァルケンの実機：状態から右へ、決まった入力（歩く・撃つ・1 秒ごとに跳ぶ）で進み、横の速さと縦の動きを見る。低い通路の試し（検証 611 章）。使い方：python3 lowpass.py 状態のファイル 終わりの横 [f 数 240]
import sys, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); P, X1, N = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]) if len(sys.argv) > 3 else 240
def pos(): r = e.ram()[0x7E0000]; W = lambda a: r[a] | r[a + 1] << 8; q = lambda v: v - 65536 if v > 32767 else v; return W(0x19CC) + q(W(0x14EC)), W(0x19CE) + q(W(0x14F0))
for name, keys in (('歩く', lambda f: []), ('撃つ', lambda f: ['Y'] if f % 12 < 8 else []), ('跳ぶ', lambda f: ['B'] if f % 60 < 20 else [])):
    e.load(open(P, 'rb').read()); a = None; T = []
    for f in range(60): e.step([])
    a = pos(); ys = []
    for f in range(N):
        if pos()[0] >= X1: break
        [e.data.memory.assign(0x7E0000 + b, '<u2', 100) for b in (0x14D4, 0x14FE)]; e.step(['RIGHT'] + keys(f)); ys.append(pos()[1])
        if f % 30 == 29: T.append(pos())
    print(name, a, '→', pos(), len(ys), 'f', round((pos()[0] - a[0]) / max(1, len(ys)), 2), 'px/f 縦の幅', min(ys), max(ys), T)
