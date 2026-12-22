"""検証 325：任務 6 の人型の機体 R21（毎 f の処理 $060A3870）に跳ぶ段 $060A406C を入れて、段の移り・長さ・速さ・高さを見る（実）。
  python3 l2r21jump.py [状態] [f 数] [重力の印 $002A0026 ビット 0 を 0 か 1 に固定（書かなければそのまま）]
  立つ・歩く段にいる時に 200 f おきに跳ぶ段を入れる。自機の耐久は減らさない"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'; OT = 0x06018824
st = sys.argv[1] if len(sys.argv) > 1 else 'l2_m6_37a4_go.st'; N = int(sys.argv[2]) if len(sys.argv) > 2 else 1600; fix = int(sys.argv[3]) if len(sys.argv) > 3 else None
import ctypes as C
e = Sat(); e.run(2); e.load(open(SAVE + st, 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v >= 32768 else v
def pl(a, v):
    for i in range(4): e.poke8(a + i, v >> 24 - 8 * i & 255)
def low(a, v): C.memmove(e.L.retro_get_memory_data(2) + ((a - 0x00200000) ^ 1), bytes([v]), 1)
print('場の印', hex(e.peekL8(0x002A0026)))
cur = None; t0 = 0; y0 = None; last = -200
for f in range(N):
    e.poke8(OT + 360 + 0x1C, 2); e.poke8(OT + 360 + 0x1D, 188)
    if fix is not None: low(0x002A0026, e.peekL8(0x002A0026) & 254 | fix)
    n = next((n for n in range(9, 113) if L(OT + 120 * n + 4) == 0x060A3870), None)
    if n is None: print(f, 'いない'); break
    b = OT + 120 * n
    if L(b) == 0x060A3E88 and f - last > 200: pl(b, 0x060A406C); last = f; y0 = s16(e.peek16(b + 0x22)); top = 0
    cnt = s16(e.peek16(b - 36 + 0x34)); e.step([]); s = L(b); vx, vy = s16(e.peek16(b + 0x10)) / 16, s16(e.peek16(b + 0x12)) / 16; y = s16(e.peek16(b + 0x22))
    if y0 is not None: top = min(top, (y - y0) / 16)
    if s != cur:
        print(f, '%08X → %08X' % (cur or 0, s), '長さ', f - t0, '速さ', vx, vy, '高さの上', None if y0 is None else top, '数え', cnt, '乱数の印', hex(e.peek8(b - 36 + 16 + 1))); cur = s; t0 = f
