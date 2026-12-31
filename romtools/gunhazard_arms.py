#!/usr/bin/env python3
"""ガンハザードの敵の、体と腕の絵。物の絵（枠の ＋8。バンクは枠の ＋5）は、部品の並びで、体の並びの中の命令 08 が「ここへ腕を重ねる」印になっている（$C1:0FC3・12C0・1703）。
胴も、その印で重ねる物の 1 つで、中に腕の印を持つ（over）。腕の絵は、武器の記録の ＋2 の語が指すバンク C4 の表に、撃てる角度の順で並ぶ（$C1:D4F4。角度は gunhazard_brain.aims）。
使い方: python3 romtools/gunhazard_arms.py [絵の名前…] → aim_<名前>.png。後で tools/add_gunhazard_art.py
"""
import os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gunhazard_brain import ROM, aims, at
from snesgfx import parse2, rgb555, tile4

LONG = {0x02: 3, 0x04: 3, 0x06: 8, 0x08: 7, 0x0A: 10, 0x0E: 6, 0x10: 8, 0x12: 6, 0x14: 8, 0x16: 8, 0x18: 10, 0x1A: 6, 0x1C: 6, 0x1E: 8, 0x24: 7}   # 命令の長さ
s8 = lambda v: (v ^ 0x80) - 0x80
s16 = lambda v: (v ^ 0x8000) - 0x8000


def parts(a, bank=0xE8):
    """絵 a の並び：('絵', 横, 縦, 一辺, 札) と ('腕', 横, 縦, 係) と ('重', 横, 縦, 絵の番地) と ('転送', 命令, バイト列)。前にある物ほど手前に出る"""
    a += (bank & 0x3F) << 16; out = []
    while True:
        c = ROM[a] & 0x7E
        if c == 0x0C: return out
        if c == 0: out.append(('絵', s8(ROM[a + 1]), s8(ROM[a + 2]), 32 if ROM[a] & 1 else 16, at(a + 3)))
        elif c == 8: out.append(('腕', s16(at(a + 1)), s16(at(a + 3)), at(a + 5)))
        elif c == 0x24: out.append(('重', s16(at(a + 1)), s16(at(a + 3)), at(a + 5)))
        elif c not in LONG: out.append(('不明', c)); return out
        else: out.append(('転送', c, bytes(ROM[a + 1:a + LONG[c]])))
        a = a + (5 if c == 0 else LONG[c]) if not (c == 0 and ROM[a] & 0x80) else a + 5


def arms(d):
    """定義 d の、角度ごとの腕の絵の番地"""
    n = len(aims(d)) - 2; t = 0x40000 + at(0x70000 + at(0x20000 + d + 0x38) + 2); return [at(t + 2 * i) for i in range(n)]


