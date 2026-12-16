"""レイノス2：任務 2 の基地の中で、最後の敵（種類 14、$060A5D58）が逃げて任務が終わる所を記録する（解析 52）。
  python3 romtools/leynos2_m2_escape.py [フレーム数]   # l2_m2_base.st から。標準出力に 100 フレームおきと、会話・印が変わった所
やり方：自機は動かさない。会話を送るため A と B を交互に押す（B は撃つので、敵に少し傷が入る）。自機の耐久力は 700 に保つ。
記録：任務の段階（$0601FDB8）、$0602F9D0、経過の秒（$002FFC4C）、会話の番号（$06018A58）、最後の敵の考える処理・位置・耐久力。"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'; OT = 0x06018824
e = Sat(); e.run(2); e.load(open(SAVE + 'l2_m2_base.st', 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v > 32767 else v
last = None
for f in range(int(sys.argv[1]) if len(sys.argv) > 1 else 6000):
    e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255)
    e.step(['A'] if f % 40 < 2 else ['B'] if 20 <= f % 40 < 22 else [])
    k = (L(0x0601FDB8), e.peek8(0x0602F9D0), e.peek8(0x06018A58))
    if f % 100 == 0 or k != last:
        b = [(n, '%08X' % L(OT + 120 * n), round(s16(e.peek16(OT + 120 * n + 0x20)) / 16 - 1024), round(s16(e.peek16(OT + 120 * n + 0x22)) / 16 - 1024), e.peek16(OT + 120 * n + 0x1C))
             for n in range(81, 113) if L(OT + 120 * n + 4) == 0x060A5E24]
        print(f, '段階 %08X' % k[0], 'F9D0', k[1], '秒', (e.peekL8(0x2FFC4C) << 8) | e.peekL8(0x2FFC4D), '会話', k[2], '最後の敵', b, flush=True)
        last = k
        if k[0] == 0: break
