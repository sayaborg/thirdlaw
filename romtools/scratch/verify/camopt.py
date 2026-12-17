"""検証 268：設定の印 $060FB7ED ビット 6（オプション画面の項目。$06026576 の表で立つ／消える）を立てると、
カメラが自機を向きで画面の横 96／224 に置くか（実）。引数：状態。印なし／ありで 300 f ずつ右へ歩いて 300 f 左へ歩く。"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
import leynos2_weapon_fire as W
e = W.e
def L32(a): v = (e.peek16(a) << 16) | e.peek16(a + 2); return v - (1 << 32) if v & 0x80000000 else v
for bit in (0, 1):
    W.load(sys.argv[1]); e.run(1)
    for f in range(600):
        if bit: e.poke8(0x060FB7ED, e.peek8(0x060FB7ED) | 0x40)
        e.step(['RIGHT'] if f < 300 else ['LEFT'])
        if f in (299, 599):
            px = L32(0x060189FC) / 16; cx = L32(0x0602F954) / 16 - 1024
            print('bit6', bit, 'f', f, 'player', px, 'center', cx, 'center-player', cx - px, 'z', e.peek16(0x060202F8) if 0 else '')