def over(k):
    """係 k（C1 の番地 −1）が重ねる物：('固', 絵の番地) か ('角',)＝砲の角の番号の腕、('字', 札)＝16 px の絵 1 つ（槍の先の鎚）、の並び。噴射の炎など、ほかの物は入れない。
    形は 3 つ：LDX #表／JMP D433（表の ＋2 が描く係。D4AE は角の腕、D525・D537・D53A・D55C は A の絵）、LDA #絵／JSR か JMP 7ECE・7ED5、LDA #絵／STA $08／JMP 0F97。札は ADC #札／STA $0A／JMP 0B52"""
    a, pic, tab, tag, out = 0x10000 + ((k + 1) & 0xFFFF), None, None, None, []
    for _ in range(12):
        c = ROM[a]
        if c == 0xA9: pic = at(a + 1); a += 3
        elif c == 0xAF: pic = at((ROM[a + 3] & 0x3F) << 16 | at(a + 1)); a += 4
        elif c == 0xA2: tab = at(a + 1); a += 3
        elif c in (0x18, 0x48, 0x5A, 0x68, 0x7A, 0xAA): a += 1
        elif c == 0x69: tag = at(a + 1); a += 3
        elif c in (0xBD, 0x89): a += 3
        elif c == 0xF0: a += 2   # LDA 定義・BIT・BEQ：弾の種類で武器の表を替えるだけ
        elif c == 0xC0: a += 5   # CPY・BMI：枠の番号で武器の表を替えるだけ
        elif c == 0xAE: a += 5   # LDX・BNE：別の物（回る翼）が付いているか。無い時の道を読む
        elif c == 0x20 and at(a + 1) in (0xE074, 0x7E14): a += 3   # 枠の写し・鎚の当たり
        elif c == 0x85: a += 2
        elif c == 0x22: a += 4   # JSL：噴射の音
        elif c == 0x80: a += 2 + s8(ROM[a + 1])
        elif c == 0xB9: a += 3
        elif c == 0x20 and at(a + 1) in (0x7ECE, 0x0F97): out.append(('固', pic)); a += 3
        elif c == 0x4C:
            j = at(a + 1); draw = at(0x70000 + tab + 2) if j == 0xD433 else 0
            if draw == 0xD4AE: out.append(('角',))
            elif j == 0x0B52: out.append(('字', tag))
            elif pic and draw in (0xD525, 0xD537, 0xD53A, 0xD55C) or j in (0x7ECE, 0x7ED5, 0x0F97): out.append(('固', pic))
            return out
        else: return out
    return out


def flat(a, bank, arm, x=0, y=0, deep=0):
    """絵 a に、重ねる物と腕の絵 arm を入れて、部品 [横, 縦, 一辺, 札] と転送（'転送' で始まる）だけの並び（手前から）にほどく"""
    out = []
    for p in parts(a, bank):
        if p[0] == '絵': out.append((x + p[1], y + p[2], p[3], p[4]))
        elif p[0] == '転送': out.append(p)
        elif p[0] == '重': out += flat(p[3], bank, arm, x + p[1], y + p[2], deep + 1)
        elif p[0] == '腕' and deep < 3:
            out += [(x + p[1] - 8, y + p[2] - 8, 16, q[1]) for q in over(p[3]) if q[0] == '字']
            for q in (q for q in over(p[3]) if q[0] == '固' or q[0] == '角' and arm): out += flat(arm if q[0] == '角' else q[1], bank, arm, x + p[1], y + p[2], deep + 1)
    return out


def seat(a, bank, deep=0):
    """絵 a の中で、砲の角で替わる腕が付く所 [前, 上] px（体の中心から）。その腕の無い絵は None"""
    for p in parts(a, bank):
        under = [p[3]] if p[0] == '重' else [q[1] for q in over(p[3]) if q[0] == '固'] if p[0] == '腕' and ('角',) not in over(p[3]) else []
        at_ = [0, 0] if p[0] == '腕' and ('角',) in over(p[3]) else next(filter(None, (seat(k, bank, deep + 1) for k in under if k and deep < 3)), None)
        if at_: return [p[1] + at_[0], at_[1] - p[2]]


def seats():
    """敵の絵の名前 → コマごとの、腕の付け根（seat）。絵のバンクは定義の ＋3"""
    rows = {}
    for name, (d, _, pics, kin) in FOES.items():
        if not aims(d): continue
        row = [k and seat(k, ROM[0x20000 + d + 3]) for k in [*pics, *GAIT.get(name, [])]]
        if any(row): rows.update({n: row for n in (name, *kin)})
    return rows


def moved(P, base, group):
    """転送の命令を済ませた VRAM。命令は [行き先の語, 元のバンク, 元の番地 (, 1 行のバイト)] で、元は主記憶に広げてある絵か ROM の絵：0E は 4×4 字、12 は 2×2 字、16 は 2 行、18 は 2 行（元の行の間が別にある）、06 は 1 行"""
    v = bytearray(P['vram'])
    for _, c, b in (q for q in group if q[0] == '転送' and q[1] in (0x06, 0x0E, 0x12, 0x16, 0x18)):
        to, at_, src = ((b[0] | b[1] << 8) + (base & 0x1FF) * 16 & 0x7FFF) * 2, (b[2] & (1 if b[2] < 0x80 else 0x3F)) << 16 | b[3] | b[4] << 8, P['ram'] if b[2] < 0x80 else ROM
        wide, rows = {0x0E: (128, 4), 0x12: (64, 2)}.get(c) or (b[5] | b[6] << 8, 1 if c == 0x06 else 2); step = b[7] | b[8] << 8 if c == 0x18 else wide
        for i in range(rows): v[to + 512 * i:to + 512 * i + wide] = src[at_ + step * i:at_ + step * i + wide]
    return {**P, 'vram': bytes(v)}


