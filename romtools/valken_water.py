"""ヴァルケン場面 10 の滝と水たまり（試作 526。実）：原作は色の組 2 の 5 色（10〜14）を 3 f ごとに回して、水が流れるように見せる。4 通りで元に戻る（12 f で 1 回り）。
  python3 -W ignore romtools/valken_water.py   → assets/original/bg/valken_run_10_<0〜3>.png（地図の絵と同じ大きさ。水の点だけ色があり、ほかは透明）
水の点は、4 通りの絵で色の変わる点。地図の絵（vs10）の上に、今の 1 枚を重ねる（tools/make_valken_scenes.py の RUN）"""
import os, sys
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools'))
import numpy as np
from PIL import Image
from emu import Emu
from maprender import render
D = 'assets/original/'; N, EVERY = 4, 3
if __name__ == '__main__':
    raw = np.load(D + 'romdata/scenes/scene_0a_raw.npy'); e = Emu('v'); e.load(open(D + 'romdata/states/st_sc10_play.bin', 'rb').read()); P = []
    for k in range(N + 1):
        P.append(np.array(render(e.save(), raw)))
        for _ in range(EVERY): e.step([])
    assert (P[0] == P[N]).all() and all((P[0] != p).any() for p in P[1:N])   # ちょうど 4 通りで元に戻る
    on = np.any([(p != P[0]).any(-1) for p in P], axis=0); pic = np.array(Image.open(D + 'romdata/scenes/scene_0a.png').convert('RGB'))
    print('水の点', on.sum(), '地図の絵が各コマと同じ割合', ['%.2f' % (P[k][on][:, :3] == pic[on]).all(-1).mean() for k in range(N)])
    for k in range(N):
        q = np.zeros((*on.shape, 4), np.uint8); q[on] = P[k][on]; q[on, 3] = 255; f = D + 'bg/valken_run_10_%d.png' % k; Image.fromarray(q).save(f, optimize=True); print(f, os.path.getsize(f), 'B')
