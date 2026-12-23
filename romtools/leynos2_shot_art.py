"""レイノス2：弾の絵（敵の弾の記録 $060390EC の絵 15 種（味方が撃つと色がちがう物は own の付く名前）と、自機の武器の種類ごと）を、原作の「絵の台本」を動かして取り出す（試作 424）。
  python3 romtools/leynos2_shot_art.py [--packs]  -> assets/original/sprites/shots/l2*_rot.png（コマは絵の高さと同じ幅の四角。1 f に 1 コマ、弾が出てからの f で送る。右向き。描く側が進む向きへ回す）
プ：敵の弾の絵は、記録の 18 バイト目を番号にした表 $060354D4（$060352B8）。自機の弾（処理 $06021AF0）はどれも台本 $060238C2 で、武器の行の 1 バイト目（種類）で分かれる。
  台本の語：1C1E 色 5A1E ＝ 色の組、1003 FFkk 差 ＝ 種類が kk なら移る、0207 FFnn 差 ＝ 数えが nn より小さければ移る、1407 ＝ 等しくなければ移る、1807 n ＝ 数えを n に、1AFF ＝ 数えを 1 足す、
  1001 0101 差 ＝ 味方と自機の弾（物の ＋1 が 1）なら移る、0400 差・0A00 番地 ＝ 移る、0C00 差・0E00 番地 ＝ 呼ぶ（$060242A2 は向きと置き場。ここでは飛ばす）、
  5802・5E02・5C02 絵 大きさ 四すみ（1/16 px）＝ 絵を描く（絵の番地 ＝ 語 × 8）、5E04 ＝ 1 色の四角、5C02 差 0000 ＝ 次の f はそこから（3 コマの繰り返し）。差は、差の語の次から数える。
実：自機の武器の絵は、積んだ物だけが任務の始めに VDP1 へ読みこまれる。枠 n の絵は、台本の番地 ＋ $2000 × n（l2_m1_play の枠 0 の SG-V20 と枠 2 の MG-120 で、弾の位置にこの番地の絵を見た）。
  --packs：$0606EA4A の積む物を書きかえて任務 1 を始め、武器 20 種の絵が入った状態 4 つ（l2_pack_a〜d.st）を SAVE に作る（1 つ 40 秒）。"""
import sys, os, struct; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
from PIL import Image
from saturn_emu import Sat
from leynos2_vdp1 import parse, tex, rgb
SAVE = '/home/claude/rom/saturn_save/'; OUT = os.path.join(HERE, '../assets/original/sprites/shots/')
PACKS = {'a': [14, 20, 9, 38, 40], 'b': [47, 49, 50, 10, 21], 'c': [25, 27, 55, 64, 8], 'd': [61, 65, 69, 3, 35]}; SLOTS = [0, 1, 2, 3, 5]
def begin(name):
    """任務 1 を、武器 PACKS[name] を積んで始める（送り方は leynos2_begin.py と同じ）。"""
    e = Sat(); e.run(2); e.load(open(SAVE + 'l2_main_loaded.st', 'rb').read()); e.run(1); A = 0x0606EA4A; got = [0]
    def run(n, keys=()):
        for _ in range(n):
            if not got[0]:
                e.poke8(0x0605DE10, 0); e.poke8(0x0605DB5D, 1)
                if (e.peek8(A + 6), e.peek8(A + 8), e.peek8(A + 9)) == (0, 1, 9): [e.poke8(A + s, k) for s, k in zip(SLOTS, PACKS[name])]
            e.step(keys)
            if 0x00200000 <= (e.peek16(0x0602F95C) << 16 | e.peek16(0x0602F95E)) < 0x00300000: got[0] = 1
    run(300)
    for _ in range(13): run(6, ['B']); run(110)
    for _ in range(4): run(6, ['B']); run(150)
    for _ in range(5): run(4, ['DOWN']); run(14)
    run(6, ['B']); run(300)
    for _ in range(10):
        if got[0]: break
        run(6, ['B']); run(100)
    run(400); assert all(e.peek8(0x060FB600 + 64 * s) == k for s, k in zip(SLOTS, PACKS[name])); open(SAVE + 'l2_pack_%s.st' % name, 'wb').write(e.save())
