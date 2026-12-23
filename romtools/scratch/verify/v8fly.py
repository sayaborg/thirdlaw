# ヴァルケン場面 8：自機の動き始め・最高速・離した時（検証 498 章）。使い方：python3 v8fly.py。画面の中の位置（$14EC・$14F0 からカメラを引いた px）の 1 f の差で見る
import sys, struct, os; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, R)
from emu import Emu
e = Emu('v'); e.load(open(os.path.join(R, '..', 'assets/original/romdata/states/st_sc08_play.bin'), 'rb').read())
W = lambda r, a: struct.unpack_from('<H', r, a)[0]; S = lambda v: v - 65536 if v > 32767 else v
def pos(): r = bytes(e.ram()[0x7E0000]); return S(W(r, 0x14EC)), S(W(r, 0x14F0)), S(W(r, 0x19CC)), S(W(r, 0x19CE)), W(r, 0x14D4), hex(W(r, 0x14E8))
P = []
for f in range(700):
    if f % 20 == 0: P.append((f,) + pos())
    e.step([])
print('始まり f, 横, 縦, カメラ横, 縦, 耐久', *P[::2], sep='\n  '); base = e.save()
for k in ('RIGHT', 'LEFT', 'UP', 'DOWN', None):
    e.load(base); L = []
    for f in range(140): e.step([k] if k and f < 40 else []); L.append(pos())
    i = 0 if k in ('RIGHT', 'LEFT') else 1; d = [L[j][i] - L[j - 1][i] - (L[j][i + 2] - L[j - 1][i + 2]) for j in range(1, 140)]
    print(k, '画面の中の 1 f の動き', d[:12], '…', d[30:70], '…', d[120:130], '終わり', L[-1])
