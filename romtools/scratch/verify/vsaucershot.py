# ヴァルケン：円盤（処理 $82:A92B）が撃つ時の、自機の位置（円盤から px）と弾の速さ（検証 369 章）。円盤を自機のまわりの一周へ毎 f 置く（自機を動かすと画面が流れて円盤が消える）
# 使い方：python3 romtools/scratch/verify/vsaucershot.py 状態 f 半径
import sys, math; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from emu import Emu
S, F, Q = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % S, 'rb').read())
w16 = lambda a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
W = lambda r, a: int(r[a]) | int(r[a + 1]) << 8; sg = lambda v: v - 65536 if v > 32767 else v; pc = {}; ph = {}; n = 0; last = None
for f in range(F):
    w16(0x14D4, 200); r = e.ram()[0x7E0000]; L = [a for a in range(0x610, 0x1A00, 0x3A) if W(r, a) == 0xA92B]
    if L:
        th = f / 1000 * 2 * math.pi; a = L[0]; w16(a + 0x22, W(r, 0x14EC) + int(Q * math.cos(th))); w16(a + 0x26, W(r, 0x14F0) + int(Q * math.sin(th)))
    e.step([]); r = e.ram()[0x7E0000]; H = {a: W(r, a) for a in range(0x610, 0x1A00, 0x3A)}
    for a in L[:1]:
        c = W(r, a + 0x12)
        if a in pc and c < pc[a]:
            nb = ['%X 速さ %.2f,%.2f 傷 %d 出た所 %d,%d' % (H[b], sg(W(r, b + 0x1A)) + W(r, b + 0x18) / 65536, sg(W(r, b + 0x1E)) + W(r, b + 0x1C) / 65536, W(r, b + 0xA), sg(W(r, b + 0x22)) - sg(W(r, a + 0x22)), sg(W(r, b + 0x26)) - sg(W(r, a + 0x26))) for b in H if H[b] and H[b] != ph.get(b) and b != a]
            print('f', f, '間', f - last if last else '—', '自機', sg(W(r, 0x14EC)) - sg(W(r, a + 0x22)), sg(W(r, 0x14F0)) - sg(W(r, a + 0x26)), '｜', '；'.join(nb)[:160]); last = f; n += 1
        pc[a] = c
    ph = H
print(S, '撃った', n)
