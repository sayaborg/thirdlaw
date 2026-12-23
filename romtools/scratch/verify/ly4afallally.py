# レイノス 4a：自機が落ちている間に出る、上から降りてくる味方（$AD2C：縦 −24・下へ 4.125 px/f）の画面の動き（検証 498 章）。使い方：python3 ly4afallally.py
# 先に降りる味方の枠 $B05C を、離れた f の中身のまま写しておき、落ち始めたあとに、出る時の値（縦 −24・速さ 0x42000）だけを書いて置く（くじでは手元の状態で出ないため）
import sys, os; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, R)
from leynos_stages import mem, w16
from emu import Emu
e = Emu('l'); e.load(open(os.path.join(R, '..', 'assets/original/romdata/states/leynos/st_stage4_play.bin'), 'rb').read()); s = lambda v: v - 65536 if v > 32767 else v
A = 0xB05C; keep = None
def put(a, v): e.data.memory.assign(0xFF0000 + a, '>i2', s(v & 65535))
for f in range(560):
    m = mem(e)
    if keep is None and w16(m, A) == 0x40EC: keep = [w16(m, A + i) for i in range(0, 0x2C, 2)]
    if f == 420:
        for i, v in enumerate(keep): put(A + 2 * i, v)
        put(A + 8, -24); put(A + 10, 0); put(A + 12, 160); put(A + 14, 0); put(A + 0x22, 4); put(A + 0x24, 0x2000)
    e.step([]); m = mem(e)
    if f >= 416 and f % 6 == 0: print(f, '味方', hex(w16(m, A)), '横', s(w16(m, A + 12)), '縦', s(w16(m, A + 8)), '縦の速さ', round((s(w16(m, A + 0x22)) * 65536 + w16(m, A + 0x24)) / 65536, 3), '自機の縦', s(w16(m, 0xB038)), '速さ', round((s(w16(m, 0xB052)) * 65536 + w16(m, 0xB054)) / 65536, 3), 'カメラ', w16(m, 0xF096), w16(m, 0xF098), '深さ', w16(m, 0xF0A0), w16(m, 0xF0A2), w16(m, 0xF0A4))
