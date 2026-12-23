"""ヴァルケン：地形のうち「物より手前に出る所」の型紙（検証 411 章）。面の絵の語のビット 13（優先の印）は 8×8 px ごとに付く。印つきの所は、優先 2 の物（自機とふつうの敵・弾）より手前に出る。
  python3 -W ignore romtools/valken_front.py   → assets/original/bg/valken_front_<場面 2 桁>.png（地図の絵と同じ大きさ。手前の所だけ不透明の 1 ビットの絵。物の後ろの形は地図の絵の側が決める）
ますの番号は scenes/scene_XX_raw.npy（地図の絵の元）、ますの中身の表は、その場面の状態ファイル。状態が絵と合うか（同じますから描いた絵の色が一致するか）を確かめてから書く。
 入れない場面：5・6・8（物がどれも優先 3 で、地形に隠れない）、15（合う状態ファイルが無い【未】）、17（相手の部品が優先 3。印は固い所にしか付かない）"""
import os, sys
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools'))
import numpy as np
from PIL import Image
from snesgfx import blocks
from blk import blocktable
from maprender import render
from pics import bits
D = 'assets/original/'
ST = {0: 'st_v2', 1: 'st_stage2_fly', 2: 'st_s3_landed', 3: 'st_s3_in', 4: 'st_s4_ready', 7: 'st_sc07_play', 9: 'st_sc09_late', 10: 'st_sc10_play', 11: 'st_sc11_play', 12: 'st_sc12_play', 13: 'st_sc13_play', 14: 'st_sc14_play', 16: 'st_sc16_play'}
if __name__ == '__main__':
    for n, st in ST.items():
        b = open(D + 'romdata/states/%s.bin' % st, 'rb').read(); raw = np.load(D + 'romdata/scenes/scene_%02x_raw.npy' % n); T = blocktable(blocks(b)['RAM'])
        pic = np.array(Image.open(D + 'romdata/scenes/scene_%02x.png' % n).convert('RGB')); q = render(b, raw); on = q[..., 3] > 0; same = (q[..., :3] == pic).all(-1)[on].mean()
        F = np.array([[w >> 13 & 1 for w in t] for t in T], bool)[raw]; M = np.kron(F.reshape(*raw.shape, 2, 2).transpose(0, 2, 1, 3).reshape(raw.shape[0] * 2, -1), np.ones((8, 8), bool))
        # ステージ1 の地図の絵 bg1 は、地図の横 968 px から始まり、右の端で 1 行（16 px）下の左の端へ続く（地図の番号は 1 列に並んでいる）。上から 976 px
        if n == 0: M = np.concatenate([M[:976, 968:], M[16:992, :968]], axis=1)
        bits(M & (np.concatenate([on[:976, 968:], on[16:992, :968]], axis=1) if n == 0 else on), D + 'bg/valken_front_%02d.png' % n)
        print('場面', n, M.shape[::-1], '絵と状態の一致 %.3f' % same, '手前の割合 %.3f' % M.mean(), os.path.getsize(D + 'bg/valken_front_%02d.png' % n), 'B')
