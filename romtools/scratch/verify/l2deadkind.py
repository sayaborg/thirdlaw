"""検証 198：任務 1・2・4 の種類の入口 $060A0E48（耐久 20000、逃げると罰点 +1）の物が、状態ファイルの物体の表にいるかを見る（実）。
  物体の表（$06018824 から 120 B×113）のどこかの語に、この種類の処理の番地（$060A0EEC・$060A0FE0・$060A18D8・$060A18DC・$060A18F4）があれば出す。
  python3 l2deadkind.py 状態…"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'
H = {0x060A0EEC, 0x060A0FE0, 0x060A18D8, 0x060A18DC, 0x060A18F4}
OT = 0x06018824
e = Sat(); e.run(2)
for st in sys.argv[1:]:
    e.load(open(SAVE + st, 'rb').read()); e.run(1)
    hit = []; seen05d4 = 0
    for n in range(113):
        for o in range(0, 120, 2):
            v = (e.peek16(OT + 120 * n + o) << 16) | e.peek16(OT + 120 * n + o + 2)
            if v in H: hit.append((n, o, hex(v)))
    # 同じ時に、のちの処理の表（物体の外の 3 つの組）も見る：物体ごとの補助の組 r9・r11 は $0601C000〜$06020000 にある
    for a in range(0x06019000, 0x06020000, 2):
        v = (e.peek16(a) << 16) | e.peek16(a + 2)
        if v in H: hit.append(('aux', hex(a), hex(v)))
    print(st, 'なし' if not hit else hit[:8])
