import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_after_start.st','rb').read(); e.load(st); e.run(2)
e.run(6,['B']); n=0
while e.peek16(0x0605DE60)!=1536 and n<900: e.step(); n+=1
print('loaded after',n,'copy now',e.peek16(0x0606E9FA+12)); st2=e.save()
print('bytes DE04..:',' '.join('%02X'%e.peek8(0x0605DE04+i) for i in range(0x2C)))
cands=[a for a in range(0x0605DE04,0x0605DE30) if e.peek8(a)==1]
open('/home/claude/rom/saturn_save/l2_main_loaded.st','wb').write(st2)
for a in cands:
    e.load(st2); e.run(1); e.poke8(a,3); e.run(400)
    print(hex(a),'grav',e.peek16(0x0606E9FA+2),'walk',e.peek16(0x0606E9FA+12),'jump',e.peek16(0x0606E9FA+32),flush=True)