if '--packs' in sys.argv: [begin(n) for n in PACKS]
e = Sat(); e.run(2)
def state(st): e.load(open(SAVE + st + '.st', 'rb').read()); e.run(1); v1, _, cr = parse(e.save()); return v1, cr
MAIN = state('l2_m1_play'); RAM = np.frombuffer(e.ram(), '<u2').astype('>u2').tobytes()[0x100000:]
u = lambda a: struct.unpack('>H', RAM[a - 0x06000000:a - 0x06000000 + 2])[0]; s = lambda v: v - 65536 if v & 32768 else v; u32 = lambda a: u(a) << 16 | u(a + 2)
def play(a, kind, st, own):
    """台本 a を 1 f ぶん動かし、描く物の並び [(色, 絵の番地か None, 横, 縦, 四すみ px)] を返す。st：[数え, 色, 続きの番地]。"""
    out = []; ret = []; a = st[2] or a
    for _ in range(400):
        w = u(a); go = lambda c: a + 6 + (s(u(a + 4)) if c else 0); n = u(a + 2) & 255
        if w == 0:
            if not ret: break
            a = ret.pop()
        elif w == 0x0800 and ret: a = ret.pop()   # 呼んだ所へ戻る
        elif w == 0x1C1E: st[1] = u(a + 2) if u(a + 4) == 0x5A1E else st[1]; a += 6
        elif w == 0x1003: a = go(kind == n)
        elif w == 0x1007: a = go(st[0] == n)
        elif w == 0x0207: a = go(st[0] < n)
        elif w == 0x1407: a = go(st[0] != n)
        elif w == 0x1001: a = go(own)
        elif w == 0x1807: st[0] = u(a + 2); a += 4
        elif w == 0x1AFF: st[0] += 1; a += 2
        elif w == 0x0400: a += 4 + s(u(a + 2))
        elif w == 0x0C00: ret.append(a + 4); a += 4 + s(u(a + 2))
        elif w == 0x0A00: a = u32(a + 2)
        elif w == 0x0E00: a += 6
        elif w in (0x5802, 0x5E02, 0x5C02, 0x5E04) and u(a + 4) != 0x0E00 and (w == 0x5E04 or u(a + 4)):
            v = [s(u(a + 6 + 2 * k)) / 16 for k in range(8)]; out.append((st[1], None if w == 0x5E04 else u(a + 2) * 8, (u(a + 4) >> 8) * 8, u(a + 4) & 255, v)); a += 22
        elif w == 0x5C02: st[2] = a + 4 + s(u(a + 2)); a += 4
        else: a += {0x1000: 6, 0x3C00: 6, 0x1006: 6, 0x3000: 4}.get(w, 2)
    return out
