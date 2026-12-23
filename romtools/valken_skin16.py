#!/usr/bin/env python3
"""ヴァルケン場面 16 の、色の組が替わったあとの絵（検証 389 章の台本 $83:F525 の行 $84:F876 → 色の台本 $83:F9F1・FA31・FA6D・FA85。試作 559。実）。
原作は、画面の色 1 つずつを、1 f（ember は 2 f）に 1 段（32 段階の 1）ずつ、次の組の色へ寄せる。その行き先の 3 組を、実機の色が落ち着いた時から取る：
  flash：景色と物が白、手前の足場と自機が黒　fire：赤く燃える色　ember：fire のうち、色の組 2〜4 の景色だけ暗い赤
書く物：assets/original/bg/valken_skin_<組>_map.png（地図の絵 vs16 の替え）・_far.png（奥の絵 far_v16 の替え）と、romdata/valken_skin16.json（main ＝ 替わる前と、3 組の 256 色。物の絵の替えは tools/add_vscene_art.py が作る）
使い方：python3 -W ignore romtools/valken_skin16.py → python3 tools/add_vscene_art.py"""
import os, sys, json, struct
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools')]
import numpy as np
from PIL import Image
from emu import Emu
from maprender import render
from snesgfx import parse2, rgb555
from valken_far import seen
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original')
AT = {1772: 'main', 1815: 'flash', 1848: 'fire', 1899: 'ember'}   # 場面の時計 $19C2 → 色が落ち着いた組
if __name__ == '__main__':
    e = Emu('v'); e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc16_play.bin'), 'rb').read()); raw = np.load(os.path.join(ROOT, 'romdata', 'scenes', 'scene_10_raw.npy')); cols = {}; ink = {}
    while len(cols) < len(AT):
        for a, v in ((0x14D4, 256), (0x14F0, 90)): e.data.memory.assign(0x7E0000 + a, '<u2', v)   # 耐久を保ち、落ちない高さに置く
        e.step([]); r = e.ram()[0x7E0000]; name = AT.get(struct.unpack_from('<H', bytes(r), 0x19C2)[0])
        if not name or name in cols: continue
        st = e.save(); cols[name] = [[int(v) for v in rgb555(c)] for c in parse2(st)['cg']]; m = np.array(render(st, raw)); img, _, _, _, bs = seen(e, r); f = np.roll(img, -((bs[0][2] + 32768) % 65536 - 32768) - 1, 0)[:224, :512].copy()
        if name == 'main':
            was = np.array(Image.open(os.path.join(ROOT, 'romdata', 'scenes', 'scene_10.png')).convert('RGB')), np.array(Image.open(os.path.join(ROOT, 'bg', 'valken_far_16.png')).convert('RGBA'))
            for n, a, b in (('地図', m, was[0]), ('奥', f, was[1])): q = a[..., 3] > 0; print(n, '今の絵と同じ点の割合 %.4f' % (a[q][:, :3] == b[q][:, :3]).all(-1).mean(), a.shape, b.shape)
            continue
        out = was[1].copy(); q = f[..., 3] > 0; out[q] = f[q]   # 奥の、点の無い所（一様な空の色）は替わらない（色 0 は替えない組）
        for n, a in (('map', m), ('far', out)): p = os.path.join(ROOT, 'bg', 'valken_skin_%s_%s.png' % (name, n)); Image.fromarray(a).save(p, optimize=True); print(p, os.path.getsize(p), 'B')
    json.dump(cols, open(os.path.join(ROOT, 'romdata', 'valken_skin16.json'), 'w'))
