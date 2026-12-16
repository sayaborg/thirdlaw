#!/usr/bin/env python3
"""ステージ3（アーク・ノバ）の当たりと配置を assets/original/stage3data.js に書き出す。
  python3 tools/make_stage3.py
元は assets/original/romdata/scenes/ の scene_02_attr.npy（艦の外）・scene_03_attr.npy（艦内）と objects.json（配置表）。
当たりの値の読み方（解析 14・絵と照らした）：
  0x88〜0x8F、0x98：箱。0x83・0x84・0x86・0x87・0x93・0x94・0x96・0x97：箱（形は未確認。ステージ1 と同じ扱い）。
  0x85：床の坂「＼」（左が高い）。0x95：床の坂「／」（右が高い）。
  0xA3〜0xA7、0xB3〜0xB7：天井側の斜め。当たりなしとして扱う（仮。斜めの縦穴を狭めないため）。
"""
import os, json
import numpy as np
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sc = os.path.join(root, 'assets', 'original', 'romdata', 'scenes')
objs_all = json.load(open(os.path.join(sc, 'objects.json')))


def rects_of(A):
    H, W = A.shape
    full = np.zeros_like(A, dtype=bool)
    slopes = []
    for r in range(H):
        for c in range(W):
            v = int(A[r, c])
            if v == 0 or 0xA3 <= v <= 0xA7 or 0xB3 <= v <= 0xB7:
                continue
            if v == 0x85:
                slopes.append([c * 16, r * 16, c * 16 + 16, r * 16 + 16, 0, r * 16, r * 16 + 16])
            elif v == 0x95:
                slopes.append([c * 16, r * 16, c * 16 + 16, r * 16 + 16, 0, r * 16 + 16, r * 16])
            else:
                full[r, c] = True
    rects = []
    open_ = {}
    for r in range(H + 1):
        runs = []
        c = 0
        while r < H and c < W:
            if full[r, c]:
                c0 = c
                while c < W and full[r, c]:
                    c += 1
                runs.append((c0, c))
            else:
                c += 1
        nxt = {}
        for run in runs:
            nxt[run] = open_.pop(run) if run in open_ else r
        for run, r0 in open_.items():
            rects.append([run[0] * 16, r0 * 16, run[1] * 16, r * 16])
        open_ = nxt
    return sorted(rects) + slopes


# 艦の外の「壊せる区画」（種類 00）：副番号ごとの耐久力と当たりの箱 [x, 幅, y, 高さ]（原作の表 $83:EDD6・$83:EDE8）。
# 壊れると、箱を上下に 16 px 広げた中の当たりが消える（x 1240 の区画で実測：行 48〜55、列 74〜80）。ほかの区画も同じとみなす（仮）
SEC = {0: (280, -28, 56, -12, 72), 2: (200, -56, 112, -72, 96), 4: (200, -60, 120, -56, 80), 6: (200, -60, 120, -8, 32), 8: (200, -60, 120, -8, 48),
       10: (200, -60, 120, -8, 32), 12: (120, -24, 64, -8, 16), 14: (1400, -56, 128, -24, 128), 16: (300, -8, 32, -8, 32)}
out = {}
for key, scene in (('out', 2), ('inn', 3)):
    A = np.load(os.path.join(sc, 'scene_%02d_attr.npy' % scene))
    H, W = A.shape
    secs = []
    if key == 'out':
        A = A.copy()
        for i, o in enumerate(objs_all[str(scene)]):
            if o[0] != 0x00:
                continue
            hp, bx, bw, by, bh = SEC[o[3]]
            x0, x1, y0, y1 = o[1] + bx, o[1] + bx + bw, o[2] + by - 16, o[2] + by + bh + 16
            cells = []
            for r in range(max(0, y0 // 16), min(H, (y1 + 15) // 16)):
                for c in range(max(0, x0 // 16), min(W, (x1 + 15) // 16)):
                    if A[r, c] and x0 <= c * 16 + 8 < x1 and y0 <= r * 16 + 8 < y1:
                        cells.append([c * 16, r * 16, int(A[r, c])]); A[r, c] = 0
            secs.append(dict(i=i, x=o[1], y=o[2], sub=o[3], hp=hp, box=[o[1] + bx, o[2] + by, o[1] + bx + bw, o[2] + by + bh], cells=cells))
    out[key] = dict(W=W * 16, H=H * 16, rects=rects_of(A), objs=objs_all[str(scene)], secs=secs)
    print(key, 'rects', len(out[key]['rects']), 'objs', len(out[key]['objs']))
dump = lambda o: json.dumps(o, separators=(',', ':'))
txt = ("// ステージ3（アーク・ノバ）のデータ。tools/make_stage3.py が作る。手で直さない。\n"
       "// out：艦の外（原作の場面 2）、inn：艦内（場面 3）。rects：当たり [x0, y0, x1, y1, すり抜け, 左の上面, 右の上面]（マップの px、左上原点。坂だけ 7 個）。\n"
       "// objs：原作の配置表 [種類, x, y, 副番号]（マップの px）。secs：壊せる区画（box は当たり、cells は壊れると消える当たりのマス [x, y, 値]）\n"
       "const STAGE3 = %s;\n"
       "if (typeof module !== 'undefined') module.exports = { STAGE3 };\n") % dump(out)
# 原作から取り出したデータなので、assets/original/ の中に置く（src/ には写さない）
open(os.path.join(root, 'assets', 'original', 'stage3data.js'), 'w', encoding='utf-8').write(txt)
