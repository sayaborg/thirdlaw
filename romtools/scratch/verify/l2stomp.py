"""検証 200：任務 3 の試合 1 人目（$060A013C、跳んで踏む）が自機に与える傷を実で見る。
  自機は動かさず（または左右に歩かせ）、自機の受けた傷の合計 $002FFC40・$002FFC42（画面の DP。検証 56.1）が増えた f と、
  そのときの相手（物体の表で耐久 10000 の物）と自機の位置・相手の縦の速さを出す。
  python3 l2stomp.py f数 状態 [動かし方 none|walk]"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'
OT = 0x06018824; P = 0x06018960
e = Sat(); e.run(2); e.load(open(SAVE + sys.argv[2], 'rb').read()); e.run(1)
mode = sys.argv[3] if len(sys.argv) > 3 else 'none'
s16 = lambda v: v - 65536 if v >= 32768 else v
dp = lambda: e.peekL16(0x002FFC40) + e.peekL16(0x002FFC42)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
foe = [n for n in range(113) if L(OT + 120 * n + 4) == 0x060A0234]   # 相手＝考える処理 ＋4 が $060A0234 の物（leynos2_objs.py で物 112）
hp = lambda: e.peek16(OT + 120 * 3 + 0x1C)   # 自機の耐久（物 3）
print('相手の物', foe, '始めの傷の合計', dp(), '自機の耐久', hp())
prev = dp(); ph = hp(); hits = 0
for f in range(int(sys.argv[1])):
    k = [] if mode == 'none' else (['LEFT'] if (f // 90) % 2 else ['RIGHT'])
    e.step(k)
    d = dp(); h = hp()
    if d != prev or h != ph:
        hits += 1
        o = OT + 120 * foe[0] if foe else 0
        print('f', f, '傷の合計 +%d 自機の耐久 %d→%d' % (d - prev, ph, h), '相手 動き %08X 自機からの位置 %.1f %.1f 縦の速さ %d' % ((L(o), (s16(e.peek16(o + 0x20)) - 0x4000 * 0) / 16, s16(e.peek16(o + 0x22)) / 16, s16(e.peek16(o + 0x16))) if o else (0, 0, 0, 0)))
    prev = d; ph = h
print('合計', hits, '回、傷の合計', dp())
