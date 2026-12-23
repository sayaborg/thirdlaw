# ヴァルケン：画面の中の敵の耐久に −1 を書いて倒し、次の 6 f に出た炎の数（輪の炎 $9A6E・その場 $9D80・動く $9DAB・4 つの輪 $9DA8）と、鳴った音を出す（検証 518 章）
#  使い方：python3 -W ignore romtools/scratch/verify/vdieform.py 状態…
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); ram = lambda: bytes(e.ram()[0x7E0000]); F = {0x9A6E: '輪8', 0x9D80: '1つ', 0x9DAB: '1つ動', 0x9DA8: '輪4'}
for st in sys.argv[1:]:
    e.load(open('assets/original/romdata/states/st_%s.bin' % st, 'rb').read()); done = set(); f = 0
    while f < 1200:
        m = ram(); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]
        q = None if f % 24 else next((a for a in range(0x1578, 0x17BC, 0x3A) if W(a) >= 0xA000 and W(a + 2) >> 8 == 0x82 and W(a) not in done and 0 < S(a + 0x22) < 256 and 0 < S(a + 0x26) < 224 and S(a + 0xA) > 0), None)
        if q is None: e.data.memory.assign(0x7E14D4, '|u1', 250); e.step((['RIGHT'] if f % 90 < 40 else [])); f += 1; continue
        h = W(q); done.add(h); b = {a: W(a) for a in range(0x600, 0x1A00, 2)}; w0 = m[0x100]; se = []; C = collections.Counter(); seen = set()
        for i in (0, 1): e.data.memory.assign(0x7E0000 + q + 0xA + i, '|u1', 255)
        for k in range(int(__import__("os").environ.get("LEN","6"))):
            e.data.memory.assign(0x7E14D4, '|u1', 250); e.step([]); f += 1; m = ram(); w1 = m[0x100]
            while w0 != w1: w0 = 4 if w0 == 0x13 else w0 + 1; se.append('%02x' % m[0x100 + w0])
            for a in b:
                if W(a) in F and W(a + 2) == 0x8283 and b[a] != W(a) and a not in seen: seen.add(a); C[F[W(a)]] += 1
        print(st, '処理 %04X→%04X' % (h, W(q)), '炎', dict(C), '音', se, flush=True)
