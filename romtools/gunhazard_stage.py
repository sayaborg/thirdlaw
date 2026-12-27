#!/usr/bin/env python3
"""ガンハザード面 1-1 の敵・車・人の絵と、話し手の顔を、原作の画面から取る。
  python3 romtools/gunhazard_stage.py units   → assets/original/sprites/gunhazard/gh….png（コマを横に並べた 1 枚。左向き。物の位置が紙の決まった点に来る）
  python3 romtools/gunhazard_stage.py faces   → assets/original/sprites/faces/g_….png
このあと tools/add_gunhazard_art.py と tools/add_faces_art.py が art.json に入れる。
物の枠は $0E00 から 0x40 おき（+16 横・+1A 縦、画面の px）。絵の置き場は VRAM の $C000（バイト）。"""
import os
import sys

import numpy as np
from PIL import Image

from gunhazard import WRAM, Game
from gunhazard_map import ROUTE, guard, tap
from snesgfx import parse2, render2
from valken_shots import ROOT

VAN, FRIEND, ARK, FOE, BOX = 0x0E80, 0x0EC0, 0x0F40, 0x0F80, 0x1180   # 枠：トレーラー・レロス・アーク・緑の敵機・壊せる箱
SIZE = {'ghvan': 84, 'ghleros': 48, 'gharc': 80, 'ghfoe': 48, 'ghbox': 48}   # 紙の一辺（px）。物の位置がまん中
# [道の始めからのフレーム, 枠, 名前, 左右を返すか]。コマは並べた順
PICK = [(7032, VAN, 'ghvan', 0), (1980, FRIEND, 'ghleros', 0), (728, BOX, 'ghbox', 0),
        *((f, FOE, 'ghfoe', 1) for f in (4008, 4026, 4038, 4044, 4098, 4002)),                       # 立ち・歩き 3 枚・ダッシュ・着地
        *((f, ARK, 'gharc', 0) for f in (3000, 2994, 2964, 2988, 3546, 3570, 3624, 3684, 3996))]     # 立ち・歩き 3 枚・ダッシュ・上がる・飛ぶ 2 枚・向き替え


def units():
    g = Game(); g.start(0, '1-1'); e, F, out, full = g.e, 0, {}, [0]; want = {q[0] for q in PICK}
    for _, n, keys, _ in ROUTE['1-1']:
        for f in range(n):
            e.step(keys(f)); F += 1; guard(e, full)
            if F not in want: continue
            P, w = parse2(e.save()), e.ram()[WRAM]; im = Image.fromarray(render2(P, 3, 0x6000)); at = lambda a: int(np.frombuffer(w[a:a + 2], '<i2')[0])
            for q, slot, name, flip in PICK:
                if q != F: continue
                n2 = SIZE[name] // 2; x, y = at(slot + 0x16), at(slot + 0x1A); c = im.crop((x - n2, y - n2, x + n2, y + n2)); c.paste((0, 0, 0, 0), (0, n2 + 22, 2 * n2, 2 * n2))   # 足もとより下は岸壁の波の絵
                out[q, name] = c.transpose(Image.FLIP_LEFT_RIGHT) if flip else c
            if F >= max(want): break
    for name in SIZE: fr = [out[q, n] for q, _, n, _ in PICK if n == name]; o = Image.new('RGBA', (len(fr) * fr[0].width, fr[0].height)); [o.paste(q, (i * q.width, 0)) for i, q in enumerate(fr)]; o.save(os.path.join(ROOT, 'sprites', 'gunhazard', name + '.png')); print(name, len(fr), 'コマ', fr[0].size)


WHO = {'leros': 0, 'albert': 2, 'albert2': 10, 'president': 21, 'ark': 25, 'ark2': 35}   # 話し手 → その顔が出る頁（下の頁の数え方で）


def faces():
    """会話の窓の文字が 14 f 替わらなければ 1 頁と数え、A で送りながら右端まで歩く"""
    g = Game(); g.start(0, '1-1'); e, full, last, still, n = g.e, [0], None, 0, -1; done = None
    for f in range(5000):
        im = np.array(e.img())[:224, :256].astype(int); text = im[172:216, 52:230].max(2) > 200; q = im[172:216, 60:230]
        still = still + 1 if last is not None and (text == last).all() else 0; last = text
        if still == 14 and text.sum() > 30 and ((q[..., 0] < 24) & (q[..., 1] > 20) & (q[..., 1] < 64) & (q[..., 2] < 48)).mean() > .5 and (done is None or (text != done).any()):
            n += 1; done = text
            for name, k in WHO.items():
                if k == n: Image.fromarray(im[175:215, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', 'g_%s.png' % name)); print(name, f)
        w = e.ram()[WRAM]; ark = w[ARK + 4] == 0xCE or f > 4000 and w[ARK]
        go = [] if f <= 620 else ['LEFT'] + ['B'] * (f % 100 < 45) if ark else ['RIGHT'] + ['Y'] * (f % 60 < 30) + ['B'] * (f % 130 < 40)
        e.step((['A'] if still >= 14 and f % 6 < 2 else []) + go); guard(e, full)


if __name__ == '__main__': {'units': units, 'faces': faces}[sys.argv[1]]()
