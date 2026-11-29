# レイノス（MD）：面の地図の絵を 1 枚に描く（全部の面）。タイルは状態ファイルの VRAM、色はプレイ中の RAM（$FFFA80〜）から。
# 使い方：python3 leynos_bg_all.py <地図の名前（1, 2, 4a …）> <状態ファイル> <出力 png>。出力は assets/original/bg/ の中だけに置く。
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from mdgfx import parse, tile
import leynos_maps_all as MA
def ram_pal(e):
    a = np.frombuffer(e.ram()[16711680], np.uint8); m = np.empty_like(a); m[0::2] = a[1::2]; m[1::2] = a[0::2]; out = []
    for i in range(64):
        w = int(m[0xfa80 + 2 * i]) << 8 | int(m[0xfa81 + 2 * i]); out.append((((w >> 1) & 7) * 36, ((w >> 5) & 7) * 36, ((w >> 9) & 7) * 36))
    return out
def draw(name, state_bytes, e, out, swap=True):
    h, hs = MA.HDR[name]; M = MA.stage_map(h, hs); P = parse(state_bytes); B = M['addr']['blocks']
    e.load(state_bytes); e.run(1); pal = np.array(ram_pal(e), np.uint8)
    img = np.zeros((M['rows'] * 16, M['cols'] * 16, 4), np.uint8)
    for r in range(M['rows']):
        for c in range(M['cols']):
            b = M['block'][r][c]
            if not b: continue
            for k in range(4):
                w = MA.W(B + b * 8 + k * 2); t = tile(P, w & 0x7ff, swap)
                if w & 0x800: t = t[:, ::-1]
                if w & 0x1000: t = t[::-1]
                p = (w >> 13) & 3; y = r * 16 + (k // 2) * 8; x = c * 16 + (k % 2) * 8
                m = t > 0; px = img[y:y + 8, x:x + 8]; px[m, :3] = pal[p * 16 + t[m]]; px[m, 3] = 255
    Image.fromarray(img).save(out); return M
if __name__ == '__main__':
    from emu import Emu
    e = Emu('l'); draw(sys.argv[1], open(sys.argv[2], 'rb').read(), e, sys.argv[3])
