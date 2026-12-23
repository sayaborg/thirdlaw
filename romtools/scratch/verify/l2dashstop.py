"""物の処理の番地が並びの順に替わった f を数える（実）。止まりぎわ・止まる段の長さを測る。
  python3 l2dashstop.py 状態 f数 番地…（16 進。数える処理の番地。例：任務 6 の人型 60A4424 60A44E8）"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
want = {int(a, 16) for a in sys.argv[3:]}
e.load(open('/home/claude/rom/saturn_save/' + sys.argv[1] + '.st', 'rb').read()); e.run(1)
now = {}
for f in range(int(sys.argv[2])):
    e.poke8(OT + 360 + 0x1C, 2); e.poke8(OT + 360 + 0x1D, 188); e.step([])
    for k in range(81, 113):
        h = L(OT + 120 * k); p = now.get(k)
        if p and p[0] == h: continue
        if p and p[0] in want: print('枠', k, hex(p[0]), f - p[1], 'f → 次', hex(h), flush=True)
        now[k] = (h, f)
