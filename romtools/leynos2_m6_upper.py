"""レイノス2：任務 6 を原作の進行のまま「上の道」へ進め、`$060A37A4`（人型の機体）とふつうに出会う状態を作る（解析 50 の 6 章）。
  python3 romtools/leynos2_clear.py l2_run_m6_12000.st 3000 l2_m6_open.st   # 先に：外の敵を倒して要塞の入り口を開ける
  python3 romtools/leynos2_m6_upper.py   # l2_m6_open.st から、l2_m6_upper.st・l2_m6_37a4.st・l2_m6_37a4_go.st を書く
手順（書きかえるのは自機の位置と耐久力だけ。限界・段階・道の印は原作の処理が動かす）：
  1. 自機を縦 900 に置いたまま、右の限界の手前まで順に置き、2400 フレーム待つ（会話は送る）。要塞の入り口の段階 $060374BC → $06037510 が、
     カメラの縦（2048 px 以下なら 1＝上、2560 px 以上なら 4＝下、ほかは 2＝中）で道の印 $002FFC35 を決める。→ l2_m6_upper.st
  2. 上の道の段階（$06037560・$060375B8・…）は、カメラが決まった横をこえると限界を広げる。自機を、そのときの限界の中で
     的（`$060A37A4` の配置。自機の系で横 14304・縦 2992。縦は床の少し上の 2900 に置く）へ向けて順に置き、
     `$060A37A4` が物体 81〜112 に出た所で止める。→ l2_m6_37a4.st
  3. 右を 200 フレーム押して近づく（横 150 px・縦 110 px の中に入ると会話を出して動き出す。$060A3BF8）。会話は A と B を交互に押して送る。→ l2_m6_37a4_go.st
注：物体の位置は自機からの相対で持たれていて、自機が歩くとほかの物がずれる仕組み。自機の位置を書きかえても、もう出ている物は
自機と一緒に動いてしまう（出す頼みで出した物が「動かない」と見えたのも、これと考えられる【推定】）。なので 3 は書きかえず、歩いて近づく。
"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'; P = 0x06018960; OT = 0x06018824; STAGE = 0x0601FDB8; LIM = 0x060202E0
e = Sat(); e.run(2); e.load(open(SAVE + 'l2_m6_open.st', 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
def W32(a, v):
    for i in range(4): e.poke8(a + i, (v >> (24 - 8 * i)) & 255)
def lim(): return [L(LIM + 4 * k) // 16 - 1024 for k in range(4)]
def it(): return [n for n in range(81, 113) if any(0x060A37A4 <= L(OT + 120 * n + k) < 0x060A4190 for k in (0, 4))]
def talk(f): return ['A'] if f % 20 < 2 else ['B'] if 10 <= f % 20 < 12 else []
def run(n, keys, place=None, stop=None):
    for f in range(n):
        if place and f < 3: W32(P + 0x9C, place[0] * 16); W16(P + 0xA2, place[1] * 16)
        W16(0x060189A8, 700); e.step(keys(f))
        if stop and stop(): return True
def show(s): print(s, '自機', L(P + 0x9C) // 16, e.peek16(P + 0xA2) // 16, '段階 %08X' % L(STAGE), '限界', lim(), '道', e.peekL8(0x2FFC35), flush=True)
# 1
x = 1100
while x <= lim()[1] - 200: run(60, lambda f: [], (x, 900)); x += 500
run(2400, talk)
show('1'); open(SAVE + 'l2_m6_upper.st', 'wb').write(e.save())
# 2
TX, TY = 14304, 2900
for i in range(60):
    l = lim(); x = min(TX, l[1] - 40); y = max(l[2] + 60, min(TY, l[3] - 60))
    if run(150, talk, (x, y), lambda: bool(it())): break
show('2 物体 %s' % it()); open(SAVE + 'l2_m6_37a4.st', 'wb').write(e.save())
# 3
n = it()[0]; a = OT + 120 * n
run(200, lambda f: ['RIGHT'])
run(1200, talk, None, lambda: L(a) not in (0x060A3BF8, 0x060A41B0, 0x060A42CC, 0x060A4110))
show('3 物体 %d 考える処理 %08X' % (n, L(a))); open(SAVE + 'l2_m6_37a4_go.st', 'wb').write(e.save())
