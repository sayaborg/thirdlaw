# ヴァルケンとレイノスの自機の噴射の残りを毎フレーム読む（検証 304 章）。
# 使い方：python3 romtools/scratch/verify/vlfuel.py v|l 状態.bin 場合 [フレーム数]
#   場合：hold＝跳んで、落ち始める前から押し続ける／tap＝12 f 押して 12 f 離すのくり返し
#   ヴァルケンの残り $1962・縦の速さ $14CA＋$1C、レイノスの残り $B722・縦の速さ $B030＋$22（B-PACK の印 $80A6 を 1 にする）
import os, struct, sys
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(D, '..', '..', '..')
sys.path.insert(0, os.path.join(ROOT, 'romtools'))
from emu import Emu
g, st, case = sys.argv[1:4]; n = int(sys.argv[4]) if len(sys.argv) > 4 else 400
e = Emu(g); e.load(open(os.path.join(ROOT, 'assets/original/romdata/states', *(['leynos'] if g == 'l' else []), st), 'rb').read())
def snap():
    if g == 'v':
        r = e.ram()[0x7E0000]; u = lambda a: struct.unpack_from('<H', r, a)[0]
        return u(0x14CA), struct.unpack_from('<h', r, 0x1962)[0], struct.unpack_from('<i', r, 0x14CA + 0x1C)[0] / 65536, u(0x14CA + 0x26)
    b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]
    return struct.unpack_from('>H', b, 0xB030)[0], struct.unpack_from('>h', b, 0xB722)[0], struct.unpack_from('>i', b, 0xB030 + 0x22)[0] / 65536, struct.unpack_from('>h', b, 0xB030 + 8)[0]
for _ in range(20): e.step([])
old = None
for f in range(n):
    if g == 'l': e.data.memory.assign(0xFF80A6, '>u2', 1)
    on = f < 12 or f > 20 and (case == 'hold' or f // 12 % 2 == 0)
    e.step(['B'] if on else []); s = snap()
    if f % 10 == 0 or old is None or s[0] != old[0]: print(f, '処理 %04X 残り %d 縦 %.3f 位置 %d' % s, flush=True)
    old = s
