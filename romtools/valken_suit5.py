"""ヴァルケン場面 5・6 の敵の機体（同じ機体。$82:D348・$82:D3B9）の絵：実機の OBJ の並びから、敵の色の組で描いた駒だけを描く（検証 394 章。試作 433）。
色の組は、出す表 $83:BB47（場面 5：1・0・0）・$83:BB6D（場面 6：1）の 2 つ目の語。1 が橙（OBJ の色 5）、0 が灰色（OBJ の色 4）。絵は同じなので、色だけ替えて両方を作る。
どちらも自機の右にいる所なので左向き（実の印 ＋0E ＝ 0x4000）。
使い方：python3 -W ignore romtools/valken_suit5.py → sprites/shots/v5suit1.png・v5suit0.png（飛ぶ姿。物の位置をまん中の 1 px 上に置いた 80×80 px。src/page.html の wordPut）、scene6/suit_1.png（立つ姿）。そのあと tools/add_vscene_art.py"""
import os, struct
from PIL import Image
from emu import Emu
from snesgfx import parse2, render2
from valken_shots import ROOT
def suit(st, wait, pal, use, obj=None):
    """wait f 目の画面で、色 pal の駒だけの機体を、色 use で描く。obj：物の枠の番地（あれば、その位置を中心に 80×80 px で切る）"""
    e.load(open(os.path.join(ROOT, 'romdata', 'states', st + '.bin'), 'rb').read()); [e.step() for _ in range(wait + 1)]; P = parse2(e.save()); cg = list(P['cg']); cg[128 + 16 * pal:144 + 16 * pal] = P['cg'][128 + 16 * use:144 + 16 * use]
    im = Image.fromarray(render2(dict(P, cg=cg), 3, 0x4000, sel=lambda o: o['pal'] == pal and o['hf'] == 1))
    if not obj: return im.crop(im.getbbox())
    x, y = struct.unpack_from('<h', e.ram()[0x7E0000], obj + 0x22)[0], struct.unpack_from('<h', e.ram()[0x7E0000], obj + 0x26)[0]; return im.crop((x - 40, y - 39, x + 40, y + 41))
e = Emu('v')
for out, a in (('shots/v5suit1', ('st_s5_play', 180, 4, 5, 0x15B2)), ('shots/v5suit0', ('st_s5_play', 180, 4, 4, 0x15B2)), ('scene6/suit_1', ('st_s6_late', 0, 5, 5))):
    im = suit(*a); im.save(os.path.join(ROOT, 'sprites', out + '.png')); print(out, im.size, im.getbbox())
