"""レイノス2：弾の絵（敵の弾の記録 $060390EC の絵 15 種（味方が撃つと色がちがう物は own の付く名前）と、自機の武器の種類ごと）を、原作の「絵の台本」を動かして取り出す（試作 424）。
  python3 romtools/leynos2_shot_art.py [--packs]  -> assets/original/sprites/shots/l2*_rot.png（コマは絵の高さと同じ幅の四角。1 f に 1 コマ、弾が出てからの f で送る。右向き。描く側が進む向きへ回す）
プ：敵の弾の絵は、記録の 18 バイト目を番号にした表 $060354D4（$060352B8）。自機の弾（処理 $06021AF0）はどれも台本 $060238C2 で、武器の行の 1 バイト目（種類）で分かれる。
  台本の語：1C1E 色 5A1E ＝ 色の組、1003 FFkk 差 ＝ 種類が kk なら移る、0207 FFnn 差 ＝ 数えが nn より小さければ移る、1407 ＝ 大きければ移る（命令の表は $06003E90〜$06004040。試作 543 で読み直した。前は「等しくなければ」と読んでいた）、1807 n ＝ 数えを n に、1AFF ＝ 数えを 1 足す、
  1001 0101 差 ＝ 味方と自機の弾（物の ＋1 が 1）なら移る、0400 差・0A00 番地 ＝ 移る、0C00 差・0E00 番地 ＝ 呼ぶ（$060242A2 は向きと置き場。ここでは飛ばす）、
  5802・5E02・5C02 絵 大きさ 四すみ（1/16 px）＝ 絵を描く（絵の番地 ＝ 語 × 8）、5E04 ＝ 1 色の四角、5C02 差 0000 ＝ 次の f はそこから（3 コマの繰り返し）。差は、差の語の次から数える。
実：自機の武器の絵は、積んだ物だけが任務の始めに VDP1 へ読みこまれる。枠 n の絵は、台本の番地 ＋ $2000 × n（l2_m1_play の枠 0 の SG-V20 と枠 2 の MG-120 で、弾の位置にこの番地の絵を見た）。
  --packs：$0606EA4A の積む物を書きかえて任務 1 を始め、武器の絵が入った状態（l2_pack_a.st から）を SAVE に作る（leynos2_pack.py。1 つ 40 秒）。"""
import sys, os, struct; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import glob, gzip
from collections import defaultdict
import numpy as np
from PIL import Image
from saturn_emu import Sat
from leynos2_vdp1 import parse, tex, rgb
SAVE = '/home/claude/rom/saturn_save/'; OUT = os.path.join(HERE, '../assets/original/sprites/shots/')
from leynos2_pack import PACKS, begin
if '--packs' in sys.argv: [begin(n) for n in PACKS]
e = Sat(); e.run(2)
def read(st):   # 無ければリポジトリの状態（.st.gz）
    if os.path.exists(SAVE + st + '.st'): return open(SAVE + st + '.st', 'rb').read()
    return gzip.open(glob.glob(os.path.join(HERE, '../assets/original/romdata/states/leynos2/**/' + st + '.st.gz'), recursive=True)[0]).read()
