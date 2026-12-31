# グラントの放る、火を噴く筒（$C1:E55C）の位置・速さ・残りの f を並べる。引数：/tmp の状態の名（例 ghden83_5）
import sys,time; import os; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.join(H,'..','..')]
from ghplay import Play,two,u
p=Play('/tmp/%s.st'%sys.argv[1],'ghurn_'+sys.argv[1]); T=time.time(); live={}; shots=0
for f in range(6000):
    if time.time()-T>45: break
    p.step([]); p.guard(); w=p.w(); cam=(two(w,0x89),two(w,0x8B))
    for a in range(0xBC0,0xE00,0x40):
        c=u(w,a)
        if 0xE55C<=c<=0xE5B4 or c in(0xE55F,):
            if a not in live: live[a]=f; print('--',f,hex(a),[hex(u(w,a+k)) for k in range(0,0x40,2)],flush=True)
            n=f-live[a]
            if n%10==0: print(n,hex(c),'x',two(w,a+0x16)+cam[0],'y',two(w,a+0x1A)+cam[1],'v',round(two(w,a+0xE)+u(w,a+0xC)/65536,2),round(two(w,a+0x12)+u(w,a+0x10)/65536,2),'28',u(w,a+0x28),'2A',u(w,a+0x2A),flush=True)
            if n==8 and shots<3:
                from PIL import Image; Image.fromarray(p.e.em.get_screen()).save('/tmp/ghurn_%d.png'%shots); shots+=1
        elif a in live: print('end',f-live[a],hex(c)); del live[a]
    if shots>=3 and not live: break
print('f',f)
