#!/usr/bin/env python3
"""ヴァルケンの場面 7 の中ボス（種類 30）の絵を、部品ごとに取る（試作 600。検証は実機の画面と重ねて）。
描く処理 $82:B48B：手前の脚（置き場 $83:A5CC・語 $83:A64C）→ 後ろの噴射口（A5C0・A640：縦の速さで 3 枚）→ 体（A598・A618）→ 腕の付け根（A5C4・語 2920）→ 砲身（A67C・A658：9 向き）→ 奥の脚（手前の脚と同じ形で、色の組だけ 1 つ先）。
絵は右向き（語のまま）。出す所：assets/original/sprites/scene7/b30*.png と、部品の左上の置き場 b30.json（物の位置から。体・噴射口・腕は、体のずれ $83:A530〜 を足す前）"""
import json, os, struct, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emu import Emu, ROM
from PIL import Image
from valken_shots import one, parse2, ROOT
bank = lambda n: open(ROM['v'], 'rb').read()[n * 0x8000:(n + 1) * 0x8000]
rom = bank(3)
S = lambda a, n=1, r=rom: struct.unpack_from('<%dh' % n, r, a & 0x7FFF)
def words(at, tab, r=rom):
    """部品の並び（$82:82BB）：語・大きさの印（& 0xFF が 0 でなければ 32 px、0 なら 16 px。0x8000 で終わり）と、左上の置き場。r：表のあるバンク（ふつう $83）"""
    L = []; i = 0
    while True:
        v, f = (x & 0xFFFF for x in S(tab + 4 * i, 2, r)); L.append((v, 4 if f & 0xFF else 2, *S(at + 4 * i, 2, r))); i += 1
        if f & 0x8000: return L
def sheet(P, L, xor=0):
    x0, y0 = min(q[2] for q in L), min(q[3] for q in L); im = Image.new('RGBA', (max(q[2] + 8 * q[1] for q in L) - x0, max(q[3] + 8 * q[1] for q in L) - y0))
    for v, n, x, y in reversed(L): im.alpha_composite(one(P, v ^ xor, n), (x - x0, y - y0))
    return im, [x0, y0]
if __name__ == '__main__':
    e = Emu('v'); e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_sc07_boss.bin'), 'rb').read()); P = parse2(e.save())
    out = os.path.join(ROOT, 'sprites', 'scene7'); J = {}
    def put(name, q): q[0].save(os.path.join(out, name + '.png')); J[name] = q[1]; print(name, q[0].size, q[1])
    put('b30legn', sheet(P, words(0xA5CC, 0xA64C))); put('b30legf', sheet(P, words(0xA5CC, 0xA64C), 0x200)); put('b30body', sheet(P, words(0xA598, 0xA618)))
    def row(L): im = Image.new('RGBA', (16 * len(L), 16)); [im.paste(q, (16 * i, 0)) for i, q in enumerate(L)]; return im
    put('b30jet', (row([one(P, S(0xA640 + 4 * i)[0] & 0xFFFF) for i in range(3)]), list(S(0xA5C0, 2))))
    put('b30hub', (one(P, 0x2920), [20, 15]))
    put('b30gun', (row([one(P, S(0xA658 + 4 * i)[0] & 0xFFFF) for i in range(9)]), [S(0xA67C + 4 * i, 2) for i in range(9)])); json.dump(J, open(os.path.join(out, 'b30.json'), 'w'))
