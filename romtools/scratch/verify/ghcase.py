"""ガンハザード面 5-1：撃った時に出る薬莢。どの残弾で出るかと、飛び方を測る。
  python3 romtools/scratch/verify/ghcase.py [0 バルカン | 1 ショットガン]    → 残弾の並び（* は薬莢が出た発）、1 つ目の薬莢の [フレーム, 横, 縦]（画面の px）"""
import os, sys
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from gunhazard import Game, WRAM
from snesgfx import obj_list, parse2

CASE, AMMO, BIRTH = 0x6C, 0x1C8E, (range(66, 70), range(140, 144))   # 薬莢の字、残弾の番地、出た次のフレームに居る所

if __name__ == '__main__':
    g = Game(); g.start(0, '5-1', arm=(int(sys.argv[1]) if len(sys.argv) > 1 else 0, 0)); was, shots, way = None, [], []
    for f in range(900):
        g.e.step(['Y']); n = int(g.e.ram()[WRAM][AMMO]); at = [(o['x'], o['y']) for o in obj_list(parse2(g.e.save()), 3) if o['name'] == CASE]
        if was is not None and n < was: shots.append([n, ''])
        if shots and any(x in BIRTH[0] and y in BIRTH[1] for x, y in at): shots[-1][1] = '*'
        if len(way) < 50 and at: way.append([f, *at[0]])
        was = n
    print('残弾', ' '.join(f'{n}{c}' for n, c in shots)); print('飛び方', way)
