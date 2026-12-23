"""ヴァルケンの会話の、話し手の顔の絵を ROM から取り出す（$80:B5C6。検証 504 の残り。試作 551）
  python3 romtools/valken_faces.py  → assets/original/sprites/faces/v_<顔の番号>.png
  顔の番号は、そのまま絵の資源の番号（表 $87:8000、3 バイトずつ）で、色は番号で引く表 $81:9F56 の 16 色。絵は 4×6 駒 ＝ 32×48 px（DMA の表 $83:D68C と、置き方 $80:B63C〜）。"""
import os, re, struct, sys
from PIL import Image
from emu import ROM
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original')
rom = open(ROM['v'], 'rb').read(); at = lambda b, a: ((b & 0x7F) << 15) | (a & 0x7FFF); u16 = lambda o: struct.unpack_from('<H', rom, o)[0]
def unpack(n):
    """資源 n をほどく（$86:8323。顔に使う形 0 と形 2（$86:8357）だけ）。1 駒 32 バイト（4 プレーン）の並び"""
    o = at(0x87, 0x8000 + 3 * n); o = at(rom[o + 2], u16(o)); form = rom[o] & 15; size = u16(o + 1)   # 形ごとの処理は表 $81:A8C6
    if form == 0: return rom[o + 3:o + 3 + size]   # そのまま（$86:8963）
    assert form == 2, (hex(n), form); mode = rom[o + 3]; o += 4; cmap = None
    if mode & 0x80: cmap = [v for b in rom[o:o + 8] for v in (b >> 4, b & 15)]; o += 8
    run = mode & 0x7F; groups = rom[at(0x86, 0x840F) + run]; out = bytearray()
    while len(out) < size:
        t = bytearray()
        for _ in range(groups):
            flag = rom[o]; o += 1
            for k in range(8):
                if flag >> k & 1: t += rom[o:o + run]; o += run
                else: t += bytes(run)
        P = [t[0:8], t[16:24], t[8:16], t[24:32]]   # 仕事場 $0B・$1B・$13・$23 の順のプレーン 0〜3
        if cmap:
            Q = [bytearray(8) for _ in P]
            for y in range(8):
                for x in range(8):
                    c = cmap[sum((P[p][y] >> x & 1) << p for p in range(4))]
                    for p in range(4): Q[p][y] |= (c >> p & 1) << x
            P = Q
        out += b''.join(bytes((P[0][y], P[1][y])) for y in range(8)) + b''.join(bytes((P[2][y], P[3][y])) for y in range(8))
    return bytes(out)
def colors(n):
    o = at(0x81, 0x9F56)
    while u16(o) != n: o += 4
    p = at(0x81, u16(o + 2)); return [tuple((u16(p + 2 * i) >> s & 31) * 255 // 31 for s in (0, 5, 10)) for i in range(16)]
def face(n):
    d, C = unpack(n), colors(n); im = Image.new('RGBA', (32, 48))
    for t in range(24):
        for y in range(8):
            b = [d[t * 32 + 2 * y], d[t * 32 + 2 * y + 1], d[t * 32 + 16 + 2 * y], d[t * 32 + 17 + 2 * y]]
            for x in range(8):
                c = sum((b[p] >> (7 - x) & 1) << p for p in range(4))
                if c: im.putpixel((t % 4 * 8 + x, t // 4 * 8 + y), (*C[c], 255))
    return im
if __name__ == '__main__':
    dst = os.path.join(ROOT, 'sprites', 'faces'); os.makedirs(dst, exist_ok=True)
    ids = sorted(set(re.findall(r'［顔 ([0-9A-F]{2})］', open(os.path.join(ROOT, 'text', 'valken_dialog_85.tsv'), encoding='utf-8').read())))
    for k in ids: face(int(k, 16)).save(os.path.join(dst, 'v_%s.png' % k.lower()))
    print('顔', len(ids), '枚：', ' '.join(ids))
