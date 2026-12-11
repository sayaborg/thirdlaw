import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_bot2.st','rb').read()); e.run(3)
def snap(): return np.frombuffer(e.ram(),'<u2')[0x80000:].astype(np.int32).copy()
a=snap(); e.run(8); b=snap(); e.run(8); c=snap()
px=int(a[(0x06018960+0x9E-0x06000000)//2])
# 位置らしい語：8 フレームごとに少しずつ同じ向きに動く（1/16 px 単位で 8〜400）
d1=b-a; d2=c-b
ok=np.where((np.abs(d1)>=8)&(np.abs(d1)<=600)&(np.sign(d1)==np.sign(d2))&(np.abs(d1-d2)<=200)&(a>256))[0]
ad=[0x06000000+i*2 for i in ok if 0x06010000<=0x06000000+i*2<0x06020000]
print(len(ad)); print(' '.join('%05X'%(x&0xFFFFF) for x in ad[:120]))
S=set(ad)
best=sorted(((sum(1 for x in ad if x+s in S),s) for s in range(0x40,0x900,2)),reverse=True)[:8]
print([(n,hex(s)) for n,s in best])
w=a
def W(addr): return int(w[(addr-0x06000000)//2])
for base in (0x0601C444,0x0601C4BC,0x0601C5AC):
    print(hex(base),' '.join('%d'%(W(base-0x20+2*i) if W(base-0x20+2*i)<32768 else W(base-0x20+2*i)-65536) for i in range(40)))
print('---objs')
def L(addr): return (W(addr)<<16)|W(addr+2)
from collections import Counter
for start,stride,name in ((0x0601C424,0x78,'small'),):
    b=start
    while L(b-stride)>>20==0x060 or L(b-stride)==0: b-=stride
        
    cnt=Counter(); rows=[]; k=0; a0=b
    while k<400:
        h=L(a0)
        if (h>>16) in (0x0602,0x0603): cnt[hex(h)]+=1; rows.append((hex(a0),hex(h),hex(L(a0+4)),W(a0+0x40),W(a0+0x42)))
        elif h!=0 and (h>>20)!=0x060: break
        a0+=stride; k+=1
    print(name,'base',hex(b),'end',hex(a0),'n',k,dict(cnt)); print(rows[:12])
