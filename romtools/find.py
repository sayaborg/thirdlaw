import sys; from emu import *
w=sys.argv[1]; e=Emu(w); e.load(open(f'st_{w}.bin','rb').read())
if w=='l': e.run(150); open('st_l2.bin','wb').write(e.save())
base=0x7e0000 if w=='v' else 0xff0000; N=0x2000 if w=='v' else 0x10000
def rd():
    r=np.frombuffer(e.ram()[base][:N],np.uint8).astype(np.int32)
    return (r[:-1]|(r[1:]<<8)) if w=='v' else ((r[:-1]<<8)|r[1:])
def seq(keys,n):
    out=[]
    for _ in range(n): e.step(keys); out.append(rd())
    return np.array(out)
def s16(a): return ((a+32768)%65536)-32768
idle=seq([],30); R=seq(['RIGHT'],70); i2=seq([],40); L=seq(['LEFT'],70); i3=seq([],40)
dR=s16(np.diff(R,axis=0)); dL=s16(np.diff(L,axis=0))
okR=(dR>=0).all(0)&(dR.sum(0)>20)&(dR.max(0)<16); okL=(dL<=0).all(0)&(dL.sum(0)<-20)&(dL.min(0)>-16)
c=np.where(okR&okL)[0]
print('X candidates:',[(hex(base+a),int(R[0,a]),int(R[-1,a]),int(L[-1,a])) for a in c][:40])
e.shot(f'find_{w}.png')
# jump: try each button, find words that go one way then come back
st=e.save()
for b in (['B','A','C'] if w=='l' else ['B','A','X','Y']):
    e.load(st); pre=seq([],5); J=seq([b],40); post=seq([],80)
    allv=np.concatenate([J,post]); d=s16(allv-pre[-1]); 
    ext=np.abs(d).max(0); back=np.abs(d[-1])<=2; mono=(d<=0).all(0)|(d>=0).all(0)
    cand=np.where((ext>12)&(ext<200)&back&mono)[0]
    print(b,'Y candidates:',[(hex(base+a),int(pre[-1,a]),int(d[:,a].min()),int(d[:,a].max())) for a in cand][:25])
