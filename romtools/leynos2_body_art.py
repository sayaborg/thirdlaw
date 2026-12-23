"""レイノス2：自機の機体 8 種類の部品の絵と、手に持つ武器の絵を取り出す（試作 523。プ＋実）。
  python3 romtools/leynos2_body_art.py   -> assets/original/sprites/leynos2/body/（b<機体の番号>_<部品>.png、gun_<武器の種類>.png）
機体：立っている時、原作は奥の脚・腰・上半身・手前の脚・（武器）・腕の順に、1 枚ずつ重ねて描く（VDP1 の命令の順）。絵の置き場はどの機体でも同じで、今の姿の分だけが入れかわる。
  歩く時の脚は 40×40 の 1 枚なので、立った姿（脚が 32×32 の 2 枚）になるまで進めてから取る。状態は l2_body<番号>_b.st（番号は sim.js の L2BODY）。
  部品の左上（上半身の左上から。倍率 1 の画面で、8 機とも同じ。実）：奥の脚 (9, 14)、腰 (9, 15)、手前の脚 (4, 16)、武器を構えた腕 (10, 10)、武器は腕から (−6, 2)。
  盾を構えると、奥の腕（24×16。$96E0）が前へ伸びて盾の板（24×40。枠 3 の置き場）を持ち、手前の腕は 12 px 後ろへ引く：奥の腕 (21, 6)、板 (29, 2)。
  機体に付く物（試作 527。検証 480.3、道具 scratch/verify/l2backpart.py。実）：機体 3 の背中の砲（S-COBRA の砲と同じ絵を左右に返す。上半身から (−7, 4)）と、機体 7 の腕の拳（(14, 18)）。
    拳の色の組 $2270 は手元のどの状態でも黒いまま（61 個を見た）なので、体と同じ組 $2280 で読む【案】。
武器：56×24 の 1 枚が枠ごとに $A020 ＋ $2000 × 枠、色の組は $20C0 ＋ $10 × 枠（実）。種類は武器の行の 1 バイト目。
  〔訂正 試作 538〕散弾は 32×24 の 1 枚を持つ（置き場は 56×24 の絵の (14, −2)。同じ大きさにそろえて書く）。G-SHOT・G-CANNON・G-VIPER は、絵は読みこまれているが、手の銃の台本 $060D02B0 が描かない（実機の画面でも持たない）。
  ミサイル・盾・SCREEN・PUNCH・G-SONIC・S-COBRA は、手に持つ絵が無い（この置き場に、武器の絵ではない物が入っている）。"""
import json, os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from PIL import Image
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds, tex
from leynos2_pack import PACKS, SLOTS, SAVE
ROOT = os.path.dirname(HERE); OUT = os.path.join(ROOT, 'assets/original/sprites/leynos2/body/'); os.makedirs(OUT, exist_ok=True)
WEAR = {3: (0x24480, None, True), 7: (0x76A80, 0x2280, False)}   # 機体の番号: (絵, 読む色の組（None は命令のまま）, 左右を返すか)
PART = {0x8760: 'legf', 0x8B60: 'waist', 0x8020: 'chest', 0x8FE0: 'legn', 0x93E0: 'arm'}
e = Sat(); e.run(2)
for n in range(8):
    e.load(open(SAVE + 'l2_body%d_b.st' % n, 'rb').read()); e.run(360); v1, _, cr = parse(e.save())
    got = {PART[c['src']]: c for c in cmds(v1) if c['cmd'] <= 2 and c['src'] in PART}; assert len(got) == 5 and got['legf']['w'] == 32, (n, sorted(got))
    for k, c in got.items(): Image.fromarray(tex(v1, cr, c)).save(OUT + 'b%d_%s.png' % (n, k))
    if n in WEAR:
        s, pal, mir = WEAR[n]; c = next(c for c in cmds(v1) if c['cmd'] <= 2 and c['src'] == s); q = Image.fromarray(tex(v1, cr, {**c, 'colr': pal or c['colr']})); (q.transpose(Image.FLIP_LEFT_RIGHT) if mir else q).save(OUT + 'b%d_wear.png' % n)
    e.run(20, ['R']); v1, _, cr = parse(e.save()); got = {c['src']: c for c in cmds(v1) if c['cmd'] <= 2}   # 盾を構える（枠 3 の SHIELD）
    for a, k in ((0x96E0, 'b%d_armf' % n), (0x10020, 'plate')): Image.fromarray(tex(v1, cr, got[a])).save(OUT + k + '.png')
rows = json.load(open(os.path.join(ROOT, 'assets/original/romdata/leynos2/weapon_rows.json')))
GUN = {2, 3, 6, 7, 8, 9, 0xD, 0xE, 0xF, 0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x16, 0x17, 0x1C, 0x1D, 0x1E}   # 手に持つ絵のある種類
have = {}
for st, ids in [('l2_m1_play', {0: 28, 2: 13})] + [('l2_pack_' + p, dict(zip(SLOTS, q))) for p, q in PACKS.items()]:
    v1, _, cr = parse(open(SAVE + st + '.st', 'rb').read())
    for s, k in ids.items():
        kind = rows[str(k)][0] & 255
        if s < 4 and kind in GUN and kind not in have:   # 枠 5 の色の組はここの式と違うので使わない
            have[kind] = k; W, at = (32, (14, -2)) if kind == 6 else (56, (0, 0)); im = Image.new('RGBA', (56, 24)); im.paste(Image.fromarray(tex(v1, cr, dict(cmd=2, flip=0, pmod=0x880, colr=0x20C0 + 16 * s, src=0xA020 + 0x2000 * s, w=W, h=24))), at); im.save(OUT + 'gun_%02x.png' % kind)
assert set(have) == GUN, GUN - set(have); print('機体 8、武器', len(have))
