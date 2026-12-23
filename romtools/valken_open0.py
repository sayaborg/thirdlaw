#!/usr/bin/env python3
"""ヴァルケン場面 0 の始まり（戦艦の突入。試作 465）の絵 3 つを、状態 st_s0_open.bin（場面 0 の 1 f）から進めて取り出す：
  bg/valken_far_00s.png  宇宙の星（スプライト。画面に止まっている）、frames/s1ship.png  戦艦（奥の面 BG2。横 16〜400、縦は −8 から）、frames/s1mate.png  先に出る味方の機体（スプライト）
  （場面 12 の始まりの、傷ついた艦は romtools/valken_open12.py）
  python3 -W ignore romtools/valken_open0.py   → 戦艦と味方は art.json の vx_s1ship・vx_s1mate へも入れる（星は tools/make_valken_scenes.py が入れる）。原作のもの。assets/original/ の外へは出さない"""
import sys, json, io, base64; sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from emu import Emu
from snesgfx import parse2, render2
from bg import bgmap
D = 'assets/original/'; e = Emu('v'); e.load(open(D + 'romdata/states/st_s0_open.bin', 'rb').read()); got = {}
for i in range(900):
    e.step(['Y'] if i % 20 < 4 and i < 330 else []); m = bytes(e.ram()[0x7E0000]); c = m[0x19C2] | m[0x19C3] << 8
    if c in (25, 372, 479) and c not in got: got[c] = e.save()
    if len(got) == 3: break
crop = lambda a: a[slice(*(lambda q: (q.min(), q.max() + 1))(np.nonzero(a[..., 3].any(1))[0])), slice(*(lambda q: (q.min(), q.max() + 1))(np.nonzero(a[..., 3].any(0))[0]))]
star = render2(parse2(got[25]), 3, 0x4000, sel=lambda o: o['pri'] == 2 and o['name'] == 462); print('星', int((star[..., 3] > 0).sum()), 'px')
bg = bgmap(got[479], 1)[0]; ship = np.roll(bg, 8, 0)[:136, 16:408]; print('戦艦', ship.shape)
mate = crop(render2(parse2(got[372]), 3, 0x4000, sel=lambda o: o['pri'] == 2 and o['size'] == 32 and o['name'] < 16)); print('味方', mate.shape)
png = lambda a, p: Image.fromarray(a).save(D + p, 'PNG')
png(star, 'bg/valken_far_00s.png'); png(ship, 'frames/s1ship.png'); png(mate, 'frames/s1mate.png'); art = json.load(open(D + 'art.json'))
for k, a in (('s1ship', ship), ('s1mate', mate)): o = io.BytesIO(); Image.fromarray(a).save(o, 'PNG', optimize=True); art['vx_' + k] = 'data:image/png;base64,' + base64.b64encode(o.getvalue()).decode()
json.dump(art, open(D + 'art.json', 'w'))
