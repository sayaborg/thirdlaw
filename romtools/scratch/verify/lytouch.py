"""検証 342：レイノスの、触れると傷を与える物（$4D7E を呼ぶ物）が自機に当たる範囲を実機で測る。自機を物からのずれ（1〜2 px 刻み）へ置いて、耐久が減る所を並べる。
 python3 lytouch.py 状態 処理 [進める f]"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from leynos_watch import emu, mem, w16, s16, D, SLOTS
h = int(sys.argv[2], 16); F = int(sys.argv[3]) if len(sys.argv) > 3 else 3000
e = emu(); e.load(open(D + sys.argv[1] + '.bin', 'rb').read())
def word(a, v): e.data.memory.assign(0xFF0000 + a, '>i2', v)
a = None
for f in range(F):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 100); e.step(['RIGHT'] + (['C'] if f % 40 < 20 else [])); m = mem(e)
    q = [s for s in SLOTS if w16(m, s) == h and 24 < s16(w16(m, s + 0xC)) < 200 and 30 < s16(w16(m, s + 8)) < 170]
    if q: a = q[0]; break
if a is None: sys.exit('出なかった')
st = e.em.get_state(); print(sys.argv[1], '処理 %X' % h, 'f', f, '枠 %X' % a, '画面', s16(w16(m, a + 0xC)), s16(w16(m, a + 8)))
def hit(dx, dy):
    e.em.set_state(st); m = mem(e); word(0xB03C, s16(w16(m, a + 0xC)) + dx); word(0xB038, s16(w16(m, a + 8)) + dy); word(0xB04E, 0); word(0xB052, 0)
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 100); e.step([]); return 100 - int(mem(e)[0xB044])
print('横', {d: hit(d, 0) for d in range(-26, 27, 2)}); print('縦', {d: hit(0, d) for d in range(-28, 29, 2)})
