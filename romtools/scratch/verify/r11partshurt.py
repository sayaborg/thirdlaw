"""検証 346：任務 1 の最後の敵 R11 の部品（枠 109〜112）に傷を入れた時、本体（枠 108）の耐久が減るか（実）。
  python3 r11partshurt.py   l2_boss_m1_go から、部品 1 つの耐久を 1 回だけ 100 減らし、前後の耐久を書く。"""
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
B = open('/home/claude/rom/saturn_save/l2_boss_m1_go.st', 'rb').read()
def w(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
for wait in (30, 600):
    for part in (109, 110, 111, 112):
        e.load(B); e.run(1)
        for f in range(wait): w(0x060189A8, 9000); e.step([])
        hp = lambda: [e.peek16(OT + 120 * n + 0x1C) for n in range(108, 113)]
        a = hp(); w(OT + 120 * part + 0x1C, a[part - 108] - 100); b = hp()
        for f in range(4): w(0x060189A8, 9000); e.step([])
        print('待ち', wait, '部品', part, '処理 %08X 段 %08X' % (L(OT + 120 * part + 4), L(OT + 120 * part)), '前', a, '傷', b, '4 f 後', hp(), flush=True)
print('こわした後（部品の耐久を 0 にして 90 f 待ってから、残りの耐久を 100 減らす）')
for part in (110, 111, 112):
    e.load(B); e.run(1); e.run(30); w(OT + 120 * part + 0x1C, 0)
    for f in range(90): w(0x060189A8, 9000); e.step([])
    b = OT + 120 * part; a = hp(); arm = e.peek16(b + 0x1E); w(b + 0x1C, a[part - 108] - 100)
    for f in range(4): w(0x060189A8, 9000); e.step([])
    print('部品', part, '処理 %08X' % L(b + 4), '装甲', arm, '箱 %08X' % L(b + 0x30 - 0x30 - 4), '前', a, '4 f 後', hp(), flush=True)
print('自機の弾がこわれた部品に当たるか：こわした後の部品の当たりの印（r11＋4・＋5）と当たりの箱の表（r9＋32）、本体の装甲')
for part in (110, 112):
    e.load(B); e.run(1); e.run(30); q = OT + 120 * part; f0 = (e.peek8(q + 12), e.peek8(q + 13), L(q + 76)); w(q + 0x1C, 0)
    for f in range(90): w(0x060189A8, 9000); e.step([])
    print('部品', part, '前', f0[0], f0[1], '%08X' % f0[2], '後', e.peek8(q + 12), e.peek8(q + 13), '%08X' % L(q + 76), '本体の装甲', e.peek16(OT + 120 * 108 + 0x1E))