def state(st): e.load(read(st)); e.run(1); v1, _, cr = parse(e.save()); return v1, cr
MAIN = state('l2_m1_play'); RAM = np.frombuffer(e.ram(), '<u2').astype('>u2').tobytes()[0x100000:]
u = lambda a: struct.unpack('>H', RAM[a - 0x06000000:a - 0x06000000 + 2])[0]; s = lambda v: v - 65536 if v & 32768 else v; u32 = lambda a: u(a) << 16 | u(a + 2)
def play(a, kind, st, own, mem=None):
    """台本 a を 1 f ぶん動かし、描く物の並び [(色, 絵の番地か None, 横, 縦, 四すみ px)] を返す。st：[数え, 色, 続きの番地]。"""
    out = []; ret = []; a = st[2] or a
    for _ in range(400):
        w = u(a); go = lambda c: a + 6 + (s(u(a + 4)) if c else 0); n = u(a + 2) & 255
        if w == 0:
            if not ret: break
            a = ret.pop()
        elif w == 0x0800:   # 呼んだ所へ戻る。呼んだ所が無ければ終わり
            if not ret: break
            a = ret.pop()
        elif w == 0x1C1E: st[1] = u(a + 2) if u(a + 4) == 0x5A1E else st[1]; a += 6
        elif w == 0x1003: a = go((kind & u(a + 2) >> 8) == n)
        elif w == 0x0203: a = go((kind & u(a + 2) >> 8) < n)
        elif mem is not None and w in (0x2200, 0x2A00): q = u(a + 6) & 255; v = mem[u32(a + 2)]; a = a + 10 + (s(u(a + 8)) if (v == q if w == 0x2200 else v < q) else 0)   # 番地の 1 バイトが nn と等しい（2A00：より小さい）なら移る
        elif mem is not None and w == 0x3601: mem[u32(a + 2)] += 1; a += 6
        elif mem is not None and w == 0x1E00: mem[u32(a + 2)] = u(a + 6) & 255; a += 8
        elif w == 0x6600: a += 4   # 音の頼み
        elif w == 0x1803: kind = kind & u(a + 2) >> 8 | u(a + 2) & 255; a += 4   # 種類（銃口の光では撃った印）を書きかえる
        elif w == 0x1800 and u(a + 2) & 0x80: st[2] = None; break   # この物は終わり
        elif w == 0x1007: a = go(st[0] == n)
        elif w == 0x0207: a = go(st[0] < n)
        elif w == 0x1407: a = go(st[0] > n)
        elif w == 0x1001: a = go(own)
        elif w == 0x1807: st[0] = u(a + 2); a += 4
        elif w == 0x1AFF: st[0] += 1; a += 2
        elif w == 0x0400: a += 4 + s(u(a + 2))
        elif w == 0x0C00: ret.append(a + 4); a += 4 + s(u(a + 2))
        elif w == 0x0A00: a = u32(a + 2)
        elif w == 0x0E00: a += 6
        elif w in (0x5802, 0x5E02, 0x5C02, 0x5E04) and u(a + 4) != 0x0E00 and (w == 0x5E04 or u(a + 4)):
            v = [s(u(a + 6 + 2 * k)) / 16 for k in range(8)]; out.append((st[1], None if w == 0x5E04 else u(a + 2) * 8, (u(a + 4) >> 8) * 8, u(a + 4) & 255, v)); a += 22
        elif w in (0x5C01, 0x5C02): st[2] = a + 4 + s(u(a + 2)); a += 4
        else: a += {0x1000: 6, 0x3C00: 6, 0x1006: 6, 0x3000: 4}.get(w, 2)
    return out
def muzzle(kind):
    """武器の種類 kind の銃口の光（試作 538）：1 発撃った f から、消えるまでの f ごとの描く物。台本 $060D1880 は、武器の種類 $060FB7C1 で分かれ、数え $060D0033 が 1 f に 1 進む。撃った印（物の ＋1 の 0x80）で数えが 1 に戻る。点は銃口。色の組は、先に動く手の銃の台本 $060D02B0（種類は $060FB7C5）が選んだ物のまま。"""
    mem = defaultdict(int, {0x060FB7C1: kind, 0x060FB7C5: kind}); st = [0, 0, 0]; F = []; play(0x060D02B0, 0, st, 0, mem)
    while not F or F[-1]: F.append(play(0x060D1880, 0 if F else 0x80, st, 0, mem))
    return F[:-1]
def spent(a, kind=0, own=0):
    """台本 a を、自分で終わる（1800 7F80）まで動かす。"""
    st = [0, 0, 0]; F = []
    while st[2] is not None: F.append(play(a, kind, st, own))
    return F[:-1]
