# レイノス2：任務の最後の敵を、本来の場所の状態で画面に入れ、実機の画面を撮る（検証 393 章）。使い方：python3 … 状態 処理の始め（16 進） 出力の先頭 [f 数 400]
#  物の自機からの位置（＋20・＋22。1/16 px、まん中 0x4000）を、自機の左 90 px・上 20 px へ書く。色の組は選ばず、画面をそのまま撮る。出力は原作の画面なので docs/ に置かない
import sys, gzip; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, a0, out = sys.argv[1], int(sys.argv[2], 16), sys.argv[3]; N = int(sys.argv[4]) if len(sys.argv) > 4 else 400
e = Sat(); e.run(2); e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st).read()); e.run(1); k = 0
L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
def W16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
for f in range(N):
    W16(0x060189A8, 700); b = None
    for n in range(81, 113):
        a = 0x06018824 + 120 * n
        if 0 <= L(a + 4) - a0 < 0x400: b = (n, (e.peek16(a + 0x20) - 0x4000) / 16, (e.peek16(a + 0x22) - 0x4000) / 16, e.peek16(a + 0x1C))
    if b and f % 40 == 20 and (abs(b[1]) > 140 or abs(b[2]) > 70 or abs(b[1]) < 40): W16(0x06018824 + 120 * b[0] + 0x20, 0x4000 - 90 * 16); W16(0x06018824 + 120 * b[0] + 0x22, 0x4000 - 20 * 16)
    e.step([])
    if b and abs(b[1]) < 150 and abs(b[2]) < 90 and f > 20 and f % 40 == 35 and k < 4: e.img().convert('RGB').save('%s_%d.png' % (out, k)); print(f, '物 %d 横 %.0f 縦 %.0f 耐久 %d' % b); k += 1
