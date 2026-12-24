# 3 作品の自機：無重力での操作の組み合わせ（検証 623 章）。使い方：python3 romtools/scratch/verify/zgcombo.py v|l|l2 状態
# 組ごとに、画面の速さを毎 f 足した動いた量（px）と、終わりの速さ（px/f）、向きの替わりを出す。
import os, struct, sys
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(D, '..', '..', '..')
sys.path[:0] = [D, os.path.join(ROOT, 'romtools')]
g, st = sys.argv[1:3]
if g == 'l2':
    import leynos2_weapon_fire as W
    e = W.e
    def load(): W.load(st); e.run(2)
    def v(): return W.s16(e.peek16(0x0601899C)) / 256, W.s16(e.peek16(0x0601899E)) / 256
    def guard(): e.poke16(0x060189A8, 0xBC) if hasattr(e, 'poke16') else None
    FIRE, JUMP, DASH = 'B', 'A', 'R2'
else:
    from emu import Emu
    e = Emu(g); raw = open(os.path.join(ROOT, 'assets/original/romdata/states', *(['leynos'] if g == 'l' else []), st), 'rb').read()
    def load(): e.load(raw); e.run(20)
    def mem():
        if g == 'v': return e.ram()[0x7E0000]
        b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
    F, o = ('<i', 0x14CA + 0x18) if g == 'v' else ('>i', 0xB030 + 0x1E)
    def v(): m = mem(); return struct.unpack_from(F, m, o)[0] / 65536, struct.unpack_from(F, m, o + 4)[0] / 65536
    def guard():
        if g == 'v':
            for a in (0x14D4, 0x14FE): e.data.memory.assign(0x7E0000 + a, '<u2', 100)
        else: e.data.memory.assign(0xFFB044, '>u2', 0xF00)
    FIRE, JUMP, DASH = ('Y', 'B', 'A') if g == 'v' else ('A', 'B', 'C')
R, L, U, Dn = 'RIGHT', 'LEFT', 'UP', 'DOWN'
SETS = [('何も押さない 120', [([], 120)]), ('右 60・離す 120', [([R], 60), ([], 120)]),
  ('撃つだけ 120', [([FIRE], 120)]), ('撃つ＋右 60・撃つだけ 60', [([FIRE, R], 60), ([FIRE], 60)]),
  ('右 60・左＋撃つ 60・撃つだけ 60', [([R], 60), ([L, FIRE], 60), ([FIRE], 60)]),
  ('右上 60・右だけ 60', [([R, U], 60), ([R], 60)]), ('右 60・上だけ 60', [([R], 60), ([U], 60)]),
  ('跳ぶだけ 120', [([JUMP], 120)]), ('跳ぶ＋右 60・跳ぶだけ 60', [([JUMP, R], 60), ([JUMP], 60)]),
  ('ダッシュ＋右 60・ダッシュだけ 60', [([DASH, R], 60), ([DASH], 60)])]
load(); print(g, st, '始めの速さ', [round(q, 3) for q in v()])
for name, parts in SETS:
    load(); x = y = 0; out = []
    for k, n in parts:
        x0, y0 = x, y
        for _ in range(n): guard(); e.step(k); a, b = v(); x += a; y += b
        out.append('%+.0f,%+.0f（終わり %+.2f,%+.2f）' % (x - x0, y - y0, a, b))
    print(name, ' → '.join(out), flush=True)
