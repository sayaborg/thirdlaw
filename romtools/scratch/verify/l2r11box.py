"""検証 341：レイノス2 任務 1 の最後の敵 R11 の部品（物の枠 96 より後ろ）の箱・耐久・装甲を、枠の番号つきで時間を追って読む。 python3 l2r11box.py [状態] [f]"""
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
n = sys.argv[1] if len(sys.argv) > 1 else 'l2_boss_m1_go'; F = int(sys.argv[2]) if len(sys.argv) > 2 else 600
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % n, 'rb').read()); e.run(1); OT = 0x06018824
s = lambda v: v - 65536 if v > 32767 else v; u = lambda p: e.peek16(p) << 16 | e.peek16(p + 2)
def rows(p):
    o = []
    for i in range(6):
        v = [s(e.peek16(p + 8 * i + 2 * k)) for k in range(4)]
        if v[0] == -1: break
        o.append(tuple(round(x / 16) for x in v))
    return o
seen = {}
for t in range(0, F, 10):
    for k in range(96, 168):
        a = OT + 120 * k; h = u(a + 4)
        if 0x060A4A00 <= h < 0x060A7200 and 0x06000000 <= u(a + 76) < 0x06100000:
            q = (k, '%08X' % h, '%08X' % u(a + 76), tuple(rows(u(a + 76)))); w = (s(e.peek16(a + 0x1C)), e.peek16(a + 0x1E), s(e.peek16(a + 0x20)) // 16, s(e.peek16(a + 0x22)) // 16)
            if q not in seen: seen[q] = 1; print(t, 'f 枠', *q, '耐久・装甲・位置（自機から px）', w) if len(seen) < 40 else 0
    e.run(10)
print('枠ごとの箱の種類', {k: len([1 for q in seen if q[0] == k]) for k in sorted({q[0] for q in seen})})
