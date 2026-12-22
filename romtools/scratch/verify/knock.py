# 敵の弾が当たった時に自機の動きが変わるか：同じ所から「弾を当てる」「弾を離して置く」の 2 回を進めて比べる（検証 311 章）。
# 使い方：python3 knock.py v|l|l2 状態 [l2 の弾の記録の番号（重い弾に差しかえる）]
import os, struct, sys
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(D, '..', '..', '..'); sys.path[:0] = [D, os.path.join(ROOT, 'romtools')]
g, st = sys.argv[1:3]; S = os.path.join(ROOT, 'assets/original/romdata/states')
if g == 'l2':
    import leynos2_weapon_fire as W
    e = W.e; OT, P, HP = 0x06018824, 0x06018994, 0x060189A8; r = lambda a: W.s16(e.peek16(a)); W.load(st)
    def p(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
    slots = lambda: [OT + 120 * n + 8 for n in range(113, 300) if e.peek16(OT + 120 * n + 4) == 0x0603 and e.peek16(OT + 120 * n + 6) in (0x5374, 0x5380)]
    full = lambda: p(HP, 700); hp = lambda: r(HP); pos = lambda: (r(P + 24), r(P + 26))
    def put(q, dx, dy): p(q + 24, r(P + 24) + dx * 16 - r(q + 8)); p(q + 26, r(P + 26) - 256 + dy * 16 - r(q + 10))
    look = lambda: (e.peek8(0x06018976), r(P + 8), r(P + 10), r(P + 24), r(P + 26), sum(r(W.SLOT + 64 * i + 8) for i in range(6)))   # 最後は残りの弾（撃てたか）
    J, F = 'A', 'B'; bv = lambda q: (r(q + 8) / 16, r(q + 10) / 16)
else:
    from emu import Emu
    e = Emu(g); e.load(open(os.path.join(S, *(['leynos'] if g == 'l' else []), st), 'rb').read())
    def mem():
        if g == 'v': return e.ram()[0x7E0000]
        b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
    E = '<' if g == 'v' else '>'; u = lambda a, t='h': struct.unpack_from(E + t, mem(), a)[0]
    if g == 'v':
        X, Y, V, U, PL, HP = 0x22, 0x26, 0x18, 0x1C, 0x14CA, 0x14D4; J, F = 'B', 'Y'
        def p(a, v): e.data.memory.assign(0x7E0000 + a, '<i2', v)
        full = lambda: p(HP, 400); hp = lambda: u(HP); slots = lambda: [s for s in range(0x1286, 0x14CA, 0x3A) if u(s) and u(s + 2, 'H') in (0x8283, 0x8483)]
    else:
        X, Y, V, U, PL, HP = 0xC, 8, 0x1E, 0x22, 0xB030, 0xB044; J, F = 'B', 'A'
        def p(a, v): v &= 0xFFFF; e.data.memory.assign(0xFF0000 + a, '|u1', v >> 8); e.data.memory.assign(0xFF0000 + a + 1, '|u1', v & 255)
        full = lambda: e.data.memory.assign(0xFF0000 + HP, '|u1', 16); hp = lambda: mem()[HP]
        slots = lambda: [s for s in range(0xA950, 0xB030, 0x2C) if u(s, 'H') == 0x6ED4 and mem()[s + 0x18]]
    bv = lambda q: (u(q + V, 'i') / 65536, u(q + U, 'i') / 65536)
    def put(q, dx, dy): vx, vy = bv(q); p(q + X, u(PL + X) + dx - round(vx)); p(q + Y, u(PL + Y) + dy - round(vy))
    look = lambda: ('%04X' % u(PL, 'H'), u(PL + V, 'i'), u(PL + U, 'i'), u(PL + X) + (u(0x19CC) if g == 'v' else 0), u(PL + Y), sum(1 for s in range(0x112A, 0x1286, 0x3A) if u(s)) if g == 'v' else u(0xD09A))   # 最後は自機の弾の数／残りの弾
for f in range(3000):
    full(); e.step([] if f % 60 < 40 or g == 'v' else ['RIGHT'])
    if f > 5 and slots(): break
q = slots()
if not q: sys.exit('弾が出ない')
q = q[0]
if g == 'l2' and len(sys.argv) > 3: a = 0x060390EC + 20 * int(sys.argv[3]); p(q - 8, a >> 16); p(q - 6, a & 0xFFFF)
first = e.save(); print(g, st, 'f', f, '弾', hex(q), '速さ', bv(q), '自機', look())
for name, pre, k in (('止まる', [], []), ('右へ歩く', [['RIGHT']] * 25, ['RIGHT']), ('撃つ', [], [F]), ('空中', [[J]] * 14, [])):
    out = []
    for near in (0, 1):
        e.load(first)
        for x in pre: full(); put(q, 0, -100); e.step(x)
        full(); h = hp(); put(q, 0, 0 if near else -100); o = []; d = 0
        for i in range(90):
            for s in slots():
                if i or s != q: put(s, 0, -100)
            e.step(k); o.append(look()); d = max(d, h - hp())
        out.append(o); 
        if near: print(name, '傷', d, '弾の欄', o[0][-1], '→', o[-1][-1], end=' ')
    a, b = out; diff = [i for i in range(90) if a[i] != b[i]]
    print('違う f：なし' if not diff else '違う f %d 個、%d〜%d：%s' % (len(diff), diff[0], diff[-1], [(i, a[i], b[i]) for i in diff[:4]]), flush=True)
