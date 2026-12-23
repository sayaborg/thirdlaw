"""ヴァルケン場面 8 のシャトルの絵（試作 528。壊れた形は試作 568。検証 481.3。実）：本体は背景の面に描かれ、画面の端で少しずつ書き足される。自機を動かして全体を見て回り、上の砲（処理 $82:BAC4）の位置を基準に、面のますをつなぎ合わせる。
  透明は、色の番号 0 の点だけ（〔訂正 試作 528〕前の stitch_shuttle.png は画面の写しから暗い色を抜いたので、噴射口や筒の先の黒い所まで透けていた）。
  python3 -W ignore romtools/valken_shuttle.py   → assets/original/sprites/scene8/shuttle.png（もとの形）と、体を 3 枚に分けて段ごとに壊れた形 v8top0〜6（先頭と胴の上。芯の段）・v8left0〜2・v8right0〜2（胴の下の左と右）。部品は段の表 $83:CFB4・CFC4・CF8C の番号（＋2。0・1 左、2・3 右、4〜9 芯）の順に 1 段ずつ壊す。上の砲の点が、絵の左上からどこかも出す"""
import os, sys, struct
import numpy as np
from collections import Counter
from PIL import Image
from emu import Emu, ROM
from bg import bgmap
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original')
C = 400, 700   # 組み立てる紙の中の、上の砲の点
Z = open(ROM['v'], 'rb').read()
SLOTS, W16 = range(0x1578, 0x17F6, 0x3A), lambda r, a: struct.unpack_from('<H', r, a)[0]
def guns(r): g = lambda a: struct.unpack_from('<h', r, a)[0]; return sorted((g(b + 0x26), g(b + 0x22)) for b in SLOTS if g(b) & 0xFFFF == 0xBAC4)
def step(e, keys=()):
    for a in (0x14D4, 0x14FE): e.data.memory.assign(0x7E0000 + a, '<u2', 256)   # 自機の耐久を保つ
    e.step(list(keys))
def scan(e, n):
    """n f のあいだ自機を動かして全体を見て回り、つなぎ合わせた絵（紙の大きさのまま）と、見えた点・写しの数・砲の点を返す"""
    see = {}; G = None
    for f in range(n):
        k = f % 1000; step(e, (['UP'] if k < 420 else ['DOWN'] if k < 900 else []) + (['RIGHT'] if f // 150 % 2 == 0 else ['LEFT']))
        if f < 60 or f % 6: continue
        r = bytes(e.ram()[0x7E0000]); g = guns(r)
        if len(g) != 2: continue
        G = g; st = e.save(); im, _, R = bgmap(st, 0)[:3]; pos = (R['h'] % 512, R['v'] % 256); gy, gx = G[0]
        v = im[(np.arange(9, 216) + pos[1] + 1) % im.shape[0]][:, (np.arange(4, 252) + pos[0]) % im.shape[1]]; see[f] = (gx, gy, v)
    # 1 点ごとに、いちばん多く見えた色を取る（砲の位置と面の送りが 1 f ずれた時の写しを落とす）
    code = np.zeros((len(see), 1400, 800), np.int32) - 1
    for i, (gx, gy, v) in enumerate(see.values()):
        c = np.where(v[..., 3] > 0, (v[..., 0].astype(int) << 16) + (v[..., 1].astype(int) << 8) + v[..., 2] + 1, 0); y, x = C[1] + 9 - gy, C[0] + 4 - gx
        if y < 0 or x < 0 or y + 207 > 1400 or x + 248 > 800: continue
        code[i, y:y + 207, x:x + 248] = c
    out = np.zeros((1400, 800, 4), np.uint8)
    for y, x in np.argwhere((code >= 0).any(0)):
        c = Counter(q for q in code[:, y, x].tolist() if q >= 0).most_common(1)[0][0]
        if c: out[y, x] = ((c - 1) >> 16, (c - 1) >> 8 & 255, (c - 1) & 255, 255)
    return out, (code >= 0).any(0), len(see), G
def hurt(e, k):
    """次の段の番号が k の部品（$82:BB5F。段の行は ＋2A）の耐久に −1 を書き、書きかえが済むまで待つ"""
    for t in range(600):
        r = bytes(e.ram()[0x7E0000])
        for b in SLOTS:
            if W16(r, b) == 0xBB5F and W16(r, b + 0xA) < 0x8000 and t > 2 and W16(Z, 3 * 0x8000 + (W16(r, b + 0x2A) & 0x7FFF) + 2) == k:
                for i in (0, 1): e.data.memory.assign(0x7E0000 + b + 0xA + i, '|u1', 255)
                return [step(e) for _ in range(60)]
        step(e)
    raise SystemExit('部品の段 %d が出ない' % k)
CUT = {'v8top': ((0, 0, 208, 198), (-1, 4, 5, 6, 7, 8, 9)), 'v8left': ((0, 198, 104, 440), (-1, 0, 1)), 'v8right': ((104, 198, 208, 440), (-1, 2, 3))}   # 体の 3 枚：絵の中の四角（置き場は src/vscene.js の S8.hull）と、どの段のあとの絵か
if __name__ == '__main__':
    e = Emu('v'); e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc08_play.bin'), 'rb').read()); n = int(sys.argv[1]) if len(sys.argv) > 1 else 1500
    box = None; ims = {}
    for k in range(-1, 10):
        if k >= 0: hurt(e, k)
        st = e.save(); out, ok, see, G = scan(e, n); e.load(st)   # 見て回った分は戻す（残り時間を使わない）
        if k < 0:
            cut = C[1] + next(y for y in range(200, 400) if (out[C[1] + y, C[0] + 1, :3] == 224).all())   # 噴射の柱（白い絵のくり返し）から下は落とす
            ys, xs = np.nonzero(out[:cut, :, 3]); box = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            print('写し', see, '大きさ', box[3] - box[2], box[1] - box[0], '上の砲の点（絵の左上から）', C[0] - box[2], C[1] - box[0], '下の砲との差', {(b[1] - a[1], b[0] - a[0]) for a, b in [G]})
        im = out[box[0]:box[1], box[2]:box[3]]; ok = ok[box[0]:box[1], box[2]:box[3]]
        if k >= 0: im = np.where(ok[..., None], im, was)   # 見て回れなかった点は、前の段のまま
        ims[k] = im = im.copy()
        if k < 0: Image.fromarray(im).save(os.path.join(ROOT, 'sprites', 'scene8', 'shuttle.png'))
        if k >= 0: d = np.argwhere((im != was).any(-1)); print(k, '写し', see, '変わった所', *([*d.min(0)[::-1], *d.max(0)[::-1]] if len(d) else ['無し']), len(d), flush=True)
        was = im
    for name, (b, ks) in CUT.items():
        for i, k in enumerate(ks): Image.fromarray(ims[k]).crop(b).save(os.path.join(ROOT, 'sprites', 'scene8', '%s%d.png' % (name, i)))
