"""検証 347：ステージ1 の最後の敵の付属物（処理 $82:AB87）が受けた傷が、本体（＋38 の枠）へ渡るか（実）。st_boss_real。"""
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda a: (lambda m: int(m[a]) | int(m[a + 1]) << 8)(e.ram()[0x7E0000]); S = lambda v: v - 65536 if v & 0x8000 else v
def put(a, v): e.data.memory.assign(0x7E0000 + a, '|u1', v & 255); e.data.memory.assign(0x7E0001 + a, '|u1', v >> 8 & 255)
C, P = 0x1626, 0x15EC; b = open('assets/original/romdata/states/st_boss_real.bin', 'rb').read()
e.load(b)
for f in range(5): put(0x14D4, 500); e.step([])
print('付属物', '%04X' % W(C), '本体', '%04X' % W(P), '耐久', S(W(C + 10)), S(W(P + 10))); put(C + 10, -100 & 65535); e.step([]); print('付属物を −100 にした 1 f 後', S(W(C + 10)), S(W(P + 10)))
ys = []; hp = W(P + 10); e.load(b)
for f in range(600): put(0x14D4, 500); e.step([]); ys.append(S(W(C + 0x26)) - S(W(P + 0x26)))
print('付属物の縦 − 本体の縦：最小・最大', min(ys), max(ys), '横の差', S(W(C + 0x22)) - S(W(P + 0x22)), '最小になった f', [i for i in range(1, 599) if ys[i] == min(ys) and ys[i - 1] != min(ys)][:4])
# 本体の耐久を 0 にした後
e.load(b); put(P + 10, 0xFFFF); prev = None
for f in range(900):
    put(0x14D4, 500); e.step([]); k = ('%04X' % W(P), S(W(P + 10)), W(P + 0x2A), '%04X' % W(C), S(W(C + 10)))
    if k != prev and f < 700 and (prev is None or k[0] != prev[0] or k[3] != prev[3] or k[2] != prev[2]): print(f, k)
    prev = k
