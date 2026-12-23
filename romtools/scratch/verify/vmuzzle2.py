# ヴァルケン：敵の弾の枠に弾が入った f に、いちばん近い敵の種類（枠の処理）・傷・出た所（敵から。右・下が＋）・速さを並べる（検証 442 章）。人型だけでなく全部の敵を見る
# 使い方：python3 romtools/scratch/verify/vmuzzle2.py 状態 f数。1 発 1 行：敵の処理 組 向き 弾の処理 傷 dx dy vx vy
import sys
sys.path[:0] = ['romtools']
from emu import Emu
st, n = sys.argv[1], int(sys.argv[2]); e = Emu('v'); e.load(open('assets/original/romdata/states/' + st + '.bin', 'rb').read())
S = lambda v: v - 65536 if v > 32767 else v
R = lambda: bytes(e.ram()[0x7E0000]); W = lambda r, a: r[a] | r[a + 1] << 8
ES, BS = range(0x1578, 0x17BC, 0x3A), range(0x1286, 0x14CA, 0x3A); pr = R(); old = {b: W(pr, b) for b in BS}
e.data.memory.assign(0x7E0000 + 0x14D4, '<u2', 30000)
for f in range(n):
    q = f % 480; e.step((['RIGHT'] if q < 300 else ['LEFT'] if q < 420 else []) + (['B'] if f % 90 < 25 else [])); r = R()
    for b in BS:
        h = W(r, b)
        if h and not old[b]:
            x, y = W(r, b + 0x22), W(r, b + 0x26); c = [(abs(S((x - W(r, s + 0x22)) & 65535)) + abs(S((y - W(r, s + 0x26)) & 65535)), s) for s in ES if W(r, s)]
            if not c or min(c)[0] > 100: continue
            s = min(c)[1]; print('%04X %04X %04X %04X %d %d %d %.2f %.2f' % (W(r, s), W(r, s + 0x2A), W(r, s + 6), h, W(r, b + 0xA), S((x - W(r, s + 0x22)) & 65535), S((y - W(r, s + 0x26)) & 65535), S(W(r, b + 0x1A)) + W(r, b + 0x18) / 65536, S(W(r, b + 0x1E)) + W(r, b + 0x1C) / 65536))
        old[b] = h
