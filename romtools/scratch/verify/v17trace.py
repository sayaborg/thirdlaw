# ヴァルケン場面 17：最後の敵の部品の動き・弾・傷・倒したあとを実機で並べる（検証 460 章）。使い方：python3 v17trace.py parts|gun|core|end
#  parts：自機を (100,100) に留め、部品の位置（根もとから）・状態・腕の段の長さを見る  gun：弾の出る所・速さ・間
#  core：砲と胸を壊して口と光線を見る  end：さらに芯を倒し、移るまでの出来事を見る
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
k = sys.argv[1]; e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc17_fight.bin', 'rb').read()); ram = lambda: bytes(e.ram()[0x7E0000])
W = lambda m, a: struct.unpack_from('<h', m, a)[0]; U = lambda m, a: struct.unpack_from('<H', m, a)[0]; wr = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
E = range(0x1578, 0x17F6, 0x3A); B = range(0x1286, 0x14CA, 0x3A); old = {}; bul = {}; tk = None; dead = {}; n0 = None; g = 0; L = None
N = {'parts': 3000, 'gun': 1500, 'core': 2500, 'end': 3500}[k]; px, py = (100, 100)
for f in range(N):
    m = ram(); wr(0x14D4, 400)
    if k != 'end' or n0 is None: wr(0x14EC, px); wr(0x14F0, py)
    e.step((['A'] if f % 16 < 3 else []) if W(m, 0x1B7A) else []); m = ram(); g = f; cx, cy = W(m, 0x19CC), W(m, 0x19CE); hp = W(m, 0x14D4)
    if hp < 400: print('f', g, '自機の傷', 400 - hp)
    t = '%04X' % U(m, 0x6E8) if W(m, 0x1B7A) else None
    if (t is None) != (tk is None): print('f', g, '会話', t); tk = t
    root = next(((W(m, s + 0x22) + cx, W(m, s + 0x26) + cy) for s in range(0x88E, 0x17F6, 0x3A) if U(m, s) in (0xDCCC, 0xDCCF)), (64, 32))
    for s in E:
        h = U(m, s); c = h in (0xDDC9, 0xDE16); st = (h, W(m, s + (0x2E if c else 0x2C)))
        if old.get(s) != st and (h or s in old):
            print('f', g, '枠 %04X' % s, '処理 %04X' % h, '状態', st[1], '数え', W(m, s + (0x34 if c else 0x2E)), '根もとから', W(m, s + 0x22) + cx - root[0], W(m, s + 0x26) + cy - root[1], '耐久', W(m, s + 0xA), '$84', W(m, 0x84)); old[s] = st
    for s in B:
        h = U(m, s)
        if h and s not in bul and k != 'parts': bul[s] = g; print('f', g, '弾 %04X' % h, '根もとから', W(m, s + 0x22) + cx - root[0], W(m, s + 0x26) + cy - root[1], '速さ %.2f %.2f' % (W(m, s + 0x1A) + U(m, s + 0x18) / 65536, W(m, s + 0x1E) + U(m, s + 0x1C) / 65536), '力', W(m, s + 0xA))
        elif not h: bul.pop(s, None)
    if k in ('core', 'end'):
        for s in E:
            h = U(m, s)
            if h == 0xDE21 and g >= 700 and W(m, s + 0xA) > 0 and s not in dead: dead[s] = 1; wr(s + 0xA, -1); print('f', g, '砲を壊す')
            if h == 0xDED7 and W(m, 0x84) >= 1 and s not in dead: dead[s] = 1; wr(s + 0xA, -1); print('f', g, '胸を壊す')
            if k == 'end' and h == 0xDDC9 and W(m, s + 0x2E) == 3 and s not in dead: dead[s] = 1; wr(s + 0xA, -1); n0 = g; print('f', g, '芯を倒す')
    q = (W(m, 0x1FE) > 0, W(m, 0x19D0), W(m, 0x0202) > 0, W(m, 0x84))
    if q != L: print('f', g, '移る数え', W(m, 0x1FE), '場面', W(m, 0x19D0), '失敗', W(m, 0x202), '$84', W(m, 0x84), '自機', W(m, 0x14EC), W(m, 0x14F0)); L = q
