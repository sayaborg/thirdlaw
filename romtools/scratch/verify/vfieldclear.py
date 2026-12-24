"""検証 577：ボスが出る時・倒れた時に、場の敵（枠 $1578〜）と敵の弾（枠 $1286〜$14C9）が全部消えるか（$84:9BD3・$84:9BE7）を実機で見る。
 python3 vfieldclear.py 状態 倒す枠 [足す敵の状態 その枠]   足す敵：別の状態の枠 1 つを、空いた枠 2 つへ写す"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
a = sys.argv[1:]; e = Emu('v'); D = 'assets/original/romdata/states/%s.bin'; mem = lambda: bytes(e.ram()[0x7E0000])
u = lambda m, q: struct.unpack_from('<H', m, q)[0]
def B(q, b): [e.data.memory.assign(0x7E0000 + q + i, '|u1', v) for i, v in enumerate(b)]
def run(): B(0x14D4, b'\0\1'); e.step([]); return mem()
rec = None
if len(a) > 2: e.load(open(D % a[2], 'rb').read()); m = run(); s = int(a[3], 16); rec = m[s:s + 0x3A]; print('足す敵の処理 %04X' % struct.unpack_from('<H', rec)[0])
e.load(open(D % a[0], 'rb').read())
for _ in range(60): m = run()
K = int(a[1], 16)
if rec:
    free = [q for q in range(0x1578, 0x17BC, 0x3A) if not u(m, q)][:2]
    for i, q in enumerate(free): r = bytearray(rec); struct.pack_into('<h', r, 0x22, 90 + 60 * i); struct.pack_into('<h', r, 0x26, 60); struct.pack_into('<h', r, 0x0A, 400); B(q, r)
    m = run()
B(K + 10, b'\xff\xff'); P = None
for f in range(1, 260):
    m = run(); E = {'%X' % q: '%04X' % u(m, q) for q in range(0x1578, 0x17BC, 0x3A) if u(m, q)}; S = sum(1 for q in range(0x1286, 0x14CA, 0x3A) if u(m, q))
    if E != P: print('f%d' % f, E, '敵の弾', S)
    P = E
