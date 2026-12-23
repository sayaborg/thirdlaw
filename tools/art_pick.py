#!/usr/bin/env python3
"""試作で使う原作の絵を、取り出した物（assets/original/frames・bg）から選んで assets/original/art.json に入れる。
  python3 tools/art_pick.py
- 1 つの名前に、同じ大きさのコマを横に並べた 1 枚を入れる。コマは基準点（物体の位置）でそろえる。
- 大きさ・基準点・コマ数・向きは assets/original/artmeta.js（ARTMETA）に書く。
- 選び方は下の PICK。番号は frames/index.json のコマの番号（/tmp で見た一覧と同じ）。
- 「加筆修正」：混ざった物を消す（clean）、光の柱だけを切り出す（beam）、遠景から物だけを切り出す（alpha）。
原作の絵なので、出力は assets/original/ の中だけ。
"""
import os, json, io, base64, math
import numpy as np
from PIL import Image
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
O = os.path.join(root, 'assets', 'original')
IX = json.load(open(os.path.join(O, 'frames', 'index.json')))

# 名前: (元, ラベル, コマ, 扱い)。扱い：'anim' 動き、'dir' 向き（基準点から伸びる物）、'axis' 向き（軸だけ）、'deg' 向き（index.json に書いてある）
PICK = {
    # 共通の効果（ステージ1 の色。ほかの場面も同じ絵）。爆発・天井から落ちる物・丸い部屋の発射機は romtools/valken_shots.py が語から描く（試作 432。ここの元の絵は 32×32 px の左上 16×16 px だけだった）
    'fxSpark': ('frames', 'scene0/fx_9DF0', [2, 3, 4, 5], 'anim'),
    'fxDust': ('frames', 'scene0/fx_9DF0', [6, 7, 8], 'anim'),
    'shotEn': ('frames', 'scene0/shot_A550', [0], 'anim'),      # 敵の小さい弾
    'shotShell': ('frames', 'scene0/shot_A531', [0], 'anim'),   # 砲台の弾
    'barrel': ('frames', 'scene0/barrel', [0, 1, 2, 3, 4], 'deg'),  # 砲台の砲身（ステージ1・3）。romtools/valken_barrel.py が取った絵〔訂正 試作 391〕前の scene0/k0A は、隠れて欠けた切れはしだった
    # ステージ1
    's1boss': ('frames', 'scene0/k16', [0, 1], 'anim'),
    's1bossGun': ('frames', 'scene0/fx_A2C4', [0], 'anim'),     # 最後の敵の砲台（推定）
    # ステージ2
    's2e1e': ('frames', 'scene1/k1E', [0, 1, 2], 'anim'),
    's2e22': ('frames', 'scene1/obj_AEEE', [0], 'anim'),        # 種類 22 と、ミサイルを放したあとの 28（表 $83:9B02・9B2A。22 は左右反転の表 9B12）
    's2e28': ('frames', 'scene1/k28', [0], 'anim'),             # ミサイルを抱えた 28
    's2e28m': ('frames', 'scene1/k28', [1], 'anim'),            # 28 が放したミサイル（表 $83:9C76・9C7E）
    's2pod': ('frames', 'scene1/pod', [0], 'anim'),             # ボスの場のミサイル（同じタイルの色違い。romtools/valken_pod.py）
    's2gunShot': ('frames', 'scene1/shot_AD4D', [0], 'anim'),
    's2gunSmoke': ('frames', 'scene1/fx_AD9D', [1, 2, 3, 4, 5, 6, 7], 'anim'),
    's2turret': ('frames', 'scene1/k26', [0, 1, 2, 3, 4], 'axis'),
    's2bolt': ('frames', 'scene1/shot_AE37', [0, 1, 2, 3, 4], 'axis'),
    's2mis': ('frames', 'scene1/shot_B045', [0], 'anim'),
    's2mine': ('frames', 'scene1/fx_AFD9', [0, 1], 'anim'),
    's2boss': ('frames', 'scene1/k2C', [3, 4], 'anim'),
    # ステージ3 の外
    's3e3e': ('frames', 'scene2/k3E', [0], 'anim'),
    's3rail': ('frames', 'scene2/k3A', [2, 1], 'anim'),         # 0：引っ込んだ、1：せり上がった
    's3door': ('frames', 'scene2/k3C', [0], 'anim'),
    's3mis': ('frames', 'scene2/shot_BD42', [0], 'anim'),
    's3trail': ('frames', 'scene2/fx_BD9C', [0, 1, 2, 3, 4], 'axis'),
    # ステージ3 の中
    's3wall': ('frames', 'scene3/k40', [1, 2], 'anim'),         # 隔壁の 1 段（16 px）。0：ふつう、1：壊れかけ（検証 346.5）。下ろした長さだけ重ねて描く
    's3wallTip': ('frames', 'scene3/k40tip', [0, 1], 'anim'),   # 隔壁の下の端の 1 段（壊れかけでも替わらない。8 f ごとに 2 つの色の組を行き来する。romtools/scratch/verify/vwalltip.py）
    's3plat': ('frames', 'scene3/k42', [0], 'anim'),
    's3mine': ('frames', 'scene3/k46', [0, 1, 2, 3], 'anim'),
    's3walk': ('frames', 'scene3/k52', list(range(20)), 'anim'),
    's3hatch': ('frames', 'scene3/k4E', [7], 'anim'),           # 丸い部屋の床の扉
    's3bolt': ('frames', 'scene3/shot_C512', [0, 1, 2, 3, 4], 'axis'),
    's3carrier': ('big', 's3_carrier', 'clean', (68, 64)),                # 格納庫の大型機（近くの歩兵を消す）
    's3laser': ('big', 's3_laser_on', 'beam'),                  # レーザーの光だけ
    's3laserW': ('big', 's3_laser_warn', 'beam'),
    's3rocket': ('bg', 's3_missile_bg2', 'alpha'),              # 通路の大きなミサイル（遠景の面から）
    # ステージ3 の背景
    **{'v%02dbrk' % n: ('strip16', 'v%02dbrk' % n) for n in (0, 2, 4, 7, 11)},   # 壊れると書きかわるますの絵（場面ごと。romtools/valken_breaks.py。並びは breaks.json の pics）
    's3outBg1': ('bgfull', 'scene2_bg1'),
    's3inBg1': ('bgfull', 'scene3_bg1'),
}


