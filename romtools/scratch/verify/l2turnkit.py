"""検証 552：l2turnedge.py の境を、装備の無い状態に任務 1 の装備（l2_m1_play の枠・選んでいる枠）を写し、倍率が寄り終わってから測る（実）。python3 l2turnkit.py 状態 枠 縁"""
import sys, re
S = open('romtools/scratch/verify/l2turnedge.py', encoding='utf-8').read()
K = """
e.load(open('/home/claude/rom/saturn_save/l2_m1_play.st', 'rb').read()); e.run(2); kit = [e.peek8(0x060FB600 + i) for i in range(0x200)]
e.load(B)
for i, v in enumerate(kit): e.poke8(0x060FB600 + i, v)
for f in range(70): w(0x060189A8, 700); w(O + 0x1C, 3000); e.step([])
B = bytes(e.save())
"""
exec(S.replace('from saturn_emu import *\n', K, 1))
