"""検証 344：ヴァルケンの敵を、種類（処理の番地）ごとに、自機をその物の右・左 70 px に置き続けて、向き（＋0E の $4000、立っていれば左）と、近くに出た弾が自機の側へ飛ぶかを実機で数える。
 python3 vsides.py 状態 [f]"""
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); B = open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read(); F = int(sys.argv[2]) if len(sys.argv) > 2 else 240
R = lambda: bytes(e.ram()[0x7E0000]); u = lambda r, a: struct.unpack_from('<H', r, a)[0]; w = lambda r, a: struct.unpack_from('<h', r, a)[0]
def P(a, v): e.data.memory.assign(0x7E0000 + a, '|u1', v & 255); e.data.memory.assign(0x7E0000 + a + 1, '|u1', v >> 8 & 255)
E = [a for a in range(0x1578, 0x1A00, 0x3A)]; S = [a for a in range(0x1286, 0x14CA, 0x3A)]
e.load(B); C = collections.Counter()
for f in range(240):
    P(0x14D4, 400); e.step([]); r = R()
    for a in E:
        if u(r, a) and u(r, a + 2) in (0x8283, 0x8483) and -20 < w(r, a + 0x22) < 280 and 0 < w(r, a + 0x26) < 230: C[u(r, a)] += 1
for h, k in C.items():
    if k < 30: continue
    o = []
    for sd in (1, -1):
        e.load(B); n = t = to = aw = 0; cur = None; prev = set()
        for f in range(F + 240):
            P(0x14D4, 400); r = R()
            if cur is None: cur = next((a for a in E if u(r, a) == h and -20 < w(r, a + 0x22) < 280 and 0 < w(r, a + 0x26) < 230), None)
            if cur:
                if u(r, cur) != h or n >= F: break
                P(0x14EC, w(r, cur + 0x22) + sd * 70); P(0x14F0, w(r, cur + 0x26)); n += 1; t += (u(r, cur + 0xE) & 0x4000 != 0) == (sd < 0)
            e.step([]); r = R()
            for a in S:
                if u(r, a) and a not in prev and cur and abs(w(r, a + 0x22) - w(r, cur + 0x22)) < 60:
                    v = struct.unpack_from('<i', r, a + 0x18)[0]; to, aw = to + (v * sd > 0), aw + (v * sd < 0)
            prev = {a for a in S if u(r, a)}
        o.append('%d f 向き %d%% 弾 %d／%d' % (n, 100 * t // max(1, n), to, aw))
    print(sys.argv[1], '%04X' % h, ' | '.join(o), flush=True)
