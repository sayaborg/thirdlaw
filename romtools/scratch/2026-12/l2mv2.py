import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); B=0x06018960; C=0x0606E9FA
def s16(a):
    v=e.peek16(a); return v-65536 if v>32767 else v
def trial(N,script,n):
    e.load(open('/home/claude/rom/saturn_save/l2_body%d_b.st'%N,'rb').read()); e.run(30); y0=s16(B+0xA2); ymin=y0; vxm=0; vym=0; vyM=0; first=None; acc=[]
    pv=0
    for i in range(n):
        e.step(script(i)); vx=s16(B+0x3C); vy=s16(B+0x3E); y=s16(B+0xA2); ymin=min(ymin,y); vxm=max(vxm,abs(vx)); vym=min(vym,vy); vyM=max(vyM,vy)
        if first is None and vy<0: first=vy
    return vxm,(y0-ymin)/16,first,vym,vyM
for N in [int(x) for x in sys.argv[1].split(',')]:
    e.load(open('/home/claude/rom/saturn_save/l2_body%d_b.st'%N,'rb').read()); e.run(5)
    print('body%d copy:'%N,' '.join(str(e.peek16(C+2*i)) for i in range(21)))
    w=trial(N,lambda i:['RIGHT'],80); t=trial(N,lambda i:['A'] if i<3 else [],100); h=trial(N,lambda i:['A'],140)
    d=trial(N,lambda i:['RIGHT']+(['R2'] if i>=20 else []),90); b=trial(N,lambda i:['A'] if (i<3 or 30<=i<110) else [],160); a=trial(N,lambda i:(['A'] if i<3 else [])+(['RIGHT'] if i>=12 else []),90)
    print('   walk %d | tap: rise %.1f first %s | hold: rise %.1f first %s fallmax %d | dash %d | boost: rise %.1f vy_up_max %d vx %d | air vx %d'%(w[0],t[1],t[2],h[1],h[2],h[4],d[0],b[1],b[3],b[0],a[0]),flush=True)
