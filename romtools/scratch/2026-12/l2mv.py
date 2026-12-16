import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); B=0x06018960
def s16(a):
    v=e.peek16(a); return v-65536 if v>32767 else v
def trial(N,name,script,n):
    e.load(open('/home/claude/rom/saturn_save/l2_body%d_b.st'%N,'rb').read()); e.run(30); y0=s16(B+0xA2); out=[]; ymin=y0; vxmax=0
    for i in range(n):
        e.step(script(i)); vx=s16(B+0x3C); vy=s16(B+0x3E); y=s16(B+0xA2); ymin=min(ymin,y); vxmax=max(vxmax,abs(vx))
        if i%6==0: out.append('%d/%d'%(vx,vy))
    print('body%d %-14s vxmax %4d rise %5.1fpx  %s'%(N,name,vxmax,(y0-ymin)/16,' '.join(out[:22])),flush=True)
for N in [int(x) for x in sys.argv[1].split(',')]:
    continue
    trial(N,'walk R',lambda i:['RIGHT'],60)
    trial(N,'jump tap',lambda i:['A'] if i<3 else [],90)
    trial(N,'jump hold',lambda i:['A'],130)
    trial(N,'dbltap R',lambda i:['RIGHT'] if (i<4 or 8<=i) else [],70)
    for b in ('X','Y','L','R'):
        trial(N,'R+'+b,lambda i,b=b:['RIGHT']+([b] if i>=20 else []),70)
print('--- extra')
for N in [int(x) for x in sys.argv[1].split(',')]:
    trial(N,'jump+rejump',lambda i:['A'] if (i<3 or 30<=i<90) else [],130)
    trial(N,'jump+UP',lambda i:(['A'] if i<3 else [])+(['UP'] if 30<=i<90 else []),130)
    for b in ('L2','R2'):
        trial(N,'R+'+b,lambda i,b=b:['RIGHT']+([b] if i>=20 else []),70)
        trial(N,b+' air',lambda i,b=b:(['A'] if i<3 else [])+([b] if 30<=i<90 else []),130)
    trial(N,'jump+R air',lambda i:(['A'] if i<3 else [])+(['RIGHT'] if i>=20 else []),90)
