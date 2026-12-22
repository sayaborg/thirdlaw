# レイノス：取り出した地図（stage*_map.json）と地図の絵（leynos_s*_fg.png）を、実機の主記憶の表と画面で確かめる（検証 318 章）
#  画面の列（22 列）×行（14 行）の地形の種類を、原作の引き方（$19D0：$F11A が正なら $B716 の表、0 なら $FF6000 の窓）で読み、地図の同じ所と比べる
#  絵は、画面の絵と地図の絵の不透明な所の色が合う割合を、ずれ −24〜24 px（8 px おき）で見て、いちばん合うずれを出す
# 使い方：python3 romtools/scratch/verify/lymapcheck.py 状態の名前 面の名前 [進める f 数] [押すキー,…]
import sys, json, os; sys.path[:0] = ['romtools']
from emu import Emu
import numpy as np
from PIL import Image
D = 'assets/original/'; st, nm = sys.argv[1:3]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 60; key = sys.argv[4].split(',') if len(sys.argv) > 4 else []
M = json.load(open(D + 'romdata/leynos/stage%s_map.json' % nm)); A = np.array(M['attr']); R, C = A.shape
A = A[::-1] if M['mode'] == 0 else A   # 持ち方 0 は下の行から（検証 317 章）
e = Emu('l'); e.load(open(D + 'romdata/states/leynos/%s.bin' % st, 'rb').read())
def ram():
    b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return b
for f in range(N): e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); e.step(key)
b = ram(); w = lambda a: int.from_bytes(b[a:a + 2], 'big', signed=True)
cx, cy, md = w(0xF096), w(0xF098), w(0xF11A); base = int.from_bytes(b[0xB716:0xB71A], 'big') & 0xFFFF
def cell(r, c): return b[(base + r * 32 + (c & 31)) & 0xFFFF] if md > 0 else b[0x6000 + ((r - w(0xF116)) & 31) * 32 + (c & 31)]
res = {}
for dr in (-1, 0, 1):
    for dc in (-1, 0, 1):
        ok = n = 0
        for r in range(cy // 16, cy // 16 + 14):
            for c in range(cx // 16, cx // 16 + 21):
                if 0 <= r + dr < R and 0 <= c + dc < C and 0 <= r: n += 1; ok += cell(r, c) == A[r + dr, c + dc]
        res[(dr, dc)] = (ok, n)
best = max(res, key=lambda k: res[k][0] / max(1, res[k][1])); bad = [(r, c, '%02X' % cell(r, c), '%02X' % A[r, c]) for r in range(max(0, cy // 16), min(R, cy // 16 + 14)) for c in range(max(0, cx // 16), min(C, cx // 16 + 21)) if cell(r, c) != A[r, c]]
print(st, nm, '持ち方', M['mode'], '$F11A', md, 'カメラ', cx, cy, '表と合う', res[(0, 0)], 'いちばん', best, res[best], '違い', bad[:8])
p = D + 'bg/leynos_s%s_fg.png' % nm
if os.path.exists(p):
    g = np.array(Image.open(p).convert('RGBA')).astype(int); s = np.array(e.em.get_screen()).astype(int)[:, :, :3]; H, Wd = g.shape[:2]; out = []
    for flip in ((0, 1) if M['mode'] == 0 else (0,)):
        G = g
        if flip: G = g.reshape(R, 16, Wd, 4)[::-1].reshape(H, Wd, 4)
        for dy in range(-24, 25, 8):
            for dx in range(-24, 25, 8):
                y0, x0 = cy + dy, cx + dx; ys = max(0, -y0); xs = max(0, -x0); ye = min(170, H - y0); xe = min(s.shape[1], Wd - x0)
                if ye <= ys or xe <= xs: continue
                a = G[y0 + ys:y0 + ye, x0 + xs:x0 + xe]; q = s[ys:ye, xs:xe]; o = a[:, :, 3] > 0
                if o.sum() > 500: out.append((round(float((np.abs(a[:, :, :3] - q).max(2) < 24)[o].mean()), 3), dx, dy, '段を逆' if flip else '', int(o.sum())))
    out.sort(reverse=True); print('   絵', s.shape, '合う割合・ずれ横・縦', out[:2], '今のまま', [t for t in out if t[1:3] == (0, 0)])
