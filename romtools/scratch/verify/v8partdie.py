# ヴァルケン場面 8：シャトルの部品 $82:BB5F の耐久に −1 を書き、段が替わる時・外れる時に出る炎（形ごと）と音を、f つきで出す（検証 520 章）。使い方：python3 -W ignore romtools/scratch/verify/v8partdie.py 状態 処理 回数 [f 数]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); st, hh, n = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3]); L = int(sys.argv[4]) if len(sys.argv) > 4 else 80
F = {0x9A6E: '輪8', 0x9D80: '1つ', 0x9DAB: '1つ動', 0x9DA8: '輪4'}
e.load(open('assets/original/romdata/states/st_%s.bin' % st, 'rb').read()); f = 0
m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]
for k in range(n):
    q = next((a for a in range(0x1578, 0x17BC, 0x3A) if W(a) == hh and W(a + 0xA) < 0x8000), None)
    if q is None: print('いない'); break
    hp = W(q + 0xA); w0 = m[0x100]; b = {a: W(a) for a in range(0x600, 0x1A00, 2)}; out = []
    for i in (0, 1): e.data.memory.assign(0x7E0000 + q + 0xA + i, '|u1', 255)
    for t in range(L):
        e.data.memory.assign(0x7E14D4, '|u1', 250); e.step([]); m = bytes(e.ram()[0x7E0000]); w1 = m[0x100]; r = []
        while w0 != w1: w0 = 4 if w0 == 0x13 else w0 + 1; r.append('音%02x' % m[0x100 + w0])
        for a in b:
            if W(a) in F and W(a + 2) == 0x8283 and b[a] != W(a): r.append(F[W(a)])
        b = {a: W(a) for a in b}
        if r: out.append('f%d ' % t + ' '.join(sorted(set(x + ('×%d' % r.count(x) if r.count(x) > 1 else '') for x in r))))
    print(k, '枠 %04X' % q, '耐久', hp, '→処理 %04X 耐久 %04X' % (W(q), W(q + 0xA)), '｜'.join(out), flush=True)