def paint(P, base, group, n, big=(16, 32)):
    """部品 [横, 縦, 一辺, 札] の組を、VRAM と色から、右向きのまま一辺 2n px に描く。base は枠の ＋0A"""
    P = moved(P, base, group); group = [q for q in group if q[0] != '転送']; im = np.zeros((2 * n, 2 * n, 4), np.uint8)
    for x, y, size, t in reversed(group):
        t = (t + (base & 0x0FFF)) & 0xFFFF; hf, vf, pal, name = t >> 14 & 1, t >> 15, t >> 9 & 7, t & 0x1FF; k = size // 8
        for v in range(k):
            for u in range(k):
                q = (name & 0x100) | ((name + ((k - 1 - v if vf else v) << 4)) & 0xF0) | ((name + (k - 1 - u if hf else u)) & 15)
                g = tile4(P['vram'], ((0x6000 + (q << 4)) & 0x7FFF) * 2); g = g[:, ::-1] if hf else g; g = g[::-1] if vf else g
                for py, px in zip(*np.nonzero(g)):
                    X, Y = n + x + 8 * u + px, n + 1 + y + 8 * v + py
                    if 0 <= X < 2 * n and 0 <= Y < 2 * n: im[Y, X] = (*rgb555(P['cg'][128 + pal * 16 + g[py, px]]), 255)
    return Image.fromarray(im)


