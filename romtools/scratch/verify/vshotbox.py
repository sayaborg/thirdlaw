"""検証 545：ヴァルケンの自機の弾（枠 $10F0〜$1286）の処理と箱（＋08 の先）を武器とレベルごとに出し、的を縦にずらして当たる幅を測る。
 python3 -W ignore vshotbox.py 状態 武器の番号 レベル [box だけなら 0]"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); b = open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read(); K, L = int(sys.argv[2]), int(sys.argv[3]); R = lambda: bytes(e.ram()[0x7E0000]); s = lambda m, a: struct.unpack_from('<h', m, a)[0]; u = lambda m, a: struct.unpack_from('<H', m, a)[0]
import emu as E; rom = open(E.ROM['v'], 'rb').read()
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
def box(m, a): p = u(m, a + 8); o = 3 * 0x8000 + p - 0x8000; return '%04X' % p, struct.unpack_from('<4h', rom, o) if p >= 0x8000 else struct.unpack_from('<4h', m, p)
e.load(b)
for k in range(5): W(0x66 + 2 * k, L)
n = 0
while s(R(), 0x1F0) != K and n < 24:
    e.step(['X'] if n % 2 == 0 else [])
    for _ in range(14): W(0x14D4, 256); e.step([])
    n += 1
sv = e.save() if hasattr(e, 'save') else None; seen = {}
def run(dy, N=70):
    e.load(sv); hit = 0
    for f in range(N):
        W(0x14D4, 256); m = R(); T = [a for a in range(0x1578, 0x17BC, 0x3A) if u(m, a) and s(m, a + 10) > 0 and u(m, a + 8)][:1]
        for a in T: W(a + 0x22, s(m, 0x14EC) + (70 if K != 3 else 40)); W(a + 0x26, s(m, 0x14F0) + dy); W(a + 10, 9000)
        e.step(['Y'] if f % 40 < 36 else []); m = R()
        for a in range(0x10F0, 0x1286, 0x3A):
            if u(m, a): seen.setdefault('%04X' % u(m, a), (box(m, a), s(m, a + 0x22) - s(m, 0x14EC), s(m, a + 0x26) - s(m, 0x14F0), s(m, a + 10)))
        for a in T:
            if s(m, a + 10) < 9000: hit += 1; tb = box(m, a)
    return hit, (box(R(), T[0]) if T else None)
print(sys.argv[1:], '武器', s(R(), 0x1F0)); H = [(dy, run(dy)[0]) for dy in ([0] if len(sys.argv) > 4 else range(-40, 29, 2))]; print(' 弾の処理：(箱)・始めの差・威力', seen, '的の箱', run(0)[1]); Y = [d for d, h in H if h]; print(' 当たる縦', Y[:1], Y[-1:], H)
