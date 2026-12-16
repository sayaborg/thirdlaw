# 当たりの格子から道を求め、自機を運んで配置を全部まわる。SCENE=番号 python3 tour.py 状態 [x0 dx]
import os,sys,json,io
from s3obs3 import *
sc=int(os.environ.get('SCENE','3')); e.load(open(sys.argv[1],'rb').read())
dx=int(sys.argv[2]) if len(sys.argv)>2 else 0; xmin=int(sys.argv[3]) if len(sys.argv)>3 else -1
O=[o for o in json.load(open('scenes/objects.json'))[str(sc)]]
r=R(); p0=ppos(r); D=s3path.bfs(p0)
def dist(g):
    n=0; p=(g[0]//8,g[1]//8)
    if p not in D: p=min(D,key=lambda q:(q[0]-p[0])**2+(q[1]-p[1])**2)
    while D[p] is not None: p=D[p]; n+=1
    return n
T=[(o[1]-dx,o[2]) for o in O if o[1]-dx>xmin and not (sc==3 and (o[2]<260 or o[0]==0x4E))]
T=sorted(set(T),key=dist); print('回る数',len(T),'始点',p0)
for i,g in enumerate(T):
    old=sys.stdout; sys.stdout=io.StringIO()
    try: goto(g,stopdist=72,maxf=2500)
    finally: sys.stdout=old
    for f in range(90):
        r=R(); w16(0x14d4,256); cx,cy=rd16(r,0x1bc),rd16(r,0x1be); x,y=ppos(r)
        wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0); w16(0x14ec,x-cx); w16(0x14f0,y-cy)
        e.step(['Y'] if (f>50 and f%2 and i%2) else ((['START'] if f%30<4 else []) if r[0x3ce]!=64 else []))
    if R()[0x19d0]!=sc: print('場面が変わった',i); break
r=R(); print('終わり',ppos(r),'cam',rd16(r,0x1bc),rd16(r,0x1be))
