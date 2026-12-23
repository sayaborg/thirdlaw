# ヴァルケン：効果音の頼み（待ち行列 $0104〜）を、その f の画面の物の処理・状態と並べて出す（検証 518 章）
#  使い方：python3 -W ignore romtools/scratch/verify/vsndobj.py 状態 f の数 見る番号,… [処理,…：この処理の物が居る時の数え ＋$34 と処理の替わり目も出す]
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); st, N, want = sys.argv[1], int(sys.argv[2]), sys.argv[3].split(','); H = [int(x, 16) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else []
ram = lambda: bytes(e.ram()[0x7E0000]); W = lambda m, a: struct.unpack_from('<H', m, a)[0]
e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); C = collections.Counter(); last = None; w0 = ram()[0x100]
for f in range(N):
    e.data.memory.assign(0x7E14D4, '|u1', 255); e.step([]); m = ram(); w1 = m[0x100]; q = []
    while w0 != w1: w0 = 4 if w0 == 0x13 else w0 + 1; q.append('%02x' % m[0x100 + w0])
    hs = [W(m, b) for b in range(0x1578, 0x17BC, 0x3A) if W(m, b)] ; k = tuple(h for h in hs if h in H)
    if k != last: print('f', f, '処理', ['%04X' % x for x in k]); last = k
    for x in q:
        if x in want: C[(x, tuple('%04X' % h for h in (k or hs)))] += 1
for (x, k), n in C.most_common(30): print(x, n, k)
