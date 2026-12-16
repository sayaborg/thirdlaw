import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824; P=0x06018960
e=Sat(); e.run(2); st=open(SAVE+sys.argv[1],'rb').read()
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
pos=lambda n: (s16(e.peek16(OT+120*n+0x20))/16-1024, s16(e.peek16(OT+120*n+0x22))/16-1024)
for k in ['', 'LEFT','DOWN','UP','RIGHT,DOWN','RIGHT,B','RIGHT,A']:
    e.load(st); e.run(1)
    for f in range(120): e.step(k.split(',') if k else [])
    print(repr(k), pos(112), L(P+0x9C)/16, s16(e.peek16(P+0xA2))/16)