# 角ごとの姿を書き出す敵：絵の名前 → [定義, その敵の居る状態, 今の絵の表のコマの順の体の絵の番地（None は、角を持たない姿なので今の絵のまま）, 色違いの絵の名前]
run = lambda a, step, n: [a + step * i for i in range(n)]
FOES = {
    'ghshd': [0xAF46, 'ghway_3', [0x886B, 0x8829, 0x88AD, 0x888C, 0x8959, 0x884A, None], []],
    'ghraid': [0xAF8A, 'gh91a_5', [0x8CFB, 0x8D3D, 0x8D5E, 0x8CB9, 0x8CFB, 0x8CFB, None], []],
    'ghgru': [0xB0D0, 'ghvault_1', [0x9261, 0x919B, 0x91BC, 0x921F, 0x91DD, 0x9261, 0x92E5], []],
    'gharc': [0xBB33, 'ghhome_17', [0xD653, 0xD67E, 0xD628, 0xD6A9, 0xD7D6, 0xD808, 0xDAB1, 0xDAB1, 0xDAD5], ['ghlav']],
    'ghbrd': [0xAFCE, 'ghnaval_tub', [0x916D, *run(0x916D, 43, 6), 0x91C3, 0x929A, 0x93D9, 0x9704, None], []],
    'ghbig': [0xB230, 'ghwall_crate', [0x9F6E, None], []],
    'ghcan2': [0xB1F6, 'gh91a_8', [0x9C47, 0x9C68, 0x9C47, 0x9C47], []],
    'ghhop': [0xB012, 'ghwall_ship', [0x8BCA, 0x8A5F, 0x8A48, 0x8A31, 0x8AD9, 0x8AF7], []],
    'ghbug': [0xB81C, 'galeB_jump', run(0x9CBB, 23, 8), []],
    'ghwgun': [0xB85A, 'gh113_kBA7D', [0x9ECC], []],
    'ghcsr': [0xB40E, 'ghbpb_in', [*run(0xB7A5, 35, 8), 0xBA1B, 0xB80E, 0xB7A5], []],
    'ghrok': [0xB090, 'ghden_foe', [*run(0x8DF6, 30, 9), 0x8F30, 0x8F71, 0x9086, 0x90CB, 0x90EC, 0x9114, 0x9164, 0x913C], []],
    'ghjun': [0xB056, 'chk_26', [*run(0x8C19, 25, 8), 0x8D41, 0x8D01, 0x8D21], []],
    'ghsch': [0xB74A, 'gheng_s1', [0xC9DA, 0xC9FB, 0xCA1C, 0xCA3D, 0xC7C3, 0xC977, 0xC998, 0xC9B9, 0xCB5D, 0xC903, 0xC924], ['ghschv']],
    'ghbis': [0xBBFD, 'ghjang_5', [*run(0xA3DF, 35, 8), 0xA583, 0xA5AD, 0xA560, 0xA74E, 0xA5D7], []],
    'ghdiv': [0xBA9B, 'fl_875', [*run(0xCD46, 33, 8), 0xCE76, 0xCE9E], []],
    'ghmar': [0xBAE7, 'gh712_0', [*run(0xD159, 38, 8), 0xD310, 0xD289, 0xD2E3], []],
    'ghhvt': [0xC088, 'ghcore_4-5C', [0xDF47, 0xDCB3, 0xDD09, 0xDD5F, 0xDDB5, 0xDE10, 0xDE6B, 0xDEC6, 0xDF21], []],   # 浮いて動く間・撃って砲身がはね上がる 7 枚・戻る 1 枚
    'ghzerl': [0xC28E, 'ghzern_top', [0xD739, 0xD84E, 0xD81E, 0xD7EE, 0xD7BE, 0xD78E, 0xD75E], []],   # 分かれた後の脚。定義は、分かれる前と同じ
    'ghzert': [0xC2D4, 'ghzern_top', [0xD719, 0xE09F, 0xE0DC, 0xE14D, None], []],
    'ghedl': [0xC308, 'ghbri_2_5', [0xAA46, 0xAAD2, 0xAB5B, 0xABE4, 0xAC6D, 0xACF6, 0xAD7F, 0xAE08, 0xB088, 0xAFE4, 0xAE91, 0xB137, 0xB1E6, 0xB295, 0xB350, 0xB40B, *[None] * 16, 0xB57F, 0xB4C9], []],
    'ghroy': [0xC498, 'ghbri_0_5', [0xD8AD, 0xD8D1, 0xD8F2, 0xD913, 0xD934, 0xD955, 0xD8F2, 0xD997, 0xD9FA, 0xDA7E, None], []],
    'ghuni': [0xC454, 'gh113_kB85A', [0xD484, *run(0xD36C, 40, 7), 0xD4AC, 0xD5A5, 0xD5D4], []],
    'ghgrt': [0xC17E, 'ghvillage_18', [*run(0xC97B, 42, 2), *run(0xC9CC, 39, 14)], []],
    'ghzer': [0xC28E, 'ghzern_won', [0xD5C8, 0xD5EF, 0xD616, 0xD642, 0xD66E, 0xD69A, 0xD6C6, 0xD6F2, 0xD911, 0xD932, 0xD953, 0xD9F8, 0xDA2B, 0xDA85, 0xDAD2, 0xDAF3, 0xDB4E, 0xDBBE, 0xDD10, 0xDD5E, 0xDD85, 0xDDAC, 0xDDFA, 0xDDD3, *run(0xDE1D, 39, 6)], []],
    'ghgen': [0xC202, 'ghradar_06', [0xE513, 0xE4C6, 0xE5AD, 0xE689, 0xE647, 0xE8CC, 0xEBED, 0xE770, 0xE818, 0xE8CC], []],
    'ghhov': [0xB482, 'ghradar_06', [0xC011, 0xC011], []],
    'ghvlt': [0xBDBF, 'gh44_4A', [0xBEEB, 0xBF2D, 0xBF6C, 0xBFAB, 0xBFEA, 0xC029, 0xC068, 0xC0A7, 0xC292, 0xC2D1, 0xC0E6, 0xC12F, 0xC178, 0xC1C1, 0xC20A, 0xC70B, 0xC74D, 0xC78C, 0xC7D5, 0xC81E, 0xC867, 0xC8A6, 0xC8E5], []],
    'ghfoe': [0xDF7A, 'ghride_23', [0xF7FE, 0xF7A2, 0xF7B9, 0xF7D0, 0xF920, 0xF8C4], []],
    'ghspr': [0xB506, 'gh43v3_v900', [0xC669, 0xC685, 0xC6A1, 0xC6BD, None, 0xC64D, 0xC6D9], []],
    'ghlow': [0xB10A, 'ghlowgun', [0x9441, 0x945D, 0x9495, 0x94CD, 0x9505, None], []],
    'ghpor': [0xC34E, 'ghalp_hp52', [0xCFFD, 0xCF17, 0xCE5F, 0xCF45, 0xCE03], []],
    'ghspd': [0xC138, 'ghbri_0_34', [*run(0xBA3B, 75, 8), 0xBD4C, 0xBE64, 0xBDCE], []],
    'ghtug': [0xB26A, 'ghlone_33', [*run(0xA1EF, 58, 8), 0xA3BF, 0xA403, 0xA447, 0xA64A, 0xA691, 0xA6D8, 0xA71F, 0xA766, 0xA7B2, 0xA7FE, 0xA847, 0xA889, 0xA8D0, 0xA917, 0xA95E, 0xA9A5, 0xA9F1, 0xAA3D], []],
    'ghtank': [0xC40E, 'ghbos0_fight', [0xD1F4], []], 'ghsap': [0xC248, 'ghvault_fight', [0xA4AF], []], 'ghapc': [0xB5EE, 'ghtent_tank', [0x981F, 0x9845, 0x986B, 0x9882, None], []],
    'ghmid': [0xBCFE, 'gh79_fire', [0x9EDF, 0x9EDF], []], 'ghjet': [0xB6D8, 'ghjet_9B75', [0x9B75, 0x9B75, 0x9B98, 0x9BAF, 0x9BCB], []]}
