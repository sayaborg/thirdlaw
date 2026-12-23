"""検証 546：ヴァルケンで、自機に箱（$82:84F4）で当たる弾の、当たる範囲を実機で測る（実）。
弾が現れた所の状態を取り、弾を自機の (dx, dy) に置いて 1 f 進め、耐久 $14D4 が減るかを見る。python3 vfoeshotbox.py 状態 処理,処理 [探す f] [押すボタン。空なら -] [置くひな形の番地（例 9B42＝ステージ2 の射出機。手もとの状態に出ていない物を、空いた敵の枠に置く）]"""
import sys, struct; sys.path.insert(0, 'romtools')
from emu import Emu
D = 'assets/original/romdata/states/'
rd = lambda r, a: struct.unpack_from('<H', r, a)[0]
hs = [int(x, 16) for x in sys.argv[2].split(',')]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 1500; B = sys.argv[4].split(',') if len(sys.argv) > 4 and sys.argv[4] != '-' else []; T = int(sys.argv[5], 16) if len(sys.argv) > 5 else 0
e = Emu('v'); e.load(open(D + sys.argv[1] + '.bin', 'rb').read()); A = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
ram = lambda: e.ram()[0x7e0000]
if T:
    from emu import ROM
    q = open(ROM['v'], 'rb').read()[0x18000 + T - 0x8000:][:18]; e.step([]); r = ram(); p = next(b for b in range(0x1578, 0x17F6, 0x3A) if not rd(r, b))
    for i in range(0, 0x3A, 2): A(p + i, struct.unpack_from('<H', q, i)[0] if i < 18 else 0)
    A(p + 0x22, 200); A(p + 0x26, 60); A(p + 0x28, 0xFFFF)
for f in range(N):
    if rd(ram(), 0x14D4) < 100: A(0x14D4, 200)
    e.step(B if f % 20 < 12 else []); r = ram()
    t = [b for b in range(0x1286, 0x17F6, 0x3A) if rd(r, b) in hs]
    if t: break
else: print('出なかった', sys.argv[1:]); sys.exit()
t = t[0]; S0 = e.save(); box = rd(r, t + 8)
for b in range(0x1286, 0x14CA, 0x3A):   # ほかの弾は消す
    if b != t: A(b, 0)
S0 = e.save()
def hit(dx, dy):
    e.load(S0); r = ram(); A(t + 0x22, rd(r, 0x14EC) + dx); A(t + 0x26, rd(r, 0x14F0) + dy); A(0x14D4, 200)
    e.step([]); return 200 - rd(ram(), 0x14D4)
r = ram(); print(sys.argv[1], 'f', f, '処理 %04X' % rd(r, t), '箱 $83:%04X' % box, '自機の箱', [struct.unpack_from('<h', r, 0x1504 + 2 * k)[0] for k in range(4)], '自機', rd(r, 0x14EC), rd(r, 0x14F0))
H = [d for d in range(-60, 61, 2) if hit(d, 0)]; V = [d for d in range(-70, 71, 2) if hit(0, d)]
print('  横', (H[0], H[-1]) if H else None, '縦', (V[0], V[-1]) if V else None, '傷', hit(0, 0))
