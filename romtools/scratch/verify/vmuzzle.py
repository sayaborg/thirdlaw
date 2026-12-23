# ヴァルケン：機体の敵が弾を出した f に、弾の傷 ＋0A・出た所（敵の位置からの px）・敵の組 ＋2A・敵の足もと（足が地に着く時の敵の位置と地面）を並べる（検証 439 章）
# 使い方：python3 romtools/scratch/verify/vmuzzle.py 状態 f数 [右へ進む=1]
import sys, os, collections
sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from emu import Emu
st, n = sys.argv[1], int(sys.argv[2]); go = len(sys.argv) > 3
e = Emu('v'); e.load(open('assets/original/romdata/states/' + st + '.bin', 'rb').read())
S = lambda v: v - 65536 if v > 32767 else v
R = lambda: bytes(e.ram()[0x7E0000]); W = lambda r, a: r[a] | r[a + 1] << 8
ES, BS = range(0x1578, 0x17BC, 0x3A), range(0x1286, 0x14CA, 0x3A); old = {b: 0 for b in BS}; C = collections.Counter(); pr = R()
for b in BS: old[b] = W(pr, b)
for f in range(n):
    e.data.memory.assign(0x7E0000 + 0x14D4, '<u2', 200) if f == 0 else None
    e.step((['RIGHT'] if go else []) + (['A'] if f % 40 == 0 else [])); r = R()
    for b in BS:
        h = W(r, b)
        if h and not old[b]:   # 新しい弾：前の f の敵の中で、間合いの表が進んだばかりの物（＋30 が表の値）を撃ち手とみる
            x, y = W(r, b + 0x22), W(r, b + 0x26)
            c = [(abs(S(x - W(r, s + 0x22))) + abs(S(y - W(r, s + 0x26))), s) for s in ES if W(r, s)]
            if c: d, s = min(c); vx, vy = S(W(r, b + 0x1A)) + W(r, b + 0x18) / 65536, S(W(r, b + 0x1E)) + W(r, b + 0x1C) / 65536; k = '組 %04X 弾 %04X 傷 %d 向き %d 出た所 (%d,%d) 速さ (%.1f,%.1f)' % (W(r, s + 0x2A), h, W(r, b + 0xA), 1 if W(r, s + 0xE) & 0x4000 else 0, S(x - W(r, s + 0x22)) - round(vx), S(y - W(r, s + 0x26)) - round(vy), vx, vy); C[k] += 1
        old[b] = h
print(st); [print('  ', v, k) for k, v in sorted(C.items())[:24]]
