"""レイノスの会話の、話し手の顔の絵を ROM から取り出す（試作 551）
  python3 romtools/leynos_faces.py  → assets/original/sprites/faces/l_<話し手の番号>.png
  番号は文の頁の頭の 1 バイト（解析 04）で、絵の番号はそれより 1 小さい（$1556A が 1 引いて $FFDA26 に置く。0 は装備の窓の印で、顔は無い）。絵は 4×4 駒 ＝ 32×32 px、1 枚 512 バイト：絵の番号 0〜15 は $3D90C の指す所、16〜30 は $3D910 の指す所の、それぞれ 2 バイト後から（$15016〜$1504C）。
  絵の番号 31 は絵が無い（語り）。色は 2 組（$153B6 から 16 色ずつ）で、どちらかは番号で引く表 $15396。プ＋実（面の始めの会話の画面と、1〜8 面で同じ顔）。"""
import json, os, struct
from PIL import Image
from emu import ROM
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original')
rom = open(ROM['l'], 'rb').read(); long = lambda a: struct.unpack_from('>I', rom, a)[0]
def face(speaker):
    n = speaker - 1; o = long(0x3D90C if n < 16 else 0x3D910) + 2 + n % 16 * 512; C = [tuple((v >> s & 7) * 255 // 7 for s in (1, 5, 9)) for v in struct.unpack_from('>16H', rom, 0x153B6 + 32 * rom[0x15396 + n])]
    im = Image.new('RGBA', (32, 32))
    for i in range(1024):
        t, k = divmod(i, 64); b = rom[o + i // 2]; c = b & 15 if i & 1 else b >> 4
        if c: im.putpixel((t % 4 * 8 + k % 8, t // 4 * 8 + k // 8), (*C[c], 255))
    return im
if __name__ == '__main__':
    dst = os.path.join(ROOT, 'sprites', 'faces'); os.makedirs(dst, exist_ok=True)
    ids = sorted({p['speaker'] for q in json.load(open(os.path.join(ROOT, 'text', 'leynos_dialog.json'), encoding='utf-8')).values() for p in q if p.get('speaker') and p['speaker'] <= 31})
    for n in ids: face(n).save(os.path.join(dst, 'l_%d.png' % n))
    print('顔', len(ids), '枚：', *ids)
