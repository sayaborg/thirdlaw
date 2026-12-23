"""検証 546：ヴァルケンの、敵の弾の枠に出る物のひな形（＋00 処理、＋02 $8283 の印）の当たりの箱（＋08）を並べる（プ）。python3 vfoebox.py [処理の番地…]"""
import sys, struct; sys.path[:0] = ['romtools']
import emu
b = open(emu.ROM['v'], 'rb').read()[0x18000:0x20000]
U = lambda i: struct.unpack_from('<H', b, i - 0x8000)[0]; S = lambda i: struct.unpack_from('<h', b, i - 0x8000)[0]
def bx(a):
    o = []
    for _ in range(6):
        o.append(tuple(S(a + 2 * k) for k in range(4))); a += 8
        if a > 0xFFF0 or S(a) & 1: break
    return o
W = {int(x, 16) for x in sys.argv[1:]}
for a in range(0x8000, 0xFFE0):
    if U(a + 2) == 0x8283 and U(a) >= 0x8000 and U(a + 8) >= 0x8000 and U(a + 10) < 0x3000 and (not W or U(a) in W): print('$83:%04X 処理 %04X 耐久 %d 箱 %s' % (a, U(a), U(a + 10), bx(U(a + 8))))
