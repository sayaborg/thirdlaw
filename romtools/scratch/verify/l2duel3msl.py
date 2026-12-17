"""検証 222：試合 3 人目の 2 つ目の銃（r10＋4 の処理 $060A1F34→$060A1F44→$060A1F5C）が 1 回に出す誘導弾（考える処理 $06036454→$06036528）の数と間・出た所・命を数える（実）。
  自機は 90 f ごとに左右へ歩かせ（近くで撃つ段の繰り返しを避ける）、耐久は毎 f 700 に戻す。python3 l2duel3msl.py f数 状態"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'
OT = 0x06018824
e = Sat(); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v & 0x8000 else v
e.load(open(SAVE + sys.argv[2], 'rb').read()); e.run(1)
while e.peek16(0x06018A58) & 0x200:   # 一時停止を解く（222 章）
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
b = OT + 120 * 112; prev = set(); out = []
for f in range(int(sys.argv[1])):
    e.poke8(OT + 120 * 3 + 0x1C, 700 >> 8); e.poke8(OT + 120 * 3 + 0x1D, 700 & 255)
    e.step(['LEFT'] if (f // 90) % 2 else ['RIGHT'])
    cur = {k for k in range(113, 300) if 0x06036454 <= L(OT + 120 * k + 4) <= 0x06036528 or L(OT + 120 * k + 4) == 0x06036528}
    new = cur - prev; prev = cur
    if new:
        o = OT + 120 * min(new)
        out.append(f)
        print(f, '新しい誘導弾', len(new), '出た所（相手から px）', (s16(e.peek16(o + 0x20)) - s16(e.peek16(b + 0x20))) / 16, (s16(e.peek16(o + 0x22)) - s16(e.peek16(b + 0x22))) / 16, '相手の r10+26', s16(e.peek16(b - 36 + 26)))
print('間', [b - a for a, b in zip(out, out[1:])])
