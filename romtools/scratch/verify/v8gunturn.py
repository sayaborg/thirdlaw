# ヴァルケン場面 8 の艦の砲（$82:BAC4）：向き ＋2A の始めの値と、回りはじめる時・撃つ時（検証 447 章）。会話は A で閉じ、耐久だけ毎 f 戻す
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; key = sys.argv[1].split('+') if len(sys.argv) > 1 else []
e.load(open('assets/original/romdata/states/st_sc08_play.bin', 'rb').read()); P = {}; shots = set()
for f in range(900):
    e.data.memory.assign(0x7E14D4, '<u2', 400); e.step(['A'] if f < 130 and f % 16 < 3 else key if f >= 130 else []); m = bytes(e.ram()[0x7E0000]); now = set()
    for s in range(0x1286, 0x14CA, 0x3A):
        if W(m, s): now.add(s)
    for s in range(0x1578, 0x17BC, 0x3A):
        if W(m, s) & 0xFFFF != 0xBAC4: continue
        a = W(m, s + 0x2A) & 255
        if s not in P: print('f', f, hex(s), '出た時の向き', a, '画面', W(m, s + 0x22), W(m, s + 0x26))
        elif P[s] != a and P.get((s, 'n'), 0) < 6: P[s, 'n'] = P.get((s, 'n'), 0) + 1; print('f', f, hex(s), '向き', P[s], '→', a, '画面', W(m, s + 0x22), W(m, s + 0x26), '自機', W(m, 0x14EC), W(m, 0x14F0))
        P[s] = a
    for q in now - shots:
        if any(k for k in P if not isinstance(k, tuple) and abs(W(m, k + 0x22) - W(m, q + 0x22)) < 45 and abs(W(m, k + 0x26) - W(m, q + 0x26)) < 45): print('f', f, '弾', hex(W(m, q) & 0xFFFF), W(m, q + 0x22), W(m, q + 0x26), '砲の向き', [P[k] for k in P if not isinstance(k, tuple)], '時計', W(m, 0x19C2) & 63)
    shots = now
