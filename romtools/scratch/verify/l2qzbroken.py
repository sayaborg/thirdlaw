# レイノス2 任務 7：QZ の部品（物体 101〜112）を 1 つずつこわし、描く命令の絵が何に替わるか（検証 491 章）。使い方：python3 l2qzbroken.py [進める f 560] [画面を置くフォルダ]
# 部品ごとに、耐久を 0 にして 1・20・59 f 後に、こわす前と比べて増えた絵・減った絵（色の表が体と同じ物すべて）を書く。最後の行は、本体 2 つ目（100）を倒した時の時間の並び
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from collections import Counter
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
N = int(sys.argv[1]) if len(sys.argv) > 1 else 560; OUT = sys.argv[2] if len(sys.argv) > 2 else None; T = 0x06018824
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_begin_m7.st', 'rb').read())
def step(): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([])
def pics(): return Counter('%X %d×%d' % (q['src'], q['w'], q['h']) for q in cmds(parse(e.save())[0]) if q['colr'] == 0x2500)
def shot(n):
    if OUT: from PIL import Image; import numpy as np; Image.fromarray(np.array(e.img())[..., :3]).save('%s/qz_%s.png' % (OUT, n))
def kill(n):
    for a in range(4): e.poke8(T + 120 * n + 28 + a, 0)
for f in range(N): step()
s0 = e.save(); b = pics(); shot(0); print('こわす前', dict(b))
for n in range(101, 113):
    e.load(s0); kill(n); o = []
    for f in range(60):
        step()
        if f in (1, 20, 59): p = pics(); o.append('%d f ＋%s －%s' % (f, dict(p - b), dict(b - p)))
    shot(n); print('部品', n, '｜'.join(o), flush=True)
e.load(s0); kill(100); last = None
for f in range(300):
    step(); p = tuple(sorted(pics().items()))
    if p != last: print('本体を倒して %d f：絵 %d 枚' % (f, sum(v for _, v in p)), '減った', dict(b - Counter(dict(p))), '増えた', dict(Counter(dict(p)) - b)); last = p