def sheet(name, a, kind, n, vram, base=0, own=0, skip=0, way='_rot', F=None, turn=0, mem=None, pmod=0):
    """n f ぶんのコマを 1 枚に。base：枠の絵の置き場のずれ。skip：始めの飛ばす f（何も描かない 1 f 目の後、ずっと同じ絵の物）。turn：左へ 90° 回して置く。pmod：色の数え方（0 は 16 色、0x10 は 64 色）。"""
    v1, cr = vram; st = [0, 0, 0]; F = F or [play(a, kind, st, own, mem and defaultdict(int, mem)) for f in range(skip + n)][skip:]; n = len(F); R = 8
    P = lambda v: (int(np.floor(v[0] + 0.5)), int(np.floor(v[1] + 0.5)))   # 左上（弾の点の画素から）
    for q in F:
        for c, t, w, h, v in q: x, y = P(v); R = max(R, -x, x + (w or round(v[2] - v[0])), -y + 1, y + (h or round(v[5] - v[1])) + 1)
    R = -(-R // 4) * 4; im = Image.new('RGBA', (2 * R * n, 2 * R))
    for f, q in enumerate(F):
        for c, t, w, h, v in q:
            x, y = P(v)
            if t is None: g = Image.new('RGBA', (round(v[2] - v[0]), max(1, round(v[5] - v[1]))), (*rgb(int(cr[c & 0x7FF])), 255))
            else: g = Image.fromarray(tex(v1, cr, dict(src=t + (base if t < 0x10000 else 0), w=w, h=h, colr=c, pmod=pmod, flip=0)), 'RGBA')
            im.alpha_composite(g, (2 * R * f + R + x, R - 1 + y))
    if turn: src = im.copy(); [im.paste(src.crop((2 * R * f, 0, 2 * R * (f + 1), 2 * R)).rotate(90), (2 * R * f, 0)) for f in range(n)]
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
    sheet('l2tread', 0x06022BAA, 0, 20, MAIN, way='', mem={0x002FFC19: 1})   # 任務 1 の最後の敵の車輪の砂煙（試作 544。$06036880）。色は任務の番号 $002FFC19 で分かれ、この敵の出る任務 1 の色
    # かけら（試作 543。$06036E08・$06036E00、台本 $06024C88）：8 px の絵 4 種（種類は乱数）。60 f で終わる
    sheet('l2chunk', 0, 0, 0, MAIN, F=[play(0x06024C88, k, [0, 0, 0], 0) for k in range(4)])
    # 任務 2 の岩が割れた時のかけら（試作 552。$060A97C0、台本 $060A9AAA・$060A9AE2・$060A9B1A）：割れた岩の大きさで 3 組、1 組 4 枚を 29 f ずつ（描く側が送る）。色は岩と同じ
    RK = state('l2_run_m2_1500'); [sheet('l2rockchip%d' % k, 0, 0, 0, RK, pmod=0x10, F=[[(0x25C0, a * 8, w, h, [-w // 2, -h // 2, w // 2, -h // 2, w // 2, h // 2, -w // 2, h // 2])] for a in A]) for k, w, h, A in ((5, 8, 8, (0x7260, 0x7268, 0x7270, 0x7278)), (6, 16, 8, (0x7280, 0x7290, 0x72A0, 0x72B0)), (7, 16, 16, (0x72C0, 0x72E0, 0x7300, 0x7320)))]
    # 噴射の光（試作 541。プ：台本 $060227A0。体の姿の台本が、胴の点から後ろへずらして呼ぶ）：数え c は 1 f に 1 ずつ進み、奇数の f は描かない（ここでは前の f と同じ絵を置き、描く側が半分の濃さで描く）。
    #  小さい絵・中・大の台本 3 つを、c 0〜2 小・3〜5 中・6〜8 大・9〜10 中・11〜12 大・13〜15 中・16〜18 大・19〜21 中の順に使い、21 の次は 6 へ戻る。
    #  絵と色は、任務の番号 $002FFC19（0 から）が 4・5・6 の時に青い玉、ほかは黄色い火の玉（3 つの台本がそれぞれ見て分かれる）
    JET = [0x06022832, 0x06022880, 0x060228CE]; step = lambda c: 0 if c < 3 else 2 if c in (6, 7, 8, 11, 12, 16, 17, 18) else 1
    for name, st, no, col in (('l2jet', 'l2_m2_base', 0, 0x2120), ('l2jetb', 'l2_run_m5_3000', 4, 0x2110)):
        F = [play(JET[step(c & ~1)], 0, [0, col, 0], 0, defaultdict(int, {0x002FFC19: no})) for c in range(22)]; sheet(name, 0, 0, 0, state(st), F=F)
    # 自機が宇宙で背負う噴射器の炎（台本 $060D3914〜。数え $060D0032 が 1 から 16 まで回る。プ＋実）：5 f 短い絵、そのあと長い絵を 2 f 出して 2 f 消す。絵の左の端が噴射口
    SP = state('l2_run_m6_3000'); box = lambda w, h: [-1, -h // 2, w - 1, -h // 2, w - 1, h - h // 2, -1, h - h // 2]; S, B = [(0x2110, 0x71240, 8, 10, box(8, 10))], [(0x2110, 0x71280, 16, 8, box(16, 8))]
    sheet('l2jetp', 0, 0, 0, SP, F=[S] * 5 + [B, B, [], []] * 2 + [B, B, []])
    sheet('l2back', 0, 0, 0, SP, way='', F=[[(0x22E0, 0x71120, 24, 24, [-12, -12, 12, -12, 12, 12, -12, 12])]])   # 噴射器の絵（右向き）
    # 宇宙の任務（5〜7）の誘導弾の尾（台本 $06022A68 の分かれ。煙 l2smoke と同じ形で、7 枚を 2 f ずつ。プ＋実）：青い玉
    sheet('l2smokeb', 0x06022A68, 0, 14, SP, way='', mem={0x002FFC19: 4})
    if '--jet' in sys.argv: sys.exit()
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
    # 弾が当たった火花（試作 539。検証 222.2 の表。プ）：自機の弾は武器の種類ごとに 体 $06023426・地形 $060235F0、敵の弾は火花の番号ごとに 体 $060361D4・地形 $06036028。番号は弾を出す処理が決める（sim.js の L2WPN の fx、l2scene.js の L2SPK）
    #  体：s 小さい星、b 大きい星。地形：a・m・c 小さい順。z いなずま、r・f 輪（色違い）、q G-SONIC、k 近くの打撃。own の付く名前が自機と味方の色。どれも弾が右へ進む向き。地形の絵は床に当たった形（火の粉が上）なので、右の面に当たった形（火の粉が左）へ回して置く
    hit = lambda i, t: u32((0x060361D4, 0x06036028)[t] + 4 * i)
    for n, i, t in (('s', 0, 0), ('b', 3, 0), ('a', 0, 1), ('m', 2, 1), ('c', 3, 1), ('z', 1, 0), ('r', 5, 0)):
        for own in (0, 1): sheet('l2h' + n + ('own' if own else ''), 0, 0, 0, MAIN, F=spent(hit(i, t), own=own), turn=n in 'amc')
    sheet('l2hk', 0, 0, 0, MAIN, F=spent(hit(6, 0))); sheet('l2hf', 0, 0, 0, MAIN, F=spent(hit(7, 0))); sheet('l2hq', 0, 0, 0, MAIN, F=spent(0x06023426, 0x1F))
    # 敵の銃口の光（試作 540。実：romtools/leynos2_foe_light.py）：弾の出た f に 70EA0、次の f から 70F20。長さは銃ごとに 2 f か 3 f。own は味方、g は任務 7 の QZ の色、b は任務 5・6 の味方の艦の砲台（記録 32）の色
    for n in (2, 3):
        for k, c in (('', 0x2240), ('own', 0x2120), ('g', 0x21A0), ('b', 0x0110)):
            if n == 3 or k in ('', 'own'): sheet('l2f%d%s' % (n, k), 0, 0, 0, MAIN, F=[[(c, 0x70EA0 if f == 0 else 0x70F20, 16, 16, [-8, -8, 7.5, -8, 7.5, 7.5, -8, 7.5])] for f in range(n)])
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
    # 自機の武器（--muz：銃口の光だけ）
    W = 0x060238C2 + 8   # 頭の 2 つの呼び出し（向きと置き場）は飛ばす
    for st, sl in [('l2_m1_play', {0: (0x06, 1), 1: (0x18, 7), 2: (0x02, 1), 5: (0x09, 1)}), ('l2_pack_a', {0: (0x07, 1), 1: (0x08, 1), 2: (0x20, 1), 3: (0x10, 1), 5: (0x11, 1)}), ('l2_pack_b', {0: (0x0D, 1), 1: (0x0E, 1), 2: (0x0F, 1), 3: (0x21, 1), 5: (0x12, 1)}),
                   ('l2_pack_c', {0: (0x13, 1), 1: (0x14, 1), 2: (0x15, 12), 3: (0x22, 18), 5: (0x1F, 12)}), ('l2_pack_d', {0: (0x03, 12)})]:
        vram = state(st)
        for k, (kind, n) in sl.items():
            if '--muz' not in sys.argv and kind != 0x18: sheet('l2w%02X' % kind, W, kind, n, vram, 0x2000 * k, skip=int(kind in (0x12, 0x13, 0x14)))
            if F := muzzle(kind): sheet('l2m%02X' % kind, 0, kind, 0, vram, 0x2000 * k, F=F)
    if '--muz' in sys.argv: sys.exit()
    # 誘導弾は、弾の体と、後ろに付く噴射の光に分ける（試作 545。検証 502.2）。光は敵の弾と同じ 5 枚で、5 f 出て 2 f 休む。色は宇宙の任務（番号 4〜6）だけ青（台本 $06022998。プ）。光の絵は 180° 返して使う（3000 FFC0。プ＋実）
    for kind in (0x18, 0x19, 0x1A): sheet('l2w%02X' % kind, 0, 0, 0, MAIN, F=[[q for q in play(W, kind, [0, 0, 0], 0) if not 0x73480 <= q[1] < 0x73700]])
    for name, st, col in (('l2mjet', 'l2_m1_play', 0x2120), ('l2mjetb', 'l2_run_m5_3000', 0x2110)):
        v, c = state(st); im = Image.new('RGBA', (16 * 7, 16)); [im.paste(Image.fromarray(tex(v, c, dict(src=0x73480 + 0x80 * i, w=16, h=16, colr=col, pmod=0, flip=0)), 'RGBA').rotate(180), (16 * i, 0)) for i in range(5)]; im.save(OUT + name + '_rot.png')
