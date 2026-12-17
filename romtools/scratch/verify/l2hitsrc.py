"""検証 202：自機に傷を与える所を見分ける。傷の処理 $06033088 を呼ぶ 6 か所の番地の表（4 B の定数）を 1 つずつ、何もせず戻る所 $06032AE8（rts と lds.l @r15+,pr）に書きかえ、
  試合 1 人目（l2_duel_m3_r1）で自機の耐久の減りが消えるかを見る（実）。
  python3 l2hitsrc.py [歩く向き RIGHT|LEFT|none]"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
st = open('/home/claude/rom/saturn_save/l2_duel_m3_r1.st', 'rb').read()
OT = 0x06018824; p = OT + 120 * 3
POOLS = [None, 0x06021ED4, 0x06022168, 0x0602F0D8, 0x060354B4, 0x0603660C, 0x06036C68]
key = sys.argv[1] if len(sys.argv) > 1 else 'none'
for pool in POOLS:
    e = Sat(); e.run(2); e.load(st); e.run(1)
    if pool:
        for i, b in enumerate((0x06032AE8).to_bytes(4, 'big')): e.poke8(pool + i, b)
    drops = []
    for f in range(400):
        h = e.peek16(p + 0x1C); e.step([key] if key != 'none' and f >= 150 else [])
        d = h - e.peek16(p + 0x1C)
        if d: drops.append(d)
    print('止めた所', hex(pool) if pool else 'なし', '減った回数', len(drops), '減りの値', sorted(set(drops)))
