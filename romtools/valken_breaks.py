#!/usr/bin/env python3
# ヴァルケンの、壊れた時に地図のますが書きかわる物（検証 371.1・407 章。試作 393・443）を ROM と実機の状態から取る。
#  書きかえの表はどれも同じ形（バンク $85、1 行 6 バイト：ますの番号・横・縦（物の中心から px）。処理 $82:F690 が 1 f に 1 行ずつ書く）で、引き方だけが種類で違う：
#   種類 00 壊せる区画（樽・エンジン・艦の外の区画・場面 11 の砲台）＝ $83:EE0C[副番号]、0A 固定砲台 ＝ $83:9332[副番号] の行の ＋6、2E 場面 7 の砲 ＝ $85:EE70
#  breaks.json：場面 → { rows: { '種類:副番号': [[ますの番号, 横, 縦], …] }, edge: 同じ形で、同時に走るもう 1 つ（区画がつながっていた壁の縁）, attr: { ますの番号: 当たりの値 }（表 $7F:1112）, pics: 絵のあるますの番号 }
#  frames/big/v<場面 2 桁>brk.png：書きかえ後のますの絵（16×16 を横に。並びは pics）。このあと tools/make_stage1.py・make_stage3.py・make_valken_scenes.py と tools/art_pick.py
# 使い方：python3 -W ignore romtools/valken_breaks.py
import json, sys; sys.path[:0] = ['romtools']
from PIL import Image
from emu import Emu, ROM
from blk import render_blocks
Z = open(ROM['v'], 'rb').read(); S = 'assets/original/romdata/'
w = lambda b, a: int.from_bytes(Z[(b & 127) * 0x8000 + (a & 0x7FFF):][:2], 'little'); sg = lambda v: v - 65536 if v > 32767 else v
TAB = {0x00: lambda sub: w(0x83, 0xEE0C + sub), 0x0A: lambda sub: w(0x83, w(0x83, 0x9332 + sub) + 6), 0x2E: lambda sub: 0xEE70}
STATE = {0: 'st_bot_4800', 2: 'st_s3_dome', 4: 'st_s4_at_1080_504', 7: 'st_sc07_play', 11: 'st_sc11_play'}   # その場面の、ますの絵と当たりの表が読みこまれている状態
def rows(a):
    L = []
    while w(0x85, a) < 0x8000: L.append([w(0x85, a), sg(w(0x85, a + 2)), sg(w(0x85, a + 4))]); a += 6
    return L
def edge(sub):   # 種類 00 の 2 つ目の書きかえ（＋0E の並び、表 $83:EDFA。1 つ 6 バイト：横・縦・書きかえの表、横が 0 なら終わり。$82:F619。検証 573.3）
    a = w(0x83, 0xEDFA + sub); L = []
    while a and w(0x83, a): L += [[n, x + sg(w(0x83, a)), y + sg(w(0x83, a + 2))] for n, x, y in rows(w(0x83, a + 4))]; a += 6
    return L
objs = json.load(open(S + 'scenes/objects.json')); out = {}; e = Emu('v')
for sc, st in STATE.items():
    R = {'%02X:%d' % (k, sub): rows(TAB[k](sub)) for k, sub in sorted({(o[0], o[3]) for o in objs[str(sc)] if o[0] in TAB})}
    E = {k: L for k, L in ((k, edge(int(k[3:]))) for k in R if k[:2] == '00') if L}
    e.load(open(S + 'states/%s.bin' % st, 'rb').read()); e.step([]); ram = e.ram(); m = bytes(ram[0x7E0000]); m = m if len(m) > 0x10000 else m + bytes(ram[0x7F0000])
    nums = sorted({r[0] for L in [*R.values(), *E.values()] for r in L}); pics = [n for n in nums if n]; B = render_blocks(e.save()); im = Image.new('RGBA', (16 * max(1, len(pics)), 16))
    for i, n in enumerate(pics): im.paste(Image.fromarray(B[n // 32 * 16:n // 32 * 16 + 16, n % 32 * 16:n % 32 * 16 + 16]), (i * 16, 0))
    im.save('assets/original/frames/big/v%02dbrk.png' % sc); out[sc] = {'rows': R, 'edge': E, 'attr': {n: m[0x11112 + n] for n in nums}, 'pics': pics}
    print(sc, 'ますの絵', len(pics), '当たりの値', sorted(set(out[sc]['attr'].values())), {k: len(v) for k, v in R.items()})
json.dump(out, open(S + 'scenes/breaks.json', 'w'))
