import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_setup2.st','rb').read(); C=0x0606E9FA
def row(): return ' '.join(str(e.peek16(C+2*i)) for i in range(21))
for mob in [int(x) for x in sys.argv[1].split(',')]:
    e.load(st); e.run(2); e.poke8(0x0606E7E5,mob)
    for i in range(5): e.run(4,['DOWN']); e.run(12)
    e.run(6,['B']); e.run(200)
    for k in range(52): e.poke8(0x0606E7E5,mob); e.run(6,['B']); e.run(100)
    print('mobile %d:'%mob,row(),'hp',e.peek16(0x060189A8),flush=True)
    e.img().save('/tmp/l2mob%d.png'%mob); open('/home/claude/rom/saturn_save/l2_mob%d.st'%mob,'wb').write(e.save())
