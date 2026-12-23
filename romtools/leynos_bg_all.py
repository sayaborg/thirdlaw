# レイノス（MD）：面の地図の絵を 1 枚に描く（全部の面）。タイルは状態ファイルの VRAM、色はプレイ中の RAM（$FFF980〜。画面に出る色）から。
# 使い方：python3 leynos_bg_all.py <地図の名前（1, 2, 4a …）> <状態ファイル> <出力 png> [カメラの横 縦]。カメラの横・縦：RAM の色が画面と違う場面（7b。色の写しは前の場面のまま）で、そこへ飛んで行き、画面の点から色を決める。出力は assets/original/bg/ の中だけに置く。
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from mdgfx import parse, tile
import leynos_maps_all as MA
# 遊んでいる間の色の表は $FFF980〜（画面に出る色）。$FFFA80〜 は暗転から明ける時の目標の表で、6b では 2 つがずれている（検証 409.1。プ＋実。〔訂正 試作 448〕前は $FFFA80〜 を読み、6b の建物が赤紫だった）
def ram_pal(e):
    a = np.frombuffer(e.ram()[16711680], np.uint8); m = np.empty_like(a); m[0::2] = a[1::2]; m[1::2] = a[0::2]; out = []
    for i in range(64):
        w = int(m[0xf980 + 2 * i]) << 8 | int(m[0xf981 + 2 * i]); out.append((((w >> 1) & 7) * 36, ((w >> 5) & 7) * 36, ((w >> 9) & 7) * 36))
    return out
def screen_pal(e, M, at, pal):   # 画面の色：地図の絵の点（色の番号）ごとに、実機の画面でいちばん多い色
    from collections import Counter, defaultdict
    votes = defaultdict(Counter); num = lambda b: b[1] << 8 | b[0]
    for f in range(600):
        a = bytes(e.ram()[16711680]); cx, cy = num(a[0xF096:0xF098]), num(a[0xF098:0xF09A]); e.data.memory.assign(0xFFB044, '|u1', 16)
        e.step(['RIGHT' if cx < at[0] else 'LEFT', 'DOWN' if cy < at[1] else 'UP'] + (['B'] if f % 60 < 30 else []))
        if f < 200 or f % 20: continue
        a = bytes(e.ram()[16711680]); cx, cy = num(a[0xF096:0xF098]), num(a[0xF098:0xF09A]); s = np.array(e.img().convert('RGB')); q = index_map(M, parse(e.save()))
        s = (s[16:160, 16:304].astype(int) // 32) @ [64, 8, 1]; best = None
        for dy in range(-6, 7):   # 送りの値と画面は数 px ずれる（1〜2 f 前の値で描かれる）ので、色の番号ごとに色がいちばんそろうずれを探す
            for dx in range(-6, 7):
                v = q[cy + 16 + dy:cy + 160 + dy, cx + 16 + dx:cx + 304 + dx]
                if v.shape != s.shape: continue
                t = np.bincount((v.astype(int) * 512 + s).ravel(), minlength=64 * 512).reshape(64, 512); t[0] = 0; n = t.max(1).sum() / max(1, t.sum())
                if best is None or n > best[0]: best = (n, t)
        if best and best[0] > 0.6:
            for k, c in zip(*np.nonzero(best[1])): votes[int(k)][(int(c) // 64 * 36, int(c) // 8 % 8 * 36, int(c) % 8 * 36)] += int(best[1][k, c])
    for k, c in votes.items(): pal[k] = c.most_common(1)[0][0]
    print('画面から決めた色', {k: (c.most_common(1)[0][0], round(c.most_common(1)[0][1] / sum(c.values()), 2)) for k, c in sorted(votes.items())}); return pal
def index_map(M, P, swap=True):
    B = M['addr']['blocks']; q = np.zeros((M['rows'] * 16, M['cols'] * 16), np.uint8)
    for r in range(M['rows']):
        for c in range(M['cols']):
            b = M['block'][r][c]
            for k in range(4 if b else 0):
                w = MA.W(B + b * 8 + k * 2); t = tile(P, w & 0x7ff, swap)
                if w & 0x800: t = t[:, ::-1]
                if w & 0x1000: t = t[::-1]
                y = r * 16 + (k // 2) * 8; x = c * 16 + (k % 2) * 8; q[y:y + 8, x:x + 8] = np.where(t > 0, ((w >> 13) & 3) * 16 + t, 0)
    return q
def draw(name, state_bytes, e, out, swap=True, at=None):
    h, hs = MA.HDR[name]; M = MA.stage_map(h, hs); P = parse(state_bytes)
    e.load(state_bytes); e.run(1); pal = np.array(ram_pal(e), np.uint8)
    if at: pal = screen_pal(e, M, at, pal)
    q = index_map(M, P, swap); img = np.zeros(q.shape + (4,), np.uint8); img[..., :3] = pal[q]; img[..., 3] = np.where(q > 0, 255, 0); img[q == 0] = 0
    Image.fromarray(img).save(out); return M
if __name__ == '__main__':
    from emu import Emu
    e = Emu('l'); draw(sys.argv[1], open(sys.argv[2], 'rb').read(), e, sys.argv[3], at=[int(v) for v in sys.argv[4:6]] or None)
