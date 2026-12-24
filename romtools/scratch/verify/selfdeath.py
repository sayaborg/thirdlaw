# 3 作品の自機が倒れる時に、f ごとに何が起きるか（生まれた物・自機の処理と絵・画面の写し）を並べる（検証 556）。使い方：python3 -W ignore selfdeath.py v|l|l2 状態 [f 数 [写しの置き場（コミットしない） [air|run]]]
#  倒し方：v 耐久 $14D4 を 0、l 耐久 $B044 を −1、l2 耐久の写し $060189A8 を −1（どちらも負でないと倒れない）
import sys, struct, collections; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
g, st = sys.argv[1:3]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 400; out = sys.argv[4] if len(sys.argv) > 4 else ''; s16 = lambda v: v - 65536 if v > 32767 else v
if g == 'v':
    from emu import Emu
    e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); shot = e.shot
    def look():
        m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; x, y = W(0x14EC), W(0x14F0)
        return {s: ('%04X' % W(s), s16(W(s + 0x22) - x & 65535), s16(W(s + 0x26) - y & 65535)) for s in range((0x9B0 - 0x600) % 0x3A + 0x600, 0x17BC, 0x3A) if W(s) and W(s + 2) & 0x7F == 3 and s != 0x14CA}, ('%04X' % W(0x14CA), '絵%04X' % W(0x14D0), '横%d 縦%d' % (s16(x), s16(y)), '係%04X' % W(0x0202))
    kill = lambda: e.data.memory.assign(0x7E14D4, '<u2', 0); hold = lambda: None
elif g == 'l':
    from leynos_watch import emu, mem, w16, D
    e = emu(); e.load(open(D + st + '.bin', 'rb').read()); shot = e.shot; P = lambda a, t, v: e.data.memory.assign(0xFF0000 + a, t, v)
    def look():
        m = mem(e); u = lambda a: w16(m, a) & 0xFFFF; x, y = u(0xB03C), u(0xB038)
        return {a: ('%04X' % u(a), s16(u(a + 12) - x & 65535), s16(u(a + 8) - y & 65535)) for a in range(0xA950, 0xB710, 0x2C) if u(a) and a != 0xB030}, ('%04X' % u(0xB030), '絵%04X' % u(0xB040), '横%d 縦%d' % (s16(x), s16(y)), '係%04X%04X' % (u(0x8000), u(0x8002)))
    kill = lambda: P(0xB044, '|u1', 255)
    hold = lambda: P(0xB044, '|u1', 16)
else:
    import leynos2_weapon_fire as WF
    e = WF.e; WF.load(st + '.st'); w = e.peek16; L = lambda a: w(a) << 16 | w(a + 2); B = 0x06018824; shot = lambda n: e.img().save(n)
    def look():
        x, y = L(0x060189FC), L(0x06018A00); q = lambda a: s16(w(a))
        return {i: ('%08X' % L(B + 120 * i + 4), q(B + 120 * i + 0x20) - x, q(B + 120 * i + 0x22) - y) for i in range(4, 300) if L(B + 120 * i + 4) >> 24 == 6}, ('%08X' % L(0x06018990), '横%d 縦%d' % (x // 16, y // 16))
    kill = lambda: (e.poke8(0x060189A8, 255), e.poke8(0x060189A9, 255)); hold = lambda: (e.poke8(0x060189A8, 2), e.poke8(0x060189A9, 188))
PAD = {'air': {'v': ['B', 'RIGHT'], 'l': ['B', 'RIGHT'], 'l2': ['A', 'RIGHT']}, 'run': dict.fromkeys(('v', 'l', 'l2'), ['RIGHT'])}.get(sys.argv[5] if len(sys.argv) > 5 else '', {}).get(g, []); K = 5 if not PAD else 45   # air・run：動いている間に倒す
old = pv = None
for f in range(N):
    if f == K: kill()
    elif f < K: hold()
    e.step(PAD if f < K else []); o, p = look()
    if p != pv and (pv is None or p[0] != pv[0] or p[1] != pv[1] or f % 40 == 0 or PAD and 0 <= f - K < 100 and (f - K) % 8 == 0): print('f%d 自機' % (f - K), *p); pv = p
    if old is not None:
        C = collections.defaultdict(list)
        for s in o:
            if s not in old or old[s][0] != o[s][0]: C[o[s][0] + ('' if s not in old else '（移る）')].append(o[s][1:])
        for h, v in C.items(): print('f%d  +%s ×%d' % (f - 5, h, len(v)), v[:6])
    old = o
    if out and shot and f >= K and (f - K) % 20 == 0: shot('%s/%s_%03d.png' % (out, g, f - 5))
