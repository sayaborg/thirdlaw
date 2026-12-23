"""ヴァルケン ステージ1 の奥の景色（BG2）を右へ延ばす：前の絵 bg2（romtools を作る前に画面から集めた 271×456 px）は、最後の敵の所（面の右の端）で右の 70 px が足りなかった。
奥の地図は 512×256 px の面へ少しずつ読みこまれる（縦は 256 px で 1 周）ので、最後の敵の状態の始め（上の半分）と、200 f 後（床まで下りた時。下の半分）の 2 回に分けて取る。
使い方: python3 romtools/valken_far1.py → assets/original/bg/valken_far_00.png（左上が面の送り 0・0）"""
import base64, io, json, os
import numpy as np
from PIL import Image
import emu
from bg import bgmap

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original')
W, H, AT, X0 = 344, 461, (14, 5), 264   # 取れる幅、前の絵の下の端、前の絵の左上、ここから右を新しく取る
SKY, FLOOR = 32, 424                    # 上の空と下の床は、横に同じ色（面の左の列を延ばす）

def main():
    e = emu.Emu('v'); e.load(open(os.path.join(ROOT, 'romdata/states/st_boss_real.bin'), 'rb').read())
    up = bgmap(e.save(), 1)[0]; e.run(200); low = bgmap(e.save(), 1)[0]
    p = os.path.join(ROOT, 'bg/valken_far_00.png'); art = json.load(open(os.path.join(ROOT, 'art.json')))
    old = np.array(Image.open(io.BytesIO(base64.b64decode(art['bg2'].split(',')[1]))).convert('RGBA')) if not os.path.exists(p) else None
    if old is None: old = np.array(Image.open(p).convert('RGBA'))[AT[1]:, AT[0]:AT[0] + 271]
    im = np.zeros((H, W, 4), np.uint8); im[:256, X0:] = up[:256, X0:W]; im[256:FLOOR, X0:] = low[:FLOOR - 256, X0:W]
    part = im[AT[1]:AT[1] + old.shape[0], AT[0]:AT[0] + old.shape[1]]; on = old[:, :, 3] > 0; part[on] = old[on]
    im[:SKY, X0 - 9:] = im[SKY - 1, 200]; im[FLOOR:, X0 - 9:] = im[FLOOR:, X0 - 20][:, None]; im[:AT[1]] = im[AT[1], 200]
    for y in range(H):   # 左右の欠け（左 14 px は面の左の端の外、右 8 px は読みこまれる前）は、その行の端の色
        k = np.flatnonzero(im[y, :, 3]); im[y, :k[0]] = im[y, k[0]]; im[y, k[-1]:] = im[y, k[-1]]
    print('抜け', int((im[:, :, 3] == 0).sum())); Image.fromarray(im).save(p)

if __name__ == '__main__': main()
