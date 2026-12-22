# 自機に敵の弾が当たる範囲を、姿勢ごとに測る（検証 309 章）。使い方：python3 hitbox.py v|l|l2 [状態]
#  v・l：自機の箱の番地／番号を姿勢ごとに読む。v は敵の弾を止めて 1 px ずつずらして置き、耐久が減るかも見る。
#  l2：姿勢ごとに、敵の弾（物 113〜299、＋04＝$06035374／$06035380）を 1 px ずつずらして置き、弾が当たって消えるかを見る。
import os, struct, sys
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(D, '..', '..', '..'); sys.path[:0] = [D, os.path.join(ROOT, 'romtools')]
g = sys.argv[1]; S = os.path.join(ROOT, 'assets/original/romdata/states')
def span(hit, rng): h = [d for d in rng if hit(d)]; return ('%d〜%d%s' % (h[0], h[-1], '' if len(h) == h[-1] - h[0] + 1 else '（すき間あり %s）' % h)) if h else '当たらない'
if g == 'l2':
    import leynos2_weapon_fire as W
    e = W.e; OT = 0x06018824; P = 0x06018994   # 自機の動きの記録（＋24・＋26 が位置）
    a32 = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
    def p16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
    def shot():
        for n in range(113, 300):
            if a32(OT + 120 * n + 4) in (0x06035374, 0x06035380): return OT + 120 * n + 8   # 物の動きの記録
    st = sys.argv[2]
    W.load(st); e.run(2)
    for f in range(1500):   # 敵の弾が出るまで待ち、その弾を自機から離して止めておく
        if shot(): break
        e.step([]); p16(0x060189A8, 700)
    if not shot(): sys.exit('弾が出ない')
    first = e.save(); print(st, '弾', hex(shot() or 0), 'f', f)
    def park(q, dx, dy):
        p16(q + 24, W.s16(e.peek16(P + 24)) + dx * 16 + (W.s16(e.peek16(P + 8)) >> 4)); p16(q + 26, W.s16(e.peek16(P + 26)) + dy * 16 + (W.s16(e.peek16(P + 10)) >> 4)); p16(q + 8, 0); p16(q + 10, 0)
    for name, seq in (('立つ', [([], 12)]), ('歩く', [(['RIGHT'], 12)]), ('左へ歩く', [(['LEFT'], 12)]), ('踏み切り', [(['A'], 5)]), ('空中', [(['A'], 14)]), ('噴射', [(['A'], 8), ([], 6), (['A'], 6)]), ('ダッシュ', [(['RIGHT', 'R2'], 12)])):
        e.load(first); q = shot()
        for k, n in seq:
            for _ in range(n): park(q, 0, -90); e.step(k); p16(0x060189A8, 700)
        if shot() != q: print(name, '弾が消えた'); continue
        base = e.save()
        box = a32(0x060189D8); print(name, '状態', e.peek8(0x06018976), '箱 %08X' % box, [W.s16(e.peek16(box + 2 * i)) / 16 for i in range(4)], '左向き' if e.peek8(P + 6) & 1 else '右向き', end=' ')
        def hit(dx, dy):
            e.load(base); park(q, dx, dy); mv = a32(q - 4)
            e.step(seq[-1][0]); return a32(q - 4) != mv   # 当たった弾は消える（ほかの弾の傷と混ざらない）
        if hit(0, -90): print('離しても消える'); continue
        print('横', span(lambda d: hit(d, -16), range(-14, 17)), '縦', span(lambda d: hit(2, d), range(-42, 6)), flush=True)
else:
    from emu import Emu
    e = Emu(g)
    def mem():
        if g == 'v': return e.ram()[0x7E0000]
        b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
    raw = open(os.path.join(S, 'st_after11b.bin' if g == 'v' else 'leynos/st_boot_22.bin'), 'rb').read()
    acts = {k: v for k, v in {'立つ': [], '歩く': ['RIGHT'], '下': ['DOWN'], '跳ぶ': ['B'], 'ダッシュ・撃つ': ['RIGHT', 'A'], '盾（ヴァルケン）': ['R'], '上': ['UP'], '左': ['LEFT']}.items() if g == 'v' or v != ['R']}
    for name, k in acts.items():
        e.load(raw); [e.step([]) for _ in range(20)]; seen = set()
        for i in range(40):
            e.step(k); m = mem(); seen.add(('処理 %04X' % struct.unpack_from('<H' if g == 'v' else '>H', m, 0x14CA if g == 'v' else 0xB030)[0], '箱 %04X' % struct.unpack_from('<H', m, 0x14D2)[0] if g == 'v' else '箱の番号 %d' % m[0xB040]))
        print(name, sorted(seen))
    if g == 'v' and len(sys.argv) > 2:
        e.load(open(os.path.join(S, sys.argv[2]), 'rb').read()); w = lambda m, a: struct.unpack_from('<h', m, a)[0]
        for f in range(900):
            e.step([]); m = mem(); q = [s for s in range(0x1286, 0x14CA, 0x3A) if w(m, s) and w(m, s + 2) & 0xFFFF in (0x8283, 0x8483, 0x82, 0x84)]
            if q: break
        print('弾の枠', [hex(s) for s in q], 'f', f, [hex(w(m, s) & 0xFFFF) for s in q]); q = q[0]; base = e.save()
        def hit(dx, dy):
            e.load(base); m = mem(); h = w(m, 0x14D4)
            for a, v in ((q + 0x22, w(m, 0x14EC) + dx), (q + 0x26, w(m, 0x14F0) + dy), (q + 0x18, 0), (q + 0x1A, 0), (q + 0x1C, 0), (q + 0x1E, 0)): e.data.memory.assign(0x7E0000 + a, '<i2', v)
            e.step([]); return w(mem(), 0x14D4) < h
        print('横', span(lambda d: hit(d, 0), range(-15, 16)), '縦', span(lambda d: hit(0, d), range(-26, 27)))
