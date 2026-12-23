# レイノス2：任務の始まりから、ボタンが効き始める f を実機で見る（検証 469 章）。使い方：python3 l2ctrl.py 状態 f数 間
#  間 f おきに、1 つのボタンを 10 f 押した時と押さない時で、自機の記録（$06018968〜 の位置 ＋9C・＋A2 と動きの状態 ＋14）を比べる
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % sys.argv[1], 'rb').read()); e.run(1); P = 0x06018968
sig = lambda: (e.peek8(P + 14), e.peek16(P + 0x9C), e.peek16(P + 0xA2))
last = None
for f in range(0, int(sys.argv[2]), int(sys.argv[3])):
    st = e.save(); r = {}
    for k in ('', 'LEFT', 'RIGHT', 'UP', 'DOWN', 'A', 'B', 'C'): e.load(st); e.run(10, [k] if k else []); r[k] = sig()
    ok = ' '.join(k for k in r if r[k] != r['']) or 'なし'; e.load(st); q = (ok, sig()[0])
    if q != last: print(sys.argv[1], 'f', f, '効くボタン', ok, '状態', sig())
    last = q; e.run(int(sys.argv[3]))
