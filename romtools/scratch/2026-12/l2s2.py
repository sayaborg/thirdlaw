import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_setup2.st','rb').read(); C=0x0606E9FA
def row(): return ' '.join(str(e.peek16(C+2*i)) for i in range(21))
def dump(a,n): return ' '.join('%02X'%e.peek8(a+i) for i in range(n))
e.load(st); e.run(2); print('base  ',row()); print('E7DA:',dump(0x0606E7DA,64)); print('E81A:',' '.join(str(e.peek16(0x0606E81A+2*i)) for i in range(16)))
for nl in (3,8,12):
    e.load(st); e.run(2); e.run(6,['B']); e.run(60)
    for i in range(nl): e.run(4,['LEFT']); e.run(10)
    e.run(6,['B']); e.run(90)
    print('MOBILE -%d:'%nl,row()); print('   E7DA:',dump(0x0606E7DA,64)); print('   E81A:',' '.join(str(e.peek16(0x0606E81A+2*i)) for i in range(16)))
    e.img().save('/tmp/l2pw%d.png'%nl)
