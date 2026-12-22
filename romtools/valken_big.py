#!/usr/bin/env python3
# ヴァルケン場面 16 の最後の大型の敵（種類 7E、処理 $82:FBF3）の絵を、実機の物の表（OAM）から、その物の位置のまわりで色の組 6 の駒だけを集めて描く。
#  assets/original/sprites/scene16/oam_FBF3.png（左向き、真ん中が物の位置）。このあと tools/add_vscene_art.py。使い方：python3 -W ignore romtools/valken_big.py
#  色：場面 16 は橋の手前から全部の色の組が赤い組に変わり（警報）、7E はその中でだけ出るので、その時の色のまま。
#  〔訂正 試作 411〕前の絵 inj_FBF3（ひな形を書きこんで撮った緑の装甲車。解析 53・54【推定】）は、近くを飛ぶ種類 78 の仲間の乗り物で、7E ではなかった
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
from snesgfx import parse2, obj_list, tile4, rgb555
from PIL import Image
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc16_play.bin', 'rb').read())
r = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
for f in range(661):
    W(0x14D4, 256); W(0x14EC, 200); W(0x14F0, 60)   # 自機は右上に浮かせておく（耐久も満タンのまま）
    for i in (0, 2, 4, 6): W(0x14E2 + i, 0)
    e.step([])
b = next(b for b in range(0x610, 0x1A00, 0x3A) if (r(b) & 65535) == 0xFBF3); X, Y = r(b + 0x22), r(b + 0x26); P = parse2(e.save()); im = Image.new('RGBA', (68, 66))
for q in reversed([q for q in obj_list(P, 3) if q['pal'] == 6 and abs(q['x'] - X) < 50 and abs(q['y'] - Y) < 40]):
    for ty in range(q['size'] // 8):
        for tx in range(q['size'] // 8):
            t = tile4(P['vram'], 0x8000 + (q['name'] + tx + 16 * ty) * 32)   # 右向き（左右反転）の駒を、左向きの絵に戻して置く
            for y in range(8):
                for x in range(8):
                    if t[y, x]: im.putpixel((34 - (q['x'] - X + q['size']) + tx * 8 + x, 33 + q['y'] + 1 - Y + ty * 8 + y), (*rgb555(P['cg'][128 + 96 + t[y, x]]), 255))
im.save('assets/original/sprites/scene16/oam_FBF3.png'); print(im.getbbox(), X, Y)
