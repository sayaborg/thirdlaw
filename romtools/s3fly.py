from inject import *
import numpy as np, json, math, sys
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
def s16(v): return v-65536 if v>=32768 else v
def wv(a,v):
    n=int(round(v*65536))&0xffffffff; w16(a,n&0xffff); w16(a+2,n>>16)
KN={}
for kk,v in json.load(open('scenes/kinds.json')).items():
    for t in v['templates']: KN.setdefault(t['handler'],int(kk))
def ppos(r): return rd16(r,0x1bc)+s16(rd16(r,0x14ec)), rd16(r,0x1be)+s16(rd16(r,0x14f0))
class Log:
    def __init__(s): s.prev={}; s.f=0; s.seen={}; s.done=set()
    def tick(s,r,quiet=False):
        cx,cy=rd16(r,0x1bc),rd16(r,0x1be)
        for sl in range(0x1578,0x17bc,0x3a):
            h=rd16(r,sl)
            if h and s.prev.get(sl)!=h:
                x,y=s16(rd16(r,sl+0x22)),s16(rd16(r,sl+0x26))
                if not quiet and h in KN and (h,cx+x,cy+y) not in s.done: s.done.add((h,cx+x,cy+y)); print('   f%4d cam(%d,%d) slot %04X 処理 %04X kind %s 世界(%d,%d) 画面(%d,%d) hp %d'%(s.f,cx,cy,sl,h,('%02X'%KN[h]) if h in KN else '?',cx+x,cy+y,x,y,rd16(r,sl+0xa)))
                s.seen.setdefault(h,[]).append((s.f,cx+x,cy+y))
            s.prev[sl]=h
        s.f+=1
def fly(wps,speed=1.5,keys=lambda f,r:[],log=None,maxf=4000,shots=None,tol=6,god=True):
    i=0; f=0
    while i<len(wps) and f<maxf:
        r=R(); x,y=ppos(r); tx,ty=wps[i][:2]; d=math.hypot(tx-x,ty-y)
        if d<tol: i+=1; continue
        wv(0x14ca+0x18,speed*(tx-x)/d); wv(0x14ca+0x1c,speed*(ty-y)/d)
        if god: w16(0x14d4,256)
        k=list(keys(f,r))
        if rd16(r,0x14ca) in (0x8907,0x8882,0x8930) and f%6<3: k.append('B')
        e.step(k); r=R()
        if log: log.tick(r)
        if shots is not None and f%shots[0]==0: shots[1].append(e.img().convert('RGB'))
        f+=1
    r=R(); print('  着いた' if i>=len(wps) else '  着けない', ppos(r),'f',f,'handler %04X'%rd16(r,0x14ca),'scene',r[0x19d0]); return f
def sheet(ims,name,cols=6,scale=0.5):
    S=Image.new('RGB',(256*cols,224*((len(ims)+cols-1)//cols)))
    for i,sc in enumerate(ims): S.paste(sc,((i%cols)*256,(i//cols)*224))
    S.resize((int(S.width*scale),int(S.height*scale))).save(name)
if __name__=='__main__':
    e.load(open('st_sc02_15.bin','rb').read()); L=Log(); ims=[]
    fly([(700,200),(340,250),(340,472),(1150,472),(1150,600),(200,598),(190,866),(1140,872)],log=L,shots=(90,ims))
    open('st_s3_dome.bin','wb').write(e.save())
    sheet(ims,'/tmp/s3fly1.png')
