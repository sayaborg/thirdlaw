from s3fly import *
import s3path, json
from s3g_util import enemies
def goto(goal,log=None,shots=None,step=4,maxf=6000,stopdist=0,label=''):
    r=R(); p=ppos(r); D=s3path.bfs(p); P=s3path.path(D,goal)
    if stopdist: 
        while len(P)>1 and math.hypot(P[-1][0]-goal[0],P[-1][1]-goal[1])<stopdist: P.pop()
    f=0; i=0
    x,y=p
    while i<len(P) and f<maxf:
        r=R(); cx,cy=rd16(r,0x1bc),rd16(r,0x1be)
        if r[0x3ce]!=64:
            e.step(['START'] if f%30<4 else []); f+=1
            if log: log.tick(R())
            continue
        tx,ty=P[i]; d=math.hypot(tx-x,ty-y)
        if d<=step: x,y=tx,ty; i+=1
        else: x+=step*(tx-x)/d; y+=step*(ty-y)/d
        w16(0x14ec,int(x)-cx); w16(0x14f0,int(y)-cy)
        wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0); w16(0x14d4,256)
        e.step([]); f+=1; r=R()
        if log: log.tick(r)
        if shots is not None and f%shots[0]==0: shots[1].append(e.img().convert('RGB'))
    r=R(); print('  %s → %s 着いた %s cam(%d,%d) f %d 処理 %04X 場面 %d'%(label,goal,ppos(r),rd16(r,0x1bc),rd16(r,0x1be),f,rd16(r,0x14ca),r[0x19d0]))
    return f
if __name__=='__main__':
    e.load(open('st_s3_in.bin','rb').read()); L=Log(); ims=[]
    goto((700,75),log=L,shots=(60,ims))
    goto((1500,90),log=L,shots=(60,ims))
    open('st_s3_w1.bin','wb').write(e.save())
    sheet(ims,'/tmp/s3w1.png',cols=6,scale=1)
