"""検証 355：試合 3 人目を自機の弾で撃ち、撃たれた反応 → 構え（姿勢 42・装甲 9）→ 跳ぶ、の並びと傷を実機で見る。 python3 l2duel3guard.py 状態 f 撃つボタン"""
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, F, B = sys.argv[1], int(sys.argv[2]), sys.argv[3]
OT = 0x06018824; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + st + '.st', 'rb').read()); e.run(1)
s16 = lambda a: (e.peek16(a) ^ 0x8000) - 0x8000
def W(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
for _ in range(20):
    if not e.peek16(0x06018A58) & 0x200: break
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
o = OT + 112 * 120; last = None; hp0 = s16(o + 0x1C); tot = {}
for f in range(F):
    W(OT + 360 + 0x1C, 700); dx = s16(o + 0x20) / 16
    k = [B] if f % 6 < 4 else []
    k += ['RIGHT'] if dx > 110 else ['LEFT'] if dx < -110 else []
    e.step(k)
    hp, ar = s16(o + 0x1C), e.peek16(o + 0x1E); fn = e.peek16(o - 36 + 36) << 16 | e.peek16(o - 36 + 38)
    if hp < hp0: d = tot.setdefault(ar, [0, 0]); d[0] += 1; d[1] += hp0 - hp
    if hp < hp0 or (fn, ar) != last: print('f', f, '段 %07X' % fn, '装甲', ar, '姿勢', e.peek8(o + 8), '反応', e.peek8(o + 12), '+D %02X' % e.peek8(o + 13), '傷', hp0 - hp, '差 横 %.0f 縦 %.0f' % (dx, s16(o + 0x22) / 16), '速さ', s16(o + 0x10), s16(o + 0x12))
    last = (fn, ar); W(o + 0x1C, 8000); hp0 = 8000
print('装甲ごとの傷 {装甲: [回, 合計]}', tot)