def frame(lab, i):
    f = IX[lab]['frames'][i]
    im = Image.open(os.path.join(O, 'frames', lab + '.png')).convert('RGBA').crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))
    return im, f['ax'], f['ay']


RIGHT = {'s3e3e'}   # 右向きに撮れた絵。敵の 1 枚の絵は左向きにそろえて入れる（画面は物の向き face だけで返す。試作 434）


def left(name, fs):
    return [(im.transpose(Image.FLIP_LEFT_RIGHT), im.size[0] - a, b) for im, a, b in fs] if name in RIGHT else fs


def strip(fs):
    AX = max(a for _, a, _ in fs); AY = max(b for _, _, b in fs)
    cw = max(AX - a + im.size[0] for im, a, _ in fs); ch = max(AY - b + im.size[1] for im, _, b in fs)
    S = Image.new('RGBA', (cw * len(fs), ch))
    for k, (im, a, b) in enumerate(fs):
        S.paste(im, (k * cw + AX - a, AY - b), im)
    return S, [cw, ch, AX, AY, len(fs)]


def direction(im, ax, ay, axis):
    """コマの向き（画面の座標、y は下向き、度）。dir：基準点から重心へ。axis：形の長い軸"""
    a = np.array(im)[..., 3] > 0
    ys, xs = np.nonzero(a)
    if not axis:
        return math.degrees(math.atan2(ys.mean() - ay, xs.mean() - ax))
    x, y = xs - xs.mean(), ys - ys.mean()
    c = np.cov(np.vstack([x, y]))
    w, v = np.linalg.eigh(c)
    d = v[:, 1]
    return math.degrees(math.atan2(d[1], d[0])) % 180


def components(a):
    H, W = a.shape; lab = np.zeros((H, W), int); n = 0; sizes = {}
    for y in range(H):
        for x in range(W):
            if a[y, x] and not lab[y, x]:
                n += 1; st = [(y, x)]; lab[y, x] = n; c = 0
                while st:
                    yy, xx = st.pop(); c += 1
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            y2, x2 = yy + dy, xx + dx
                            if 0 <= y2 < H and 0 <= x2 < W and a[y2, x2] and not lab[y2, x2]:
                                lab[y2, x2] = n; st.append((y2, x2))
                sizes[n] = c
    return lab, sizes


