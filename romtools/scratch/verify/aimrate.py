# 自機の照準の回る速さ・範囲・銃口の高さを測る（検証 310 章）。使い方：python3 aimrate.py v|l|l2
#  v：$14FA（256 で 1 段、4096 で 180 度。v は 0 が真上・4096 が真下、l は 4096 が真上）、l：$B04A、l2：$060189A0（1024 で 1 周、上がー）。
import json, os, struct, sys
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(D, '..', '..', '..'); sys.path[:0] = [D, os.path.join(ROOT, 'romtools')]
g = sys.argv[1]; S = os.path.join(ROOT, 'assets/original/romdata/states')
if g == 'l2':
    import leynos2_weapon_fire as W
    e = W.e; a = lambda: W.s16(e.peek16(0x060189A0)); W.load('l2_m1_play.st'); e.run(2)
    T = [e.peek8(0x06025563 + i) for i in range(5 * 32)]; sb = lambda v: v - 256 if v > 127 else v; G = {}
    for k in W.R:
        w = W.R[k]; b = [w[1] >> 8, w[1] & 255, w[3] >> 8, w[3] & 255]
        G.setdefault((T[5 * (b[2] & 31)], sb(b[0]) * 4, sb(b[1]) * 4), []).append('%s(%s)' % (W.N.get(k, '') if isinstance(W.N, dict) else '', k))
    print('武器の表：（自動の速さ／f、上の端、下の端）→ 武器'); [print(' ', q, len(v), v[:12]) for q, v in sorted(G.items(), reverse=True)]
    for sp in range(1, 5):   # 手動の速さの設定（枠の ＋7）
        W.load('l2_m1_play.st'); e.run(2)
        for _ in range(2): e.step(['L'])
        for _ in range(3): e.step([])
        for s in range(6): e.poke8(W.SLOT + 64 * s + 7, e.peek8(W.SLOT + 64 * s + 7) & 0xF8 | sp)
        o = [a()]
        for _ in range(20): e.step(['UP']); o.append(a())
        print('手動の速さの欄', sp, o)
    W.load('l2_m1_play.st'); e.run(2); q = W.objs()
    for f in range(30):
        e.step(['B']); n = W.objs(); d = [(k, v) for k, v in n.items() if k not in q or q[k][0] != v[0]]
        if d: print('撃った f', f, [('%08X' % v[0], round(v[2] - W.s16(e.peek16(0x06018994 + 24)) / 16, 1), round(v[3] - W.s16(e.peek16(0x06018994 + 26)) / 16, 1)) for k, v in d]); break
        q = n
else:
    from emu import Emu
    e = Emu(g); raw = open(os.path.join(S, 'st_after11b.bin' if g == 'v' else 'leynos/st_boot_22.bin'), 'rb').read()
    def mem():
        if g == 'v': return e.ram()[0x7E0000]
        b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
    E = '<' if g == 'v' else '>'; u = lambda m, a, t='h': struct.unpack_from(E + t, m, a)[0]; A = 0x14FA if g == 'v' else 0xB04A
    X, Y, P = (0x22, 0x26, 0x14CA) if g == 'v' else (0xC, 8, 0xB030)
    print('はじめの角', u(mem(), A), '速さ', u(mem(), 0x1968 if g == 'v' else 0xB04C))
    for k in (['UP'], ['DOWN'], ['UP', 'RIGHT'], ['DOWN', 'RIGHT'], ['RIGHT']):
        e.load(raw); [e.step([]) for _ in range(20)]; o = [u(mem(), A)]
        for _ in range(45): e.step(k); o.append(u(mem(), A))
        r = []
        for _ in range(30): e.step([]); r.append(u(mem(), A))
        print(k, o[:6], '→', o[-1], '（%d f）' % o.index(o[-1]), '離して 30 f', r[-1])
    e.load(raw); [e.step([]) for _ in range(20)]; m = mem(); R = range(0x112A, 0x1286, 0x3A) if g == 'v' else range(0xA000, 0xC000, 2)
    for f in range(20):
        e.step(['Y'] if g == 'v' else ['A']); q = mem()
        d = [(hex(s), '%04X' % u(q, s, 'H'), u(q, s + X) - u(q, P + X), u(q, s + Y) - u(q, P + Y)) for s in R if s != P and u(m, s, 'H') == 0 and u(q, s, 'H') and 0 < abs(u(q, s + X) - u(q, P + X)) < 60 and abs(u(q, s + Y) - u(q, P + Y)) < 40]
        if d: print('撃った f', f, '（枠、処理、自機の点から横・縦）', d[:6]); break
        m = q
