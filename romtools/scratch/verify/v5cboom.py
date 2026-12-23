# ヴァルケン場面 10 の走る物 5C：止まってから爆発する間の、数え・新しく出た物の位置（5C からのずれ）・右の限りを、毎 f の記録から出す（検証 402 章）
#  使い方：python3 -W ignore romtools/scratch/verify/v5cboom.py [状態] [f 数]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
A = sys.argv + ['', '']; e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % (A[1] or 'st_sc10_k5C'), 'rb').read())
h = lambda m, a: struct.unpack_from('<h', m, a)[0]; u = lambda m, a: h(m, a) & 0xFFFF
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
S = None; M0 = bytes(0x2000); ph = None
for f in range(int(A[2] or 2600)):
    W(0x14D4, 256); e.step(['RIGHT', 'B'] if f % 60 < 24 else ['RIGHT']); m = bytes(e.ram()[0x7E0000])
    R = {a: u(m, a) for a in range(0x600, 0x1A00, 2) if u(m, a + 2) in (0x8283, 0x8483) and u(m, a)}
    if S is None: S = next((a for a, q in R.items() if q in (0xCC50, 0xCC60, 0xCC6B)), None)
    if S is None: continue
    q = u(m, S)
    if q != ph or f % 200 == 0: print('f', f, '処理 %04X' % q, '地図の横', h(m, S + 0x22) + h(m, 0x19CC), '縦', h(m, S + 0x26) + h(m, 0x19CE), '速さ %.3f' % (h(m, S + 0x1A) + u(m, S + 0x18) / 65536), '数え', h(m, S + 0x12), 'カメラ', h(m, 0x19CC), '右の限り', h(m, 0x19CA)); ph = q
    if q in (0xCD65, 0xCD86):
        for a in range(0x88E, 0x107C, 0x3A):   # 飾りの枠（$84:8180 が空きを取る）。$84:E877 は出した所を画面の 0〜255 に詰めて ＋6・＋8 に書き、少しあとで使いまわす
            if u(m, a) and not u(M0, a): print('   f', f, '数え', h(m, S + 0x12), '枠 %03X 処理 %04X' % (a, u(m, a)), '＋22・＋26', h(m, a + 0x22), h(m, a + 0x26), '5C からのずれ', h(m, a + 0x22) - h(m, S + 0x22), h(m, a + 0x26) - h(m, S + 0x26))
    M0 = m
    if ph == 0: break