# 今の絵に、砲の角ごとの違いだけを写す敵。絵の番地だけでは出ない物がある（ghmid は動く履帯と、別の絵にした頭。ghjet は回る翼）
KEEP = {'ghmid', 'ghjet'}
# 歩きの輪：どの敵も、絵の表（バンク C4。枠の ＋8 の元）の先頭の並び。前へ歩くと昇順、後ろへは降順。今の絵の表が全部のコマを持つ敵は、ここに書かない
GAIT = {
    'ghshd': run(0x8829, 33, 8), 'ghraid': run(0x8CB9, 33, 8), 'ghgru': run(0x919B, 33, 8), 'gharc': run(0xD5FD, 43, 8), 'ghhop': run(0x8A03, 23, 8), 'ghcan2': run(0x9C26, 33, 8), 'ghfoe': run(0xF75D, 23, 8),
    'ghzer': [0xD8BE, 0xD8E5, 0xD99C, 0xD9CA, 0xD974, 0xDA5E, 0xDAB1, 0xDB1B, 0xDB86],   # 歩きではなく、突きの間の姿（遠い突き 5 枚、近い突き 4 枚）
    'ghzert': [0xE053, 0xE070, 0xE08D, 0xE0B1, 0xE124, 0xE100, 0xE0C3, 0xDBF6, 0xDC12, 0xDC2E, 0xDC55, 0xDC83, 0xDCB6],   # 飛ぶ上半身の、突きの間の姿 7 枚と、飛びかかる前に拳を下へ出す姿 6 枚
    'ghedl': [0xB6E0, 0xB784, 0xB824, 0xB8BD, 0xB95D, 0xB9F7, 0xBA91, 0xBB2B, 0xBBC5, 0xBC5F, 0xBCF9],   # 宙で槍を回して真下へ向ける姿
    'ghrok': [0x90AA],   # 殴る前に、体を沈める姿
    'ghbig': run(0x9EEA, 33, 8), 'ghspr': run(0xC551, 28, 8), 'ghlow': run(0x9441, 28, 8), 'ghpor': run(0xCDA7, 46, 16), 'ghgen': [0xE479, 0xE4C6, 0xE513, 0xE560, 0xE5AD, 0xE5FA, 0xE647, 0xE689]}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/original/sprites/gunhazard/')
