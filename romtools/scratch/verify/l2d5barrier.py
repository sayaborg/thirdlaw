# レイノス2：試合 5 人目が装甲 36 の間に撃たれると出る「重ねの物」$06034CE0（出ている間、親の物 ＋0D のビット 7 が立ち、傷の処理 $06033088 が頭で抜ける）を実機で測る（検証 450.3）
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_duel_m3_r5.st', 'rb').read()); e.run(1)
s16 = lambda a: (e.peek16(a) ^ 0x8000) - 0x8000
def W(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
for _ in range(20):
    if not e.peek16(0x06018A58) & 0x200: break
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
o = OT + 112 * 120; last = None; hits = {}; runs = []; run = 0
for f in range(int(sys.argv[1])):
    W(OT + 360 + 0x1C, 700); dx = s16(o + 0x20) / 16; hp = s16(o + 0x1C)
    e.step((['B'] if f % 6 < 4 else []) + (['RIGHT'] if dx > 110 else ['LEFT'] if dx < -110 else []))
    fx = [n for n in range(200) if e.peek16(OT + 120 * n + 4) == 0x0603 and e.peek16(OT + 120 * n + 6) in (0x4CE0, 0x4CF8)]
    ar, fl, d = e.peek16(o + 0x1E), e.peek8(o + 0xD), hp - s16(o + 0x1C); k = (bool(fx), fl >> 7, ar)
    if d > 0: q = hits.setdefault(k, [0, 0]); q[0] += 1; q[1] += d
    if k != last: print('f', f, '重ね', fx, '＋0D %02X' % fl, '装甲', ar, '反応', e.peek8(o + 0xC), '傷', d, '差', round(dx))
    run = run + 1 if fx else (runs.append(run) if run else None) or 0
    last = k; W(o + 0x1C, 4000)
print('傷の入った f {(重ね, 印, 装甲): [回, 合計]}', hits)
print('重ねの続いた長さ（f）', runs)
