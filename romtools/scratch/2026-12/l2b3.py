import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_after_start.st','rb').read(); e.load(st); e.run(2)
print('table loaded?',e.peek16(0x0605DE60),'bytes DE00..DE30:',' '.join('%02X'%e.peek8(0x0605DE00+i) for i in range(4,0x30)))
cands=[a for a in range(0x0605DE04,0x0605DE30) if e.peek8(a)==1]
for a in [0]+cands:
    e.load(st); e.run(2)
    if a: e.poke8(a,3)
    e.run(6,['B']); e.run(500)
    print(hex(a),'copy grav',e.peek16(0x0606E9FA+2),'walk',e.peek16(0x0606E9FA+12),'jump',e.peek16(0x0606E9FA+32),flush=True)
