from s3obs3 import *
import s3walk
e.load(open('st_s3_room_clear2.bin','rb').read())
O=json.load(open('scenes/objects.json'))['3']
D=s3path.bfs((1664,300))
def dist(g):
    n=0; p=(g[0]//8,g[1]//8)
    if p not in D: p=min(D,key=lambda q:(q[0]-p[0])**2+(q[1]-p[1])**2)
    while D[p] is not None: p=D[p]; n+=1
    return n
order=sorted([o for o in O if not (o[0]==0x4E) and not (o[2]<260)],key=lambda o:dist((o[1],o[2])))

seen={}; state={'lock':None,'grav':None,'scene':3}
class L2:
    f=0
    def tick(s,r):
        s.f+=1; cx,cy=rd16(r,0x1bc),rd16(r,0x1be)
        st=(rd16(r,0x19c8),rd16(r,0x1958),r[0x19d0])
        if (st[1],st[2])!=(state['grav'],state['scene']) or abs(st[0]-(state['lock'] or 0))>1:
            if 1: print('  !! f%d 固定 %d 重力 %04X 場面 %d 自機 %s cam(%d,%d)'%(s.f,st[0],st[1],st[2],ppos(r),cx,cy)); pass
        state['lock'],state['grav'],state['scene']=st
        for sl in range(0x1578,0x17bc,0x3a):
            h=rd16(r,sl)
            if h and h in KN and h not in seen:
                seen[h]=1; x,y=cx+s16(rd16(r,sl+0x22)),cy+s16(rd16(r,sl+0x26))
                print('  f%d 初めて 種類 %02X 処理 %04X 世界(%d,%d) hp %d 自機 %s'%(s.f,KN[h],h,x,y,s16(rd16(r,sl+0xa)),ppos(r)))
                open('st_s3_k%02X.bin'%KN[h],'wb').write(e.save())
import sys,io
for o in order:
    buf=io.StringIO(); old=sys.stdout; sys.stdout=buf
    try: goto((o[1],o[2]),log=L2(),stopdist=64,maxf=3000)
    finally: sys.stdout=old
    out=[l for l in buf.getvalue().split('\n') if '初めて' in l or '!!' in l]
    if out: print('→ %02X (%d,%d)'%(o[0],o[1],o[2])); print('\n'.join(out))
    if R()[0x19d0]!=3: print('場面が変わった'); break
open('st_s3_tour_end.bin','wb').write(e.save()); e.img().save('/tmp/s3v.png')
