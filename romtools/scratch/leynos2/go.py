"""状態を読み、会話を送りながら N フレーム進めて保存する。python3 go.py 元 新 N"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
for f in range(int(sys.argv[3])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    e.step(['A'] if f%20<3 else (['B'] if 10<=f%20<13 else []))
open(SAVE+sys.argv[2],'wb').write(e.save())
