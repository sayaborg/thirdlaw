"""検証 584：レイノス2 で、鳴り続ける音（口 3。20・2D など）が頼まれてから、次に同じ口の音が頼まれて止まるまでの f を数える。 python3 l2ch3.py f数 状態 …"""
import sys, time; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); N = int(sys.argv[1]); SLOT = 0x06004DB4
def P(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
for st in sys.argv[2:]:
    e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(1); o = []; t = time.time()
    for f in range(N):
        P(0x060189A8, 700); P(SLOT + 12, 0x28); P(SLOT + 14, 0); e.step(['START'] if f % 90 < 2 and f < 600 else ['RIGHT'] if f % 200 < 60 else []); v = e.peek16(SLOT + 12)
        if v != 0x28: o.append('%d:%02X' % (f, v))
        if time.time() - t > 45: break
    print(st, 'f', f, ' '.join(o)[:900], flush=True)
