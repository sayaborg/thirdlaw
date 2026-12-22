# レイノス 4c（縦の通路）の地図の上下を確かめる（検証 317 章）
#  地図の持ち方 0（行ごと）は、世界の行 r ＝ 記録の行 rows−1−r。1) 実機の主記憶 $FF6000 の表 2) 置く物が壁に付くか 3) 自機が立つ所、で見る
# 使い方：python3 romtools/scratch/verify/ly4cflip.py [進める f 数] [絵の名前] f 数 1 で始めの画面の照合（動いたあとは、まだ読みこまれていない行が混じる）
import sys, json; sys.path[:0] = ['romtools']
from emu import Emu
D = 'assets/original/romdata/'; A = json.load(open(D + 'leynos/stage4c_map.json'))['attr']; R = len(A)
P = json.load(open(D + 'leynos/placed.json'))['4c']
for nm, f in (('そのまま', lambda r: A[r]), ('上下逆', lambda r: A[R - 1 - r])):
    solid = lambda x, y: 0 <= y // 16 < R and 0 <= x // 16 < 32 and f(y // 16)[x // 16] & 127 > 0
    inn = sum(solid(p[0], p[1]) for p in P); near = sum(any(solid(p[0] + dx, p[1] + dy) for dx, dy in ((-20, 0), (20, 0), (0, -20), (0, 20))) and not solid(p[0], p[1]) for p in P)
    print(nm, '置く物', len(P), '壁の中', inn, '空きにいて 20 px 以内に壁', near)
e = Emu('l'); e.load(open(D + 'states/leynos/st_scene4c.bin', 'rb').read())
def ram():
    b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return b
w = lambda b, a: int.from_bytes(b[a:a + 2], 'big', signed=True)
N = int(sys.argv[1]) if len(sys.argv) > 1 else 600
for k in range(N):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); e.step(['RIGHT'] if k % 200 < 100 else ['LEFT'])
    if k % max(1, N // 12) == 0:
        b = ram(); print(k, '仕事 %04X%04X' % (w(b, 0x8000) & 65535, w(b, 0x8002) & 65535), 'カメラ', w(b, 0xF096), w(b, 0xF098), '自機', w(b, 0xB03C), w(b, 0xB038), '処理 %04X' % (w(b, 0xB030) & 65535))
b = ram(); cy = w(b, 0xF098)
for nm, f in (('そのまま', lambda r: A[r]), ('上下逆', lambda r: A[R - 1 - r])):
    rs = range(cy // 16 + 1, cy // 16 + 13); print(nm, sum((b[0x6000 + ((r - 208) & 31) * 32 + c] & 127 > 0) == (f(r)[c] & 127 > 0) for r in rs for c in range(32)), '/', 12 * 32)
if len(sys.argv) > 2:
    from PIL import Image; Image.fromarray(e.em.get_screen()).resize((640, 448)).save(sys.argv[2])
