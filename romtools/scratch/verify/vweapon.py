# ヴァルケン：自機の武器 1 つを選んで撃ち、弾（枠 $10F0〜$1286）の始まり・はね返り・終わりと、的の耐久の減りを測る（検証 320 章）。
# 使い方：python3 romtools/scratch/verify/vweapon.py 状態 武器（0 VULCAN 1 LASER 2 MISSILE 3 PUNCH）レベル f 数 [横,縦のずれ／- 的を置く画面の横と、自機の縦からのずれ] [撃つ拍の決まり：押す f/周期 f。例 200/200 は押し続け、2/40 は 40 f ごとに 2 f 押す] [向き UP・DOWN…／-] [途中も書く間の f／-]
import sys, struct
sys.path[:0] = ['romtools']
from emu import Emu
A = sys.argv + ['-'] * 4; e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % A[1], 'rb').read()); k, lv, N = int(A[2]), int(A[3]), int(A[4])
def snap(): return bytes(e.ram()[0x7E0000])
h = lambda m, a: struct.unpack_from('<h', m, a)[0]
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
W(0x66 + 2 * k, lv); n = 0
while h(snap(), 0x1F0) != k and n < 16:
    e.step(['X'] if n % 2 == 0 else [])
    for _ in range(14): W(0x14D4, 256); e.step([])
    n += 1
for _ in range(90): W(0x14D4, 256); e.step([])
T = [int(v) for v in A[5].split(',')] if A[5] != '-' else None; on, per = [int(v) for v in (A[6] if A[6] != '-' else '2/40').split('/')]; d = [] if A[7] == '-' else A[7].split(',')
m = snap(); print(A[1], '武器', h(m, 0x1F0), 'レベル', h(m, 0x66 + 2 * k), '自機の画面', h(m, 0x14EC), h(m, 0x14F0)); p = {}; hp = {}
V = lambda m, b: (h(m, b + 0x1A) + (h(m, b + 0x18) & 0xFFFF) / 65536, h(m, b + 0x1E) + (h(m, b + 0x1C) & 0xFFFF) / 65536)
for f in range(N):
    W(0x14D4, 256); m = snap(); L = [b for b in range(0x1578, 0x17BC, 0x3A) if h(m, b) and h(m, b + 0xA) > 0]
    if T and L: W(L[0] + 0x22, T[0]); W(L[0] + 0x26, h(m, 0x14F0) + T[1]); W(L[0] + 0xA, 4000)
    e.step((['Y'] if f % per < on else []) + d); m = snap(); c = {}
    for b in range(0x10F0, 0x1286, 0x3A):
        if h(m, b): c[b] = (h(m, b + 0x22), h(m, b + 0x26), *V(m, b), h(m, b) & 0xFFFF, h(m, b + 0xA), h(m, b + 0x12), h(m, b + 0x2C))
    for b in c:
        if b not in p or p[b][4] != c[b][4]: print('f%d 出 %X 処理 %04X 画面 %d,%d 速さ %.2f,%.2f 威力 %d ＋12 %d ＋2C %d 溜め %d' % ((f, b, c[b][4]) + c[b][:4] + c[b][5:] + (h(m, 0x62),)))
        elif k == 0 and abs(c[b][2] - p[b][2]) + abs(c[b][3] - p[b][3]) > .5: print('f%d   はね %X 画面 %d,%d 速さ %.2f,%.2f → %.2f,%.2f 残り %d' % ((f, b) + c[b][:2] + p[b][2:4] + c[b][2:4] + (c[b][6],)))
        elif A[8] != '-' and f % int(A[8]) == 0: print('f%d   %X 画面 %d,%d 速さ %.2f,%.2f 向き %d' % ((f, b) + c[b][:4] + (h(m, b + 0x28),)))
    for b in p:
        if b not in c: print('f%d   消 %X 最後 %d,%d' % (f, b, *p[b][:2]))
    for b in L:
        v = h(m, b + 0xA); w = 4000 if T and b == L[0] else h(snap(), b + 0xA) if b not in hp else hp[b]
        if v < w: print('f%d      的 %X 画面 %d,%d 耐久 −%d 横の速さ %.2f' % (f, b, h(m, b + 0x22), h(m, b + 0x26), w - v, V(m, b)[0]))
        hp[b] = v
    p = c
