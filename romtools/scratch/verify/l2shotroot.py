"""試作 585：物が弾を出した f に、弾の所（物の位置から。右・下 px）と、その物の腕の付け根の高さ（＋22）・腕の向き（＋20。1024 で 1 周）を書く（実）。
  python3 l2shotroot.py 状態 f数 物の番号…    弾は、出た f に物の枠から 80 px 以内の物だけ"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v & 0x8000 else v
e.load(open('/home/claude/rom/saturn_save/' + sys.argv[1] + '.st', 'rb').read()); e.run(1); own = [int(a) for a in sys.argv[3:]]
for _ in range(30):
    if not e.peek16(0x06018A58) & 0x200: break
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
SH = (0x0603523C, 0x06035374, 0x06035380, 0x06035100); on = set()
for f in range(int(sys.argv[2])):
    e.poke8(OT + 360 + 0x1C, 2); e.poke8(OT + 360 + 0x1D, 188); e.step([]); now = {}
    for k in range(4, 260):
        b = OT + 120 * k
        if L(b + 4) in SH: now[k] = (s16(e.peek16(b + 32)) / 16, s16(e.peek16(b + 34)) / 16, s16(e.peek16(b + 16)) / 16, s16(e.peek16(b + 18)) / 16, e.peek8(b - 34))
    for k in now:
        if k in on: continue
        for o in own:
            b = OT + 120 * o; x, y = s16(e.peek16(b + 32)) / 16, s16(e.peek16(b + 34)) / 16; q = now[k]
            if abs(q[0] - x) < 80 and abs(q[1] - y) < 80: print(f, '物', o, '記録', q[4], '弾の所 %.1f %.1f' % (q[0] - x, q[1] - y), '速さ', q[2], q[3], '付け根', s16(e.peek16(b + 22)) / 16, '腕', s16(e.peek16(b + 20)), '向き', e.peek8(b + 14))
    on = set(now)
