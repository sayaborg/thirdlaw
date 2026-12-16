import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); B=0x06018960
def s16(a):
    v=e.peek16(a); return v-65536 if v>32767 else v
for N in (4,1):
    st=open('/home/claude/rom/saturn_save/l2_body%d_b.st'%N,'rb').read()
    def trial(name,script,n):
        e.load(st); e.run(30); seq=[]; last=None; vy=[]; vx=[]
        for i in range(n):
            e.step(script(i)); s=e.peek8(0x06018968+14); vy.append(s16(B+0x3E)); vx.append(s16(B+0x3C))
            if s!=last: seq.append('%d@%d'%(s,i)); last=s
        return seq,vx,vy
    seq,vx,vy=trial('boost',lambda i:['A'] if (i<3 or 30<=i<110) else [],150); print('body%d boost'%N,' '.join(seq),'vy',vy[30:60:3],'vx',vx[30:60:6])
    seq,vx,vy=trial('dash',lambda i:['RIGHT']+(['R2'] if 20<=i<50 else []),110); print('body%d dash'%N,' '.join(seq),'vx',vx[18:80:4])
    seq,vx,vy=trial('land',lambda i:['A'],160); print('body%d jumphold'%N,' '.join(seq))
    seq,vx,vy=trial('shield?',lambda i:['X'] if 10<=i<40 else (['L'] if 50<=i<80 else (['Y'] if 90<=i<100 else [])),120); print('body%d X/L/Y'%N,' '.join(seq), 'b4', [e.peek16(B+0xB4), e.peek16(B+0xBA)])
