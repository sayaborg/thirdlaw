# ヴァルケン ステージ2 のボスの場のミサイル（処理 $82:AF75。枠 $1782）を撃って壊した時に、得点が増えるかを実機で見る（検証 647 章）。使い方：python3 -W ignore vpodscore.py 状態 …
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); mem = lambda: bytes(e.ram()[0x7E0000])[:0x2000]; W = lambda m, a: struct.unpack_from('<H', m, a)[0]; P = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
sc = lambda m: '%X%04X' % (W(m, 0x1F2), W(m, 0x1F4))
for st in sys.argv[1:]:
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); n = 0; got = 0; seen = set()
    while n < 2400 and got < 3:
        P(0x14D4, 999); e.step([]); n += 1; m = mem()
        for s in [0x1782]:
            h = W(m, s); seen.add(h)
            if h == 0xAF75 and W(m, s + 0x0A) < 0x400 and W(m, s + 0x0A) and 20 < W(m, s + 0x22) < 230:
                a = sc(m); c = W(m, s + 0x0C); kc = W(m, 0x19F0); P(s + 0x0A, 0xFFFF)
                for _ in range(4): P(0x14D4, 999); e.step([]); n += 1
                q = mem(); print(st, 'f', n, '枠 %04X' % s, '点の欄 %X' % c, '得点', a, '→', sc(q), '箱まで', kc, '→', W(q, 0x19F0), '処理 → %04X' % W(q, s)); got += 1; break
    print(st, 'f', n, '壊した', got, ['%04X' % x for x in sorted(seen)])
