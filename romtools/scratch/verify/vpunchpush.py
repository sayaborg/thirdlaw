# ヴァルケン：PUNCH が敵・壁に当たった時の、敵と自機の横の速さの変わり方を測る（検証 321 章）。
# 使い方：python3 romtools/scratch/verify/vpunchpush.py 状態 [的を置く画面の横｜- 置かない] [先に歩く f] [浮いて殴る f：跳んでから何 f 後]
import sys, struct
sys.path[:0] = ['romtools']
from emu import Emu
A = sys.argv + ['-'] * 4; e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % A[1], 'rb').read())
snap = lambda: bytes(e.ram()[0x7E0000]); h = lambda m, a: struct.unpack_from('<h', m, a)[0]
fx = lambda m, a: h(m, a + 2) + (h(m, a) & 65535) / 65536
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
def st(k): W(0x14D4, 256); e.step(k)
W(0x6C, 3); n = 0
while h(snap(), 0x1F0) != 3 and n < 16:
    st(['X'] if n % 2 == 0 else [])
    for _ in range(14): st([])
    n += 1
for _ in range(int(A[3]) if A[3] != '-' else 0): st(['RIGHT'])
for _ in range(60): st([])
J = int(A[4]) if A[4] != '-' else -1
for f in range(J + 1): st(['B'])
T = int(A[2]) if A[2] != '-' else None
for f in range(8):
    m = snap(); L = [b for b in range(0x1578, 0x17BC, 0x3A) if h(m, b) and h(m, b + 0xA) > 0]
    if T and L and f == 0: W(L[0] + 0x22, T); W(L[0] + 0x26, h(m, 0x14F0)); W(L[0] + 0xA, 4000)
    st((['Y'] if f < 2 else []) + (['B'] if J >= 0 else [])); q = snap()
    print('f%d 自機 横の速さ %.3f 画面 %d,%d | %s | 弾 %s' % (f, fx(q, 0x14E2), h(q, 0x14EC), h(q, 0x14F0), ' '.join('%X 種 %04X 横 %.3f x%d 耐久%d' % (b, h(q, b + 0x2A) & 65535, fx(q, b + 0x18), h(q, b + 0x22), h(q, b + 0xA)) for b in L[:2]), [('%X' % (h(q, b) & 65535), h(q, b + 0x22)) for b in range(0x10F0, 0x1286, 0x3A) if h(q, b)]))
