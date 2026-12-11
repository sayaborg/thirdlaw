import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.load(open('/home/claude/rom/saturn_save/l2_m1_play.st','rb').read())
B=0x06018824
import numpy as np
def HI(e):
    d=np.frombuffer(e.ram(2),np.uint8)[0x100000:0x200000].copy(); d=d.reshape(-1,2)[:,::-1].reshape(-1); return bytes(d)
def L(r,a): a-=0x06000000; return int.from_bytes(r[a:a+4],'big')
def W(r,a): a-=0x06000000; return int.from_bytes(r[a:a+2],'big')
def S16(v): return v-65536 if v&0x8000 else v
def objs(r):
    o={}
    for n in range(250):
        b=B+n*120; st=L(r,b)
        if st: o[n]=(hex(st),hex(L(r,b+40)),S16(W(r,b+0x20))/16,S16(W(r,b+0x22))/16,S16(W(r,b+0x1c)) if False else L(r,b+0x1c))
    return o
for i in range(30): e.step([])
r=HI(e); o0=objs(r); px=(W(r,B+0x20)/16, W(r,B+0x22)/16); print('player', px)
seen={}; births=[]
for f in range(150):
    e.step(['B'] if f<120 else []); r=HI(e); o=objs(r)
    for n,v in o.items():
        if n not in o0 or o0[n][0]!=v[0]:
            if n not in seen: seen[n]=[]; births.append((f,n,v[0],v[1]))
            seen[n].append((f,v[2],v[3]))
    o0=o
print('births', births[:30])
for n,l in list(seen.items())[:4]: print(n, l[:6])
e.img().save('/tmp/l2a.png')
for k in ('A','C','X','Y','Z','R','L'):
    st=e.save()
    r=HI(e); o0=objs(r); new=0
    for f in range(40):
        e.step([k]); r=HI(e); o=objs(r); new+=sum(1 for n in o if n not in o0); o0=o
    print(k,'new',new); e.load(st)
