# ヴァルケン 場面 16 の箱（処理 $82:F868）を自機に重ね、触れて壊れた時の得点を実機で見る（検証 647 章。646.1 の残り）。使い方：python3 -W ignore vcratetouch.py 状態 …
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); mem = lambda: bytes(e.ram()[0x7E0000])[:0x2000]; W = lambda m, a: struct.unpack_from('<H', m, a)[0]; S = lambda m, a: struct.unpack_from('<h', m, a)[0]; P = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
sc = lambda m: '%X%04X' % (W(m, 0x1F2), W(m, 0x1F4))
for st in sys.argv[1:]:
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); got = 0; used = set()
    for n in range(1500):
        P(0x14D4, 999); e.step([]); m = mem()
        L = [s for s in range(0x1578, 0x17C0, 0x3A) if W(m, s) == 0xF868 and s not in used and 0 < S(m, s + 0x22) < 256]
        if not L: used.clear(); continue
        s = L[0]; used.add(s); a = sc(m); hp = W(m, s + 0x0A); c = W(m, s + 0x0C)
        # 位置の欄（画面 +22/+26 と、地図 +2C/+30 があれば同じだけ）を自機へずらす
        dx, dy = S(m, 0x14EC) - S(m, s + 0x22), S(m, 0x14F0) - S(m, s + 0x26)
        for o, d in ((0x22, dx), (0x26, dy)): P(s + o, S(m, s + o) + d)
        for k in range(3): e.step([])
        q = mem(); print(st, 'f', n, '枠 %04X' % s, '耐久', hp, '点の欄 %X' % c, '自機から', (dx, dy), '得点', a, '→', sc(q), '処理 → %04X' % W(q, s)); got += 1
        if got >= 4: break
