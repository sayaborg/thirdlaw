"""検証 403：レイノス2 の設定の旗 $060FB7ED（オプション画面）の各ビットで、照準・盾などのボタンの効き方がどう変わるかを実機で見る。
使い方：python3 -W ignore romtools/scratch/verify/l2config.py 状態.st.gz
自機の欄 $06018994：＋0 のビット 2＝照準のモード（L で切りかえ）、＋1 のビット 6・＋2 のビット 3・＋3、＋12 の語＝照準の角（上が負）。押している終わりと、離して 20 f 後を出す。"""
import sys, os, gzip
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
e = Sat(); e.run(2); B = gzip.open(sys.argv[1]).read(); R = 0x06018994
st = lambda: '%02x %02x %02x %02x 角%5d' % (*[e.peek8(R + i) for i in range(4)], (lambda v: v - 65536 if v > 32767 else v)(e.peek16(R + 12)))
def hold(k, n, bit):
    for i in range(n): e.poke8(0x060FB7ED, bit); e.step(k)
e.load(B); e.run(1); print('ボタンの割り当て', [hex(e.peek16(0x060FB7F0 + 2 * i)) for i in range(4)])
for bit in (0, 1, 4, 0x20, 8, 0x80):
    print('旗 %02X' % bit)
    for name, pre, k in (('上→横', ['UP'], ['RIGHT']), ('上→離す', ['UP'], []), ('R', None, ['R']), ('L', None, ['L']), ('START', None, ['START']), ('X', None, ['X']), ('Y', None, ['Y']), ('L2', None, ['L2']), ('R2', None, ['R2']), ('SELECT', None, ['SELECT'])):
        e.load(B); e.run(1); hold([], 10, bit)
        if e.peek8(R) & 4: hold(['L'], 4, bit); hold([], 20, bit)
        if pre: hold(pre, 30, bit)
        a = st(); hold(k, 24, bit); b = st(); hold([], 20, bit); print('  %-7s' % name, a, '→ 押す', b, '→ 離す', st(), flush=True)
print('走り（R の印＝＋2 のビット 3）と歩き。横の動きは世界の px')
X = lambda: ((e.peek16(0x060189FC) << 16) | e.peek16(0x060189FE)) / 16
for bit in (0, 4):
    for name, seq in (('R を押したまま右 → R を離して右', ((['R2'], 4), (['R2', 'RIGHT'], 40), (['RIGHT'], 40), ([], 20))), ('R を短く押す → 右', ((['R2'], 4), ([], 6), (['RIGHT'], 60), ([], 20))), ('右のまま R を短く押す', ((['RIGHT'], 40), (['RIGHT', 'R2'], 4), (['RIGHT'], 60), ([], 20)))):
        e.load(B); e.run(1); hold([], 30, bit); o = []
        for k, n in seq:
            x = X(); hold(k, n, bit); o.append('%s %d f：%.2f px/f 印 %02x' % ('+'.join(k) or 'なし', n, (X() - x) / n, e.peek8(R + 2)))
        print('旗 %02X' % bit, name, '｜'.join(o), flush=True)
