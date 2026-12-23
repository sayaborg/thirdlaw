# ヴァルケン場面 8 の護衛：下から昇る間（$82:B98B・B99B）と、戦う段（$82:B9D0）で、自機の弾が当たるかを比べる（検証 477 章）。
# 護衛の体を、自機の前の弾の通り道に毎 f 置き直し、撃ち続けて耐久の減りを見る。使い方：python3 romtools/scratch/verify/v8escrise.py
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc07_silo.bin', 'rb').read()); s = 0x1578; T = {}; seen = []
for f in range(2330):
    r = bytes(e.ram()[0x7E0000]); H = lambda a: struct.unpack_from('<H', r, a)[0]; w = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v)
    w(0x14D4, 250); h = H(s)
    if h in (0xB98B, 0xB99B, 0xB9D0):
        k = '%X' % h; q = T.setdefault(k, [0, H(s + 10), H(s + 10), '%X' % H(s + 8), set()]); q[0] += 1; q[2] = H(s + 10); q[4].add('%X' % H(s + 4))
        if f > 2045:
            w(s + 0x22, H(0x14EC) + 48); w(s + 0x26, 0x60 if h == 0xB98B and q[0] == 160 else H(0x14F0) - 6)
        if h == 0xB9D0 and H(s + 10) < 200: w(s + 10, 400)
    e.step((['A'] if f % 16 < 3 else []) if H(0x1B7A) else ['RIGHT', 'Y'] if f % 8 < 4 else ['RIGHT'])
for k, q in T.items(): print('処理', k, 'f 数', q[0], '耐久 始め・終わり', q[1], q[2], '当たりの箱 +8', q[3], '絵', sorted(q[4]))