cells = lambda name: (lambda im: [im.crop((i, 0, i + im.height, im.height)) for i in range(0, im.width, im.height)])(Image.open(OUT + name + '.png').convert('RGBA'))


# 体が 1 枚目の背景にあって、物は砲塔だけの敵：絵の名前 → [背景に体の出ている状態, 体の範囲, 物の位置から体の左上まで px]
HULLS = {'ghhvt': ['ghcore_boss', (32, 0, 192, 64), (-108, 22)]}


def shape(name, P, base, group, n):
    """組んだ姿を、絵の表と同じ左向きで返す。HULLS の敵は、体の絵の上に重ねる"""
    im = paint(P, base, group, n)
    if name in HULLS:
        import bg; st, box, (x, y) = HULLS[name]; o = Image.new('RGBA', im.size); o.paste(Image.fromarray(bg.bgmap(open('/tmp/' + st + '.st', 'rb').read(), 0)[0]).crop(box), (n + x, n + y)); o.alpha_composite(im); im = o
    return im.transpose(Image.FLIP_LEFT_RIGHT)


def fresh(name, n):
    """<名前>.png を、絵の番地だけから新しく作る（一辺 2n px。砲は表のまん中の角）。色は状態のまま"""
    d, state, pics, _ = FOES[name]; P = parse2(open('/tmp/' + state + '.st', 'rb').read()); w = P['ram'][:0x20000]; u = lambda a: w[a] | w[a + 1] << 8
    a = next(q for q in range(0xE80, 0x1340, 0x40) if u(q) and u(q + 0x30) == d); G = arms(d); O = Image.new('RGBA', (2 * n * len(pics), 2 * n))
    for i, k in enumerate(pics): O.paste(shape(name, P, u(a + 0xA), flat(k, w[a + 5], G[len(G) // 2]), n), (2 * n * i, 0))
    O.save(OUT + name + '.png', optimize=True)


def sheet(name, d, state, pics, kin):
    """<名前>.png の後ろに歩きの輪 GAIT を足し、角を持つ敵は aim_<名前>.png（横が <名前>.png と同じコマ、縦が砲の角の番号＝gunhazard_brain.aims の並び）も書く。
    色は今の絵の表に合わせる（色違いも、同じ画素の色の対応で塗りかえる）"""
    P = parse2(open('/tmp/' + state + '.st', 'rb').read()); w = P['ram'][:0x20000]; u = lambda a: w[a] | w[a + 1] << 8
    a = next(q for q in range(0xE80, 0x1340, 0x40) if u(q) and u(q + 0x30) == d); base, bank = u(a + 0xA), w[a + 5]; rows = []
    guns = arms(d) if aims(d) else [None]; top = len(guns); gait = GAIT.get(name, [])
    for who in (name, *kin):
        now = cells(who)[:len(pics)]; n = now[0].height // 2; dye, bad, level = {}, 0, []
        if not rows: rows = [[f and np.array(shape(name, P, base, flat(f, bank, k), n)) for f in [*pics, *gait]] for k in guns]
        for i, q in enumerate(now):
            if pics[i] is None: continue
            q = np.array(q); k = min(range(top), key=lambda k: int(((rows[k][i][..., 3] > 0) != (q[..., 3] > 0)).sum())); r = rows[k][i]; level.append(k); both = (r[..., 3] > 0) & (q[..., 3] > 0); bad += int((q[..., 3] > r[..., 3]).sum())
            for x, y in zip(map(tuple, r[both].tolist()), map(tuple, q[both].tolist())): dye.setdefault(x, {}).setdefault(y, 0); dye[x][y] += 1
        dye = {x: max(v, key=v.get) for x, v in dye.items()}; lost = {tuple(c) for k in rows for r in k if r is not None for c in r[r[..., 3] > 0].tolist()} - set(dye); level = max(set(level), key=level.count)
        def dyed(r): z = r.copy(); on = r[..., 3] > 0; z[on] = np.array([dye.get(tuple(c), tuple(c)) for c in r[on].tolist()], np.uint8).reshape(-1, 4); return Image.fromarray(z)
        def strip(rows, path):
            O = Image.new('RGBA', (2 * n * len(rows[0]), 2 * n * len(rows)))
            for k, r in enumerate(rows):
                for i, z in enumerate(r): O.paste(z, (2 * n * i, 2 * n * k))
            O.save(OUT + path + '.png', optimize=True)
        if name in KEEP:   # level の角の絵と違う画素だけを、今の絵の上に置く
            rows = [[np.where((r != h).any(-1)[..., None], np.array(dyed(r)), np.array(q)) for r, h, q in zip(row, rows[level], now)] for row in rows]
            dyed = Image.fromarray
        if gait: strip([[*now, *map(dyed, rows[level][len(pics):])]], who)
        if aims(d): strip([[now[i] if r is None else dyed(r) for i, r in enumerate(row)] for row in rows], 'aim_' + who)
        print(who, '角', top, 'コマ', len(rows[0]), '今の絵にだけある画素', bad, '対応の無い色', len(lost))


# 体の絵とは別に重ねる砲：絵の名前 → [定義, その敵の居る状態, 一辺の半分 px]。横が砲の角の番号、まん中が砲の付け根
GUNS = {'ghcgun': [0xBE7F, 'ghcam_go', 64], 'ghbsg': [0xBD73, 'ghduoA_15', 40]}


def gun(name, d, state, n):
    P = parse2(open('/tmp/' + state + '.st', 'rb').read()); w = P['ram'][:0x20000]; u = lambda a: w[a] | w[a + 1] << 8
    a = next(q for q in range(0xE80, 0x1340, 0x40) if u(q) and u(q + 0x30) == d); L = arms(d); O = Image.new('RGBA', (2 * n * len(L), 2 * n))
    for i, k in enumerate(L): O.paste(paint(P, u(a + 0xA), flat(k, w[a + 5], None), n).transpose(Image.FLIP_LEFT_RIGHT), (2 * n * i, 0))
    O.save(OUT + name + '.png', optimize=True); print(name, '角', len(L))


# 体の絵とは別に重ねる窓：絵の名前 → [体の定義, その敵の居る状態, 一辺の半分 px, 絵の番地（閉じた・開きかけ・開いた・壊れた。表 $C4:8F91）]
HATCHES = {'ghmideye': [0xBCFE, 'gh79_fire', 16, run(0xA244, 12, 4)], 'ghmidbay': [0xBCFE, 'gh79_fire', 16, run(0xA274, 12, 4)]}


def hatch(name, d, state, n, pics):
    P = parse2(open('/tmp/' + state + '.st', 'rb').read()); w = P['ram'][:0x20000]; u = lambda a: w[a] | w[a + 1] << 8
    a = next(q for q in range(0xE80, 0x1340, 0x40) if u(q) and u(q + 0x30) == d); O = Image.new('RGBA', (2 * n * len(pics), 2 * n))
    for i, k in enumerate(pics): O.paste(paint(P, u(a + 0xA), flat(k, w[a + 5], None), n).transpose(Image.FLIP_LEFT_RIGHT), (2 * n * i, 0))
    O.save(OUT + name + '.png', optimize=True); print(name, 'コマ', len(pics))


def bishop(n=60):
    """ghbsn.png：ビショップの新型の、背の砲を除いた体。横は、揺れる姿 5 枚 × 前の砲口を開く 5 段（枚の番号 ＝ 姿 ＋ 5 × 段）。
    体の絵（$A8:AE2D〜）の「腕」は 2 つ：$C1:7706 が背の砲（GUNS の ghbsg）、$C1:778F が脚と砲口（表 $C4:8FD9 を $1CE8 の 1/4 で引く）"""
    d, state = GUNS['ghbsg'][:2]; P = parse2(open('/tmp/' + state + '.st', 'rb').read()); w = P['ram'][:0x20000]; u = lambda a: w[a] | w[a + 1] << 8
    a = next(q for q in range(0xE80, 0x1340, 0x40) if u(q) and u(q + 0x30) == d); base, bank = u(a + 0xA), 0xA8; O = Image.new('RGBA', (2 * n * 25, 2 * n))
    for i, k in enumerate(run(0xAE2D, 35, 5)):
        L = parts(k, bank); dy = next(q[2] for q in L if q[0] == '腕' and q[3] == 0x778E); body = [q[1:] if q[0] == '絵' else q for q in L if q[0] in ('絵', '転送')]
        for leg in range(5): O.paste(paint(P, base, flat(at(0x48FD9 + 2 * leg), bank, None, 0, dy) + body, n).transpose(Image.FLIP_LEFT_RIGHT), (2 * n * (i + 5 * leg), 0))
    O.save(OUT + 'ghbsn.png', optimize=True); print('ghbsn', 25)


def heli(n=72):
    """ghjet.png の 3〜5 枚目：攻撃ヘリが振り向く姿。回る翼は、横を向いた 1 枚目から写す。先に scratch/verify/ghjet.py"""
    P = parse2(open('/tmp/ghjet_9B75.st', 'rb').read()); w = P['ram'][:0x20000]; u = lambda a: w[a] | w[a + 1] << 8; a = next(q for q in range(0xE80, 0x1340, 0x40) if u(q) and u(q + 0x30) == 0xB6D8)
    side = cells('ghjet')[:2]; wing = side[0].crop((0, 0, 2 * n, WING)); O = Image.new('RGBA', (2 * n * 5, 2 * n))
    for i, k in enumerate([None, None, 0x9B98, 0x9BAF, 0x9BCB]):
        z = side[i] if k is None else paint(P, u(a + 0xA), flat(k, w[a + 5], None), n).transpose(Image.FLIP_LEFT_RIGHT)
        if k: z.alpha_composite(wing)
        O.paste(z, (2 * n * i, 0))
    O.save(OUT + 'ghjet.png', optimize=True); print('ghjet', 5)


def missile(n=36):
    """ghvls.png：荷台を引く機体（面 9-8）の、真上へ撃つミサイル。昇る姿と、落ちる姿（同じ絵の上下を返した物）。先に scratch/verify/ghtug.py"""
    P = parse2(open('/tmp/ghlone_vls.st', 'rb').read()); w = P['ram'][:0x20000]; u = lambda a: w[a] | w[a + 1] << 8; a = next(q for q in range(0x640, 0xE00, 0x40) if u(q + 8) == 0xA63F)
    im = paint(P, u(a + 0xA), flat(0xA63F, w[a + 5], None), n); O = Image.new('RGBA', (4 * n, 2 * n)); O.paste(im, (0, 0)); O.paste(im.transpose(Image.FLIP_TOP_BOTTOM), (2 * n, 0)); O.save(OUT + 'ghvls.png', optimize=True)


WING = 56   # 翼の下の端（絵の上から px）


if __name__ == '__main__':
    if sys.argv[1:2] == ['new']: fresh(sys.argv[2], int(sys.argv[3])); sys.argv[1:] = [sys.argv[2]]   # new 名前 半分の px：新しい敵
    for q in sys.argv[1:] or ['ghjet_turn', *FOES, *GUNS, *HATCHES, 'ghbsn']: heli() if q == 'ghjet_turn' else missile() if q == 'ghvls' else bishop() if q == 'ghbsn' else gun(q, *GUNS[q]) if q in GUNS else hatch(q, *HATCHES[q]) if q in HATCHES else sheet(q, *FOES[q])
