"""ステージ3 の隔壁（処理 $82:BF52）の下の端の 1 段（OBJ 0x102）の絵を、状態ファイルの VRAM から取り出す。
  python3 vwalltip.py   VRAM の中の 1 段の絵 0x100（frames の scene3/k40 の 1）を形で探し、同じ色の表で 0x102 を描いて frames/scene3/k40tip.png と frames/index.json に足す。"""
import gzip, json, os
import numpy as np
from PIL import Image
O = 'assets/original'; raw = open(O + '/romdata/states/st_s3_at_40.bin', 'rb').read(); raw = gzip.decompress(raw) if raw[:2] == b'\x1f\x8b' else raw
ix = json.load(open(O + '/frames/index.json')); f = ix['scene3/k40']['frames'][1]
ref = np.array(Image.open(O + '/frames/scene3/k40.png').convert('RGBA'))[f['y']:f['y'] + 16, f['x']:f['x'] + 16]
def tile(p):   # 4bpp の 8×8
    b = np.frombuffer(raw[p:p + 32], np.uint8); r = np.zeros((8, 8), int)
    for k, q in enumerate((0, 1, 16, 17)): r |= np.unpackbits(b[q:q + 16:2][:8, None], axis=1).astype(int) << k
    return r
obj = lambda p: np.block([[tile(p), tile(p + 32)], [tile(p + 512), tile(p + 544)]])   # 16×16（番号 n, n＋1, n＋16, n＋17）
def pal(p):    # 絵の番号と色が 1 対 1 なら色の表（番号の数が色の数より多い所は、1 バイトずれて読んだ所）
    a, d = obj(p), {}
    for i, c in zip(a.ravel(), ref.reshape(-1, 4)):
        if d.setdefault(int(i), tuple(c)) != tuple(c): return None
    return d if len(d) == len(set(map(tuple, ref.reshape(-1, 4)))) else None
p = next(p for p in range(0, len(raw) - 1200) if raw[p:p + 32] != bytes(32) and len(set(raw[p:p + 32])) > 3 and pal(p)); d = pal(p); d[0] = (0, 0, 0, 0)
t = obj(p + 64); miss = {int(i) for i in t.ravel()} - set(d)
w5 = lambda c: (int(c[0]) >> 3 | int(c[1]) >> 3 << 5 | int(c[2]) >> 3 << 10).to_bytes(2, 'little')   # 絵 0x100 に無い色は、色の表（16 色の行）を知っている色で探して引く
row = next(q for q in range(len(raw) - 32) if all(raw[q + 2 * i:q + 2 * i + 2] == w5(c) for i, c in d.items() if i))   # 同じ色を持つ行は続いて 2 つある。先の行の色が画面と合う
for i in miss: v = int.from_bytes(raw[row + 2 * i:row + 2 * i + 2], 'little'); d[i] = tuple((v >> k & 31) << 3 for k in (0, 5, 10)) + (255,)
print('VRAM の所', hex(p), '足した色', {i: d[i] for i in miss})
d2 = {i: tuple((int.from_bytes(raw[row + 32 + 2 * i:row + 34 + 2 * i], 'little') >> k & 31) << 3 for k in (0, 5, 10)) + (255,) if i else (0, 0, 0, 0) for i in d}   # 次の行（色の組 ＋1）：8 f ごとに行き来する（検証 396.2。試作 435）
Image.fromarray(np.hstack([np.array([[q[int(i)] for i in r] for r in t], np.uint8) for q in (d, d2)])).save(O + '/frames/scene3/k40tip.png')
ix['scene3/k40tip'] = {'size': [32, 16], 'frames': [{'x': 16 * k, 'y': 0, 'w': 16, 'h': 16, 'ax': 8, 'ay': 8, 'n': 1, 'tbl': ['2102'], 'one': True} for k in (0, 1)], 'seq': [0, 1]}; json.dump(ix, open(O + '/frames/index.json', 'w'))
