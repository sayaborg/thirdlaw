# ヴァルケン場面 14：相手の耐久を 1833 未満にして、飛ぶ小さい物（処理 $82:DBBC）が自機に触れた f の前後の自機の速さと耐久を見る（検証 467 章）。使い方：python3 v14fly.py f数 キー（- は無し、R は盾）
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc14_play.bin', 'rb').read()); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; V = lambda m, a: struct.unpack_from('<i', m, a)[0] / 65536
keys = [k for k in sys.argv[2].split('+') if k != '-']; prev = {}; last = ''; n = 0; show = 0
for f in range(int(sys.argv[1])):
    e.data.memory.assign(0x7E1582, '<u2', 1700); e.data.memory.assign(0x7E14D4, '<u2', 384)
    m0 = bytes(e.ram()[0x7E0000]); e.step((['A'] if f % 16 < 3 else []) if W(m0, 0x1B7A) else keys); m = bytes(e.ram()[0x7E0000])
    now = {b: (W(m, b + 0x22), W(m, b + 0x26)) for b in range(0x600, 0x1A00, 2) if W(m, b) & 0xFFFF == 0xDBBC and W(m, b + 2) & 0xFFFF == 0x8283}
    q = '自機 %04X (%d, %d) 速さ (%.2f, %.2f) 耐久の減り %d' % (W(m, 0x14CA) & 0xFFFF, W(m, 0x14EC), W(m, 0x14F0), V(m, 0x14E2), V(m, 0x14E6), 384 - W(m, 0x14D4))
    for b, p in prev.items():
        if b not in now and abs(p[0] - W(m, 0x14EC)) < 24 and abs(p[1] - W(m, 0x14F0)) < 32 and n < 8: n += 1; print('f %d 物 %s が消えた' % (f, p)); print('  前', last); print('  後', q)
    prev = now; last = q
print('触れて消えた', n, '回')
