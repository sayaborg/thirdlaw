import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); st=open(SAVE+sys.argv[1],'rb').read()
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
for n in [int(x) for x in sys.argv[2:]]:
    e.load(st); e.run(1)
    b=OT+120*n; init='%08X'%L(b+4); r10=b-36
    typ=e.peek8(r10+2)
    k0=e.peekL8(0x2FFC01); p0=(e.peekL8(0x2FFC46)<<8)|e.peekL8(0x2FFC47); gl=e.peekL8(0x2FFC02)
    e.poke8(b+28,0); e.poke8(b+29,0)
    e.run(6)
    k1=e.peekL8(0x2FFC01); p1=(e.peekL8(0x2FFC46)<<8)|e.peekL8(0x2FFC47)
    print(n, init, 'type',typ,'GL?',gl,'kill',k0,'->',k1,'(+%d)'%(k1-k0),'EP',p0,'->',p1,'(+%d)'%(p1-p0))
