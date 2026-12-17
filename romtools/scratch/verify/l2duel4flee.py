"""検証 223（224 で 5 人目にも使う。状態を l2_duel_m3_r5 にする）：試合 4 人目（段 $060A5FCC〜、物体 112）を倒したあとの逃げ（$060A63E8→$060A6430）を実機で見る（実）。
  一時停止を START で解き、200 f 後に耐久（物体 ＋1C）を 0 にして、段・位置（自機からの相対）・速さ・物の残り・会話・煙 $060368A8 の数を書く。
  python3 l2duel4flee.py f数 [状態]"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'
OT = 0x06018824
e = Sat(); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v & 0x8000 else v
e.load(open(SAVE + (sys.argv[2] if len(sys.argv) > 2 else 'l2_duel_m3_r4.st'), 'rb').read()); e.run(1)
while e.peek16(0x06018A58) & 0x200:
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
b = OT + 120 * 112; p = None; q = None; smoke = 0; seen = set()
for f in range(int(sys.argv[1])):
    e.poke8(OT + 120 * 3 + 0x1C, 700 >> 8); e.poke8(OT + 120 * 3 + 0x1D, 700 & 255)
    if f == 200: e.poke8(b + 0x1C, 0); e.poke8(b + 0x1D, 0)
    e.step([])
    st = L(b); h = L(b + 4)
    for k in range(113, 300):
        if L(OT + 120 * k + 4) == 0x060368A8 or L(OT + 120 * k) == 0x060368A8:
            if k not in seen: seen.add(k); smoke += 1
        else: seen.discard(k)
    tk = e.peek16(0x06018A58)
    if st != p or f % 300 == 0 or (h, tk) != q or 298 <= f < 500 and f % 20 == 0:
        q = (h, tk)
        print(f, '段', hex(st), '毎 f', hex(h), '位置', s16(e.peek16(b + 0x20)) / 16 - 1024, s16(e.peek16(b + 0x22)) / 16 - 1024, '速さ', s16(e.peek16(b + 16)) / 16, s16(e.peek16(b + 18)) / 16, '数え', s16(e.peek16(b - 36 + 16)), '会話', hex(e.peek16(0x06018A58)), '煙', smoke, '1 人目の物', hex(L(OT + 120 * 113 + 4)))
    p = st
