"""状態を読み、自機の地図の横を X にして N フレーム進め、新しい状態として保存する。python3 move.py 元 新 X N [キー]"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; P=0x06018960
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
v=int(float(sys.argv[3])*16)
for i in range(4): e.poke8(P+0x9C+i, (v>>(24-8*i))&255)
keys=sys.argv[5].split(',') if len(sys.argv)>5 else []
for f in range(int(sys.argv[4])): e.step(keys)
open(SAVE+sys.argv[2],'wb').write(e.save())
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
print('player', L(P+0x9C)/16, e.peek16(P+0xA2)/16)
