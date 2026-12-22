"""検証 343：武器 $84:9FD5 の機体が、間合いの来た f に撃つ／撃たないを、自機への差と並べる（実機）。撃った時は出た所・速さも。
 python3 vaimgate.py 状態 種類の表16進[,…] f [自機を毎 f 相手から dx,dy に置く]"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read()); T = [int(x, 16) for x in sys.argv[2].split(',')]; F = int(sys.argv[3]); put = [int(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else None
R = lambda: e.ram()[0x7E0000]; u = lambda r, a: struct.unpack_from('<H', r, a)[0]; w = lambda r, a: struct.unpack_from('<h', r, a)[0]; fx = lambda r, a: w(r, a + 2) + u(r, a) / 65536
def P(a, v): e.data.memory.assign(0x7E0000 + a, '|u1', v & 255); e.data.memory.assign(0x7E0000 + a + 1, '|u1', v >> 8 & 255)
E = range(0x1578, 0x17BC, 0x3A); B = range(0x1286, 0x14CA, 0x3A); n = 0; r = R(); hit = [0, 0]; exp = [0, 0]
for f in range(F):
    P(0x14D4, 400); en = [a for a in E if u(r, a) and u(r, a + 0x2A) in T]
    if put and en: P(0x14EC, w(r, en[0] + 0x22) + put[0]); P(0x14F0, w(r, en[0] + 0x26) + put[1])
    r0 = R(); r0 = bytes(r0) if not isinstance(r0, bytes) else r0; e.step([]); r = R()
    new = [b for b in B if u(r, b) and not u(r0, b)]
    for a in en:
        if u(r, a + 0x30) > u(r0, a + 0x30) + 1 and u(r, a) :
            dx, dy = w(r, 0x14EC) - w(r, a + 0x22), w(r, 0x14F0) - w(r, a + 0x26); k = abs(dy) * 256 // max(1, abs(dx)); ok = abs(dx) < 256 and abs(dy) < 256 and k < 0x137
            s = [(w(r, b + 0x22) - w(r, a + 0x22), w(r, b + 0x26) - w(r, a + 0x26), round(fx(r, b + 0x18), 2), round(fx(r, b + 0x1C), 2), w(r, b + 0xA)) for b in new]
            exp[ok] += 1; hit[ok] += bool(s); n += 1
            if n <= 14: print(f, '%04X' % a, '表 %04X' % u(r, a + 0x2A), '向き %04X' % u(r, a + 0xE), '自機の差', dx, dy, 'の形なら', '撃つ' if ok else '撃たない', '出た弾', s)
print('間合いの来た数 [撃たないはず, 撃つはず]', exp, '撃った', hit, '見えた', ['%04X:%04X' % (u(r, a), u(r, a + 0x2A)) for a in E if u(r, a)])
