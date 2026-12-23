"""検証 526：場面 17 の本体（$82:DC8A）と自機の画面の縦の差を追い、毎 f 12 の傷（$84:D40C）が入る f を数える。
 使い方：python3 vsc17below.py 状態 押すキー|- [f 3000] [PUT=縦（本体の縦をこの値に書く。決まりだけを見る）]"""
import os, sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); st, key, N = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 3000
A = e.data.memory.assign; put = os.environ.get('PUT')
e.load(open('assets/original/romdata/states/st_%s.bin' % st, 'rb').read())
K = [] if key == '-' else key.split(','); prev = None; best = (9999,); hit = []; o = []; seen = 0
for f in range(N):
    m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]
    b = [a for a in range(0x1578, 0x1e00, 0x3A) if W(a) in (0xDC8A, 0xDCB0, 0xDCCC)]
    d = 200 - S(0x14D4) if f else 0
    if b:
        seen += 1; a = b[0]; g = S(a + 0x26) + 0x1C8 - S(0x14F0)
        if g < best[0]: best = (g, f, S(a + 0x26), S(0x14F0))
        if d == 12 or d > 12: hit.append((f, d, S(a + 0x22), S(a + 0x26), S(0x14EC), S(0x14F0)))
        if f % (N // 8) == 0: o.append((f, S(a + 0x22), S(a + 0x26), '自機', S(0x14EC), S(0x14F0)))
        if put: A(0x7E0000 + a + 0x26, '<i2', int(put))
    A(0x7E14D4, '<u2', 200); e.step(K)
print(st, key, 'PUT', put, '本体の居た f', seen, '差（本体の縦＋456−自機の縦）の最小', best, '\n  例', o, '\n  12 以上減った f', len(hit), hit[:4], hit[-2:])
