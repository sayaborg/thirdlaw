"""検証 632：装置（ES-SYSTEM など）を付けて出た任務の状態から、力（gbr＋160／162）の始めの量と、武器を撃った時の減りを読む（実）。
  python3 -W ignore l2espower.py 武器の番号 状態の道 …   状態は l2equip.py が作る"""
import sys, struct; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import leynos2_weapon_fire as W
import l2energy as E
e = W.e; k = int(sys.argv[1])
for st in sys.argv[2:]:
    e.load(open(st, 'rb').read()); e.run(2); W.setslot(2, k); e.run(8); hp = e.peek16(0x060189A8); o = []
    for f in range(601):
        if f % 100 == 0: o.append((f, E.g(160), W.slot(2)[4]))
        e.poke8(0x060189A8, hp >> 8); e.poke8(0x060189A9, hp & 255); e.step(['B'] if f < 300 and f % 60 < 30 else [])
    print(st, k, W.N.get(str(k)), '満タン', E.g(162), '（f, 力, 枠の残り）', *o)