art = json.load(open(os.path.join(O, 'art.json')))
M0 = json.loads(open(os.path.join(O, 'artmeta.js'), encoding='utf-8').read().split('const ARTMETA = ')[1].rstrip(';\n'))   # 前に作った時の名前
for name in set(M0) - set(PICK): art.pop(name, None)   # 表から外した名前の絵は、art.json からも消す
meta = {}
for name, spec in PICK.items():
    kind = spec[0]
    if kind == 'frames':
        lab, idx, mode = spec[1], spec[2], spec[3]
        fs = [frame(lab, i) for i in idx]
        S, m = strip(left(name, fs))
        if mode == 'deg':   # 向きが分かっている絵（index.json の deg）
            m.append([IX[lab]['frames'][i]['deg'] for i in idx])
        if mode in ('dir', 'axis'):
            m.append([round(direction(im, a, b, mode == 'axis'), 1) for im, a, b in fs])
    elif kind == 'big':
        im = Image.open(os.path.join(O, 'frames', 'big', spec[1] + '.png')).convert('RGBA'); a = np.array(im)
        if spec[2] == 'clean':  # いちばん大きなかたまり（大型機）と、それにつながる物だけ残す
            lab_, sizes = components(a[..., 3] > 0)
            keep = [k for k, c in sizes.items() if c > 200]
            a[~np.isin(lab_, keep)] = 0
        elif spec[2] == 'beam':  # 縦に 6 割以上つながった列（光の柱）だけ残す
            col = (a[..., 3] > 0).mean(0) > 0.6
            xs = np.nonzero(col)[0]; x0, x1 = xs.min(), xs.max() + 1
            b = np.zeros_like(a); b[:, x0:x1] = a[:, x0:x1]
            ys = np.nonzero((b[..., 3] > 0).any(1))[0]
            a = b[ys.min():ys.max() + 1, x0:x1]
            # 光の柱の上下の端（発射機の絵）を除き、真ん中を縦に 1 本の模様として残す
        im = Image.fromarray(a); bb = im.getchannel('A').getbbox(); im = im.crop(bb)
        S, m = im, [im.size[0], im.size[1], *(spec[3] if len(spec) > 3 else (im.size[0] // 2, im.size[1] // 2)), 1]   # 4 つ目：基準点（実機の物体の位置と絵を重ねて決めた物）。無ければ絵のまん中
    elif kind == 'bg':
        im = Image.open(os.path.join(O, 'bg', spec[1] + '.png')).convert('RGBA'); al = np.array(im)[..., 3] > 0
        rows = np.nonzero(al.any(1))[0]; r1 = rows[0]
        while r1 + 1 < al.shape[0] and al[r1 + 1].any(): r1 += 1   # 上から最初のひとかたまり（下の端に回り込んだ別の絵は捨てる）
        im = im.crop((0, rows[0], im.size[0], r1 + 1))
        a = np.array(im); col = (a[..., 3] > 0).any(0); W_ = len(col); best = (0, 0); k = 0
        while k < W_:                                               # 面は左右がつながっているので、いちばん長いすき間の後ろから始まるように回す
            if not col[k]:
                k0 = k
                while k < W_ and not col[k]: k += 1
                if k - k0 > best[1]: best = (k0, k - k0)
            else: k += 1
        im = Image.fromarray(np.roll(a, -(best[0] + best[1]) % W_, axis=1)); bb = im.getchannel('A').getbbox(); im = im.crop(bb)
        S, m = im, [im.size[0], im.size[1], im.size[0] // 2, im.size[1] // 2, 1]
    elif kind == 'strip16':   # 16×16 のますを横に並べた絵
        S = Image.open(os.path.join(O, 'frames', 'big', spec[1] + '.png')).convert('RGBA'); m = [16, 16, 0, 0, S.size[0] // 16]
    elif kind == 'bgfull':
        S = Image.open(os.path.join(O, 'bg', spec[1] + '.png')).convert('RGBA'); m = [S.size[0], S.size[1], 0, 0, 1]
    b = io.BytesIO(); S.save(b, 'PNG', optimize=True)
    old = name in art and Image.open(io.BytesIO(base64.b64decode(art[name].split(',')[1]))).convert('RGBA')
    if not (old and old.size == S.size and old.tobytes() == S.convert('RGBA').tobytes()):   # 絵が同じなら、前の書き方のまま残す（圧縮の違いだけで中身を変えない）
        art[name] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
    meta[name] = m
    S.save('/tmp/pick_%s.png' % name)
json.dump(art, open(os.path.join(O, 'art.json'), 'w'))
open(os.path.join(O, 'artmeta.js'), 'w', encoding='utf-8').write(
    "// 試作で使う原作の絵の大きさ・基準点・コマ数（・向き）。tools/art_pick.py が作る。手で直さない。\n"
    "// [コマの幅, 高さ, 基準 x, 基準 y, コマ数, (コマごとの向き。度、画面の座標で y は下)]\n"
    "const ARTMETA = %s;\n" % json.dumps(meta, separators=(',', ':')))
print(json.dumps({k: v[:5] for k, v in meta.items()}, ensure_ascii=False))
print('art.json', round(os.path.getsize(os.path.join(O, 'art.json')) / 1024), 'KB')
