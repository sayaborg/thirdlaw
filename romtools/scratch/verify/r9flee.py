# 検証 249：任務 2 の R9（$060A5D58）が時計 61 で会話 4 のあと逃げる時の段・位置・任務の終わりの印 $0602F9D0
import sys,os; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v>=32768 else v
who=None; last=None
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step((['A'] if f%20<3 else [])+(['LEFT'] if os.environ.get('LEFT') else []))
    if who is None:
        for n in range(81,113):
            if 0x060A5D58<=L(OT+120*n)<=0x060A6A00: who=n; print('物',n,'f',f); break
        continue
    b=OT+120*who
    row=('%04X'%(L(b)&0xFFFF),'%08X'%L(b+4),e.peekL16(0x002FFC4C),[e.peek8(b+120*k+14) for k in (-1,1)],e.peek8(0x0602F9D0),e.peekL16(0x002FFC48),e.peek8(0x06018A58))
    x=s16(e.peek16(b+32)); y=s16(e.peek16(b+34))
    if row[2]>=60 and (row!=last or f%30==0) or row[2:]!=(last or row)[2:]: P=OT+120*3; print(f,row,'中心',(L(0x0602F954)-(1<<32) if L(0x0602F954)>=1<<31 else L(0x0602F954))//16-1024,'R9 px',x//16,y//16,'自機 px',s16(e.peek16(P+32))//16,s16(e.peek16(P+34))//16)
    last=row
    if row[4]: 
        for _ in range(5): print('end',f); break
        break
