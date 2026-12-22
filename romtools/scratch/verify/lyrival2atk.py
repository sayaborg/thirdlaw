"""検証 340：レイノス 8c の 2 回目の一騎打ちの相手（$52A2 → $B518）の攻撃を実機で測る。相手の段 ＋$28・数え ＋$2A、出した弾 $6C78、自機の耐久の減りを並べる。
 python3 lyrival2atk.py [動き出してからの f 数] [near=px：自機を毎 f 相手の横 px の所に置く]"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from leynos_verify import nav
from leynos_watch import emu, mem, w16, s16, s32, D, SLOTS
N = int(sys.argv[1]) if len(sys.argv) > 1 else 700; near = next((int(a[5:]) for a in sys.argv if a.startswith('near=')), None)
e = emu(); e.load(open(D + 'st_scene8c.bin', 'rb').read()); e.run(1)
bot = nav('8c', [(73, 128), (1250, 1430), (2400, 1390)], gravity=False, margin=(10, 14))
put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
def word(a, v): e.data.memory.assign(0xFF0000 + a, '>i2', v)
m = mem(e); slot = None; g = 0; last = None; seen = set()
for f in range(12000):
    put(0xB044, 100); hp0 = 100
    e.step(bot(f, m) if slot is None else (['A'] if f % 16 < 2 else [])); m = mem(e)
    if slot is None:
        for a in SLOTS:
            if w16(m, a) == 0x52A2: slot = a; print(f, '動き出した 枠 %X 耐久 %d' % (a, m[a + 0x14])); break
        continue
    g += 1; ph, n = w16(m, slot + 0x28), s16(w16(m, slot + 0x2A)); dx, dy = s16(w16(m, slot + 0xC)) - s16(w16(m, 0xB03C)), s16(w16(m, slot + 8)) - s16(w16(m, 0xB038))
    if ph != last: print(g, 'f 段', ph, '数え', n, '相手−自機', dx, dy); last = ph
    if m[0xB044] < 100: print(g, 'f 傷', 100 - m[0xB044], '段', ph, '数え', n, '差', dx, dy, '自機の横の速さ', round(s32(m, 0xB04E), 2))
    for a in SLOTS:
        if w16(m, a) == 0x6C78 and (a, w16(m, a + 0x26)) and a not in seen: seen.add(a); print(g, 'f 弾 枠 %X' % a, '威力', m[a + 0x13], '速さ', round(s32(m, a + 0x1E), 3), round(s32(m, a + 0x22), 3), '位置の差', s16(w16(m, a + 0xC)) - s16(w16(m, slot + 0xC)), s16(w16(m, a + 8)) - s16(w16(m, slot + 8)))
        elif w16(m, a) != 0x6C78: seen.discard(a)
    if near is not None: word(0xB03C, s16(w16(m, slot + 0xC)) + near); word(0xB038, s16(w16(m, slot + 8)))
    if g >= N: break
