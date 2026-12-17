"""検証 206：任務 6 の宇宙の小さい敵 R14（種類 $060A013C、考える処理 ＋4＝$060A0234）が、重力のある要塞の中で着く段 $060A09AC に入るかを見る（実）。
  物 0〜112 で ＋4 が $060A0234 の物の ＋0（動きの段）を f ごとに集め、段ごとの f 数と、そのときの重力 $060189E0（任務の重力の値）を出す。自機の耐久は毎 f 戻す。
  python3 l2r14land.py f数 状態…"""
import sys, os, collections
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'
OT = 0x06018824
e = Sat(); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
for st in sys.argv[2:]:
    e.load(open(SAVE + st, 'rb').read()); e.run(1)
    seen = collections.Counter(); first = {}
    for f in range(int(sys.argv[1])):
        e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255)
        e.step(['RIGHT'] if (f // 120) % 3 else [])
        for n in range(113):
            a = OT + 120 * n
            if L(a + 4) == 0x060A0234:
                s = L(a); seen[s] += 1; first.setdefault(s, f)
    print(st, ' '.join('%08X:%d(f%d)' % (k, v, first[k]) for k, v in sorted(seen.items())))