def sheet(name, a, kind, n, vram, base=0, own=0, skip=0, way='_rot'):
    """n f ぶんのコマを 1 枚に。base：枠の絵の置き場のずれ。skip：始めの飛ばす f（何も描かない 1 f 目の後、ずっと同じ絵の物）。"""
    v1, cr = vram; st = [0, 0, 0]; F = [play(a, kind, st, own) for f in range(skip + n)][skip:]; R = 8
    P = lambda v: (int(np.floor(v[0] + 0.5)), int(np.floor(v[1] + 0.5)))   # 左上（弾の点の画素から）
    for q in F:
        for c, t, w, h, v in q: x, y = P(v); R = max(R, -x, x + (w or round(v[2] - v[0])), -y + 1, y + (h or round(v[5] - v[1])) + 1)
    R = -(-R // 4) * 4; im = Image.new('RGBA', (2 * R * n, 2 * R))
    for f, q in enumerate(F):
        for c, t, w, h, v in q:
            x, y = P(v)
            if t is None: g = Image.new('RGBA', (round(v[2] - v[0]), max(1, round(v[5] - v[1]))), (*rgb(int(cr[c & 0x7FF])), 255))
            else: g = Image.fromarray(tex(v1, cr, dict(src=t + (base if t < 0x10000 else 0), w=w, h=h, colr=c, pmod=0, flip=0)), 'RGBA')
            im.alpha_composite(g, (2 * R * f + R + x, R - 1 + y))
    im.save(OUT + name + way + '.png'); print(name, im.size, 'コマ', n, '描く物', sum(map(len, F)))
if __name__ == '__main__':
    # 敵の弾：番号 → コマの数（繰り返しの長さか、弾の命）
    for i, n in {1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 86, 8: 32, 9: 32, 10: 57, 11: 1, 12: 1, 13: 1, 14: 3, 15: 3}.items():
        for own in (0, 1):
            if own and i in (3, 7, 14, 15): continue   # 味方の弾も同じ絵
            sheet('l2e%d%s' % (i, 'own' if own else ''), u32(0x060354D4 + 4 * i), 2, n, MAIN, own=own)
    # 誘導弾の煙（試作 426。実：l2_m1_play で MSL.45-A〜89-C2 を撃って VDP1 の並びを見た）：弾の点の所に 1 f ごとに 1 つ残り、16×16 px の絵 7 枚を 2 f ずつ
    v1, cr = MAIN; im = Image.new('RGBA', (16 * 14, 16)); [im.paste(Image.fromarray(tex(v1, cr, dict(src=0x73700 + 128 * (i // 2), w=16, h=16, colr=0x2190, pmod=0, flip=0)), 'RGBA'), (16 * i, 0)) for i in range(14)]; im.save(OUT + 'l2smoke.png')
    # 足もとの砂ぼこり $0602107C（試作 516。プ：台本 $06023058 は強い着地、$060230FE は速く動く間）
    sheet('l2dust', 0x06023058, 0, 18, MAIN, way=''); sheet('l2dustgo', 0x060230FE, 0, 8, MAIN, way=''); sheet('l2rollfire', 0x06023384, 0, 5, MAIN, way='')   # l2rollfire：車輪で立ったまま遅い間の火花（試作 519。実：l2spark.py）
    if '--dust' in sys.argv: sys.exit()
    # 爆発（試作 455。プ：台本 $06024462・$06024690、実：romtools/scratch/verify/l2boomspr.py・l2blastspr.py）。どれも、置き場は 3 通りから乱数（2 ビットが 0 → C、1 → B、2・3 → A。描く側が引く）
    #  雲 1 つ＝絵 71A40 を 20・30・40 px で 2 f ずつ、71D60 を 40 px、72080〜72E00 を 48 px で 2 f ずつ。輪 1 つ＝上半分の絵 71360 を 16・24・32 px で 3 f ずつ、71460・71600・717A0 を 40 px、71940 を 32 px で 3 f ずつ。下半分は 180° 回す
    #  l2boom：敵が倒れた時（$06036938）、雲 3 つを 4 f おき。l2ring：誘導弾の小さい爆発、輪 1 つ。l2ring3：大きい爆発、輪 3 つを 6 f おき
    CL = [(0x71A40, 40, q) for q in (20, 30, 40)] + [(0x71D60, 40, 40)] + [(a, 48, 48) for a in (0x72080, 0x72500, 0x72980, 0x72E00)]
    RG = [(0x71360, 32, q) for q in (16, 24, 32)] + [(a, 40, 40) for a in (0x71460, 0x71600, 0x717A0)] + [(0x71940, 32, 32)]
    def cloud(a, w, q): return Image.fromarray(tex(v1, cr, dict(src=a, w=w, h=w, colr=0x2120, pmod=0, flip=0)), 'RGBA').resize((q, q), Image.NEAREST)
    def ring(a, w, q): h = Image.fromarray(tex(v1, cr, dict(src=a, w=w, h=w // 2, colr=0x2120, pmod=0, flip=0)), 'RGBA'); g = Image.new('RGBA', (w, w)); g.paste(h, (0, 0)); g.paste(h.transpose(Image.ROTATE_180), (0, w // 2)); return g.resize((q, q), Image.NEAREST)
    def boom(name, pic, T, hold, gap, at):
        n = hold * len(T) + gap * (len(at) - 1); H = -(-max(max(abs(x), abs(y)) + max(q for _, _, q in T) // 2 + 1 for x, y in at) // 4) * 8; im = Image.new('RGBA', (H * n, H)); P = [pic(*q) for q in T]
        for f in range(n):
            for k, (x, y) in enumerate(at):
                i = (f - gap * k) // hold
                if 0 <= i < len(P): im.alpha_composite(P[i], (H * f + H // 2 + x - P[i].width // 2, H // 2 - 1 + y - P[i].height // 2))
        im.save(OUT + name + '.png'); print(name, im.size, 'コマ', n)
    for k, at in {'A': [(4, 8), (8, -12), (-8, -4)], 'B': [(-16, 0), (0, -12), (4, 4)], 'C': [(12, -4), (0, 4), (-8, -8)]}.items(): boom('l2boom' + k, cloud, CL, 2, 4, at)
    for k, at in {'A': [(6, 6), (4, -8), (-6, 0)], 'B': [(2, 8), (8, -4), (-6, -6)], 'C': [(8, 0), (-4, -8), (-4, 4)]}.items(): boom('l2ring3' + k, ring, RG, 3, 6, at)
    boom('l2ring', ring, RG, 3, 0, [(0, 0)])
    # 地面を走る火 $06036A84（台本 $06036AE4）：7 枚を 2 f ずつ。弾の点は火の根もと
    F = [play(0x06036AE4 + 14 * i, 0, [0, 0, 0], 0) for i in range(7)]; H = 2 * -(-max(max(abs(q) for q in v) for f in F for *_, v in f) // 4) * 4; H = int(H); im = Image.new('RGBA', (H * 14, H))
    for i, f in enumerate(F):
        for c, t, w, h, v in f:
            for j in (0, 1): im.alpha_composite(Image.fromarray(tex(v1, cr, dict(src=t, w=w, h=h, colr=c, pmod=0, flip=0)), 'RGBA'), (H * (2 * i + j) + H // 2 + int(np.floor(v[0] + .5)), H // 2 - 1 + int(np.floor(v[1] + .5))))
    im.save(OUT + 'l2fire.png'); print('l2fire', im.size, [len(f) for f in F])
    # 試合 5 人目の膜 $06034CE0（台本 $06034D30。検証 450.3）：1 f に 1 枚、7 枚。絵は試合の状態にだけ読みこまれている。物の位置（足もと）が絵のまん中
    v5, c5 = state('l2_duel_m3_r5'); im = Image.new('RGBA', (96 * 7, 96))
    for i in range(7):
        a = 0x06034D30 + 36 * i; sz = u(a + 12); im.alpha_composite(Image.fromarray(tex(v5, c5, dict(src=u(a + 10) * 8, w=(sz >> 8) * 8, h=sz & 255, colr=0x2570, pmod=0, flip=0)), 'RGBA'), (96 * i + 48 + s(u(a + 14)) // 16, 48 + s(u(a + 16)) // 16))
    im.save(OUT + 'l2film.png'); print('l2film', im.size)
    # 薬莢と見る小さい物 $060214CE（台本 $060243C8。銃の角で 3 通り）と、任務 7 の火花 $060350B0（台本 $06035128。絵は任務 7 の状態にだけある。5 枚を 1 f ずつ）
    im = Image.new('RGBA', (8 * 3, 8))
    for i, k in enumerate((0, 1, 3)):
        for c, t, w, h, v in play(0x060243C8, k, [0, 0, 0], 0): im.alpha_composite(Image.fromarray(tex(v1, cr, dict(src=t, w=w, h=h, colr=c, pmod=0, flip=0)), 'RGBA'), (8 * i + 4 + int(v[0]), 4 + int(v[1])))
    im.save(OUT + 'l2case.png'); v7, c7 = state('l2_begin_m7'); im = Image.new('RGBA', (16 * 5, 16))
    for i in range(5): im.paste(Image.fromarray(tex(v7, c7, dict(src=(0x48CC + 16 * i) * 8, w=16, h=16, colr=0x2120, pmod=0, flip=0)), 'RGBA'), (16 * i, 0))
    im.save(OUT + 'l2spark.png')
    if '--boom' in sys.argv: sys.exit()
    W = 0x060238C2 + 8   # 頭の 2 つの呼び出し（向きと置き場）は飛ばす
    for st, sl in [('l2_m1_play', {0: (0x06, 1), 1: (0x18, 7), 2: (0x02, 1), 5: (0x09, 1)}), ('l2_pack_a', {0: (0x07, 1), 1: (0x08, 1), 2: (0x20, 1), 3: (0x10, 1), 5: (0x11, 1)}), ('l2_pack_b', {0: (0x0D, 1), 1: (0x0E, 1), 2: (0x0F, 1), 3: (0x21, 1), 5: (0x12, 1)}),
                   ('l2_pack_c', {0: (0x13, 1), 1: (0x14, 1), 2: (0x15, 12), 3: (0x22, 18), 5: (0x1F, 12)}), ('l2_pack_d', {0: (0x03, 12)})]:
        vram = state(st)
        for k, (kind, n) in sl.items(): sheet('l2w%02X' % kind, W, kind, n, vram, 0x2000 * k, skip=int(kind in (0x12, 0x13, 0x14)))
    for kind in (0x19, 0x1A): sheet('l2w%02X' % kind, W, kind, 7, MAIN)
