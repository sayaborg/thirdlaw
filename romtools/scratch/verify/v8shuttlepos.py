# ヴァルケン場面 8 のシャトルの絵が、実機の画面のどこにあるか（検証 481 章）。取り出した絵（stitch_shuttle.png。208×432）を画面に重ね、差がいちばん小さい所を探して、砲（$82:BAC4）の位置からのずれで出す
# 使い方：python3 romtools/scratch/verify/v8shuttlepos.py
import sys, os, struct, numpy as np; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); from emu import Emu; from PIL import Image
im = np.array(Image.open('assets/original/sprites/scene8/stitch_shuttle.png').convert('RGBA')).astype(int); e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc08_play.bin', 'rb').read()); W = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v)
for f in range(501):
    W(0x14D4, 256); W(0x14FE, 256); e.step(['UP', 'RIGHT'] if f < 250 else ['DOWN', 'LEFT'])
    if f % 100: continue
    r = bytes(e.ram()[0x7E0000]); g = lambda a: struct.unpack_from('<h', r, a)[0]; G = [(g(b + 0x22), g(b + 0x26)) for b in range(0x1578, 0x17F6, 0x3A) if g(b) & 0xFFFF == 0xBAC4]
    if len(G) < 2: continue
    gx, gy = min(G, key=lambda p: p[1]); s = np.array(e.em.get_screen())[:, :, :3].astype(int); B = []
    for ox in range(gx - 116, gx - 92):
        for oy in range(gy - 110, gy - 60):   # 絵の左上の画面の位置。上の砲は絵の上から 88 px のあたり
            x0, y0, x1, y1 = max(0, ox), max(40, oy), min(256, ox + 208), min(200, oy + 432)
            if x1 - x0 < 40 or y1 - y0 < 40: continue
            q = im[y0 - oy:y1 - oy:2, x0 - ox:x1 - ox:2]; k = q[:, :, 3] > 0; d = np.abs(s[y0:y1:2, x0:x1:2] - q[:, :, :3]).sum(2)[k]; B.append((round(float(np.mean(d > 60)), 3), ox - gx, oy - gy))
    print('f', f, 'カメラ', g(0x19CC), g(0x19CE), '上の砲から絵の左上まで（差の割合, 横, 縦）', sorted(B)[:2])
