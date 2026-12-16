import os; os.environ['SCENE']='7'
from u4 import *
import s3path
e.load(open('st_sc07_postboss.bin','rb').read()); ims=[]
r=R(); x,y=P(r); D=s3path.bfs((x,y)); Pth=s3path.path(D,(5560,600))
for tx,ty in Pth:
    for _ in range(40):
        d=math.hypot(tx-x,ty-y)
        if d<=6: x,y=tx,ty; break
        x+=6*(tx-x)/d; y+=6*(ty-y)/d; place(int(x),int(y),1)
r=R(); print('着いた',P(r),'時計',rd16(r,0x19c2),'cam',rd16(r,0x1bc),s16(rd16(r,0x1be)),[desc(r,s) for s in slots(r)]); open('st_sc07_silo.bin','wb').write(e.save())
seen={}; lc=None; stall=0; lastsc=7
for f in range(9000):
    r=R(); w16(0x14d4,256); k=['B'] if (stall>300 and stall%8<4) else []
    e.step(k); r=R(); c=rd16(r,0x19c2)
    if c==lc:
        stall+=1
        if stall==100: ims.append(e.img().convert('RGB')); print(' f',f,'時計',c,'で止まった（会話）')
    else: stall=0
    lc=c
    for sl in slots(r):
        h=rd16(r,sl)
        if h not in seen: seen[h]=1; print('  f',f,'時計',c,'新しい敵',desc(r,sl))
    if r[0x19d0]!=lastsc: print('f',f,'場面',lastsc,'→',r[0x19d0],'時計',c); lastsc=r[0x19d0]; open('st_sc%02d_start.bin'%lastsc,'wb').write(e.save()); break
    if f%600==0: print(' f',f,'時計',c,'自機',P(r),'処理 %04X'%rd16(r,0x14ca)); ims.append(e.img().convert('RGB'))
sheet(ims,'/tmp/s7e.png',cols=8,scale=0.5)
