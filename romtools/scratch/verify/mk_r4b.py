import sys,gzip; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m4_r4.st','rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
for f in range(3000):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    st=e.save(); e.step([])
    if L(OT+120*110)==0x060A5150:
        print('shoot state at frame',f); open('/home/claude/rom/saturn_save/l2_m4_r4b.st','wb').write(st); break
