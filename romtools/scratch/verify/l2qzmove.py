"""検証 326：任務 7 の QZ の芯（物体 99、毎 f の処理 $060A064C）の段の移り・長さ・速さ・自機との差を書く（実）。
  python3 l2qzmove.py 状態 f数 キーの列（例 -:600,RIGHT:300）   キーはくり返す"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + sys.argv[1], 'rb').read()); e.run(1); OT = 0x06018824
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v >= 32768 else v
KS = [(k.split('+') if k != '-' else [], int(n)) for k, n in (q.split(':') for q in sys.argv[3].split(','))]; tot = sum(n for _, n in KS)
def key(f):
    f %= tot
    for k, n in KS:
        if f < n: return k
        f -= n
b = OT + 120 * 99; me = OT + 360; cur = None; t0 = 0; hit = 0; low = 0; hi = 0; kids = {}
for f in range(int(sys.argv[2])):
    q = s16(e.peek16(me + 0x1C)); hit += max(0, 700 - q) if f else 0
    if f and q < 700 and 700 - q > 40: print('  ', f, '自機の減り', 700 - q)
    e.poke8(me + 0x1C, 2); e.poke8(me + 0x1D, 188); e.step(key(f)); s = L(b); vx, vy = s16(e.peek16(b + 0x10)) / 16, s16(e.peek16(b + 0x12)) / 16
    dx, dy = (s16(e.peek16(b + o)) / 16 - s16(e.peek16(me + o)) / 16 for o in (0x20, 0x22)); low = min(low, vx); hi = max(hi, vx)
    for n in range(4, 200):
        if L(OT + 120 * n + 4) == 0x0603523C:
            if n not in kids: print('  ', f, '光か何か $0603523C 枠', n, '中身 %08X' % L(OT + 120 * n)); kids[n] = f
        elif n in kids: print('  ', f, '枠', n, 'が終わった 長さ', f - kids.pop(n))
    if s != cur:
        print(f, '時計', e.peekL8(0x002FFC4C) << 8 | e.peekL8(0x002FFC4D), '%08X → %08X' % (cur or 0, s), '長さ', f - t0, '速さ', vx, vy, '自機からの差', (dx, dy), 'ここまでの横の速さ', low, hi); cur = s; t0 = f; low = hi = vx
print('減りの合計', hit)
