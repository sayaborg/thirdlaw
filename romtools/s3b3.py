from s3obs3 import *
e.load(open('st_s3_boss2.bin','rb').read())
last=None; ims=[]
r=R(); P=s3path.path(s3path.bfs(ppos(r)),(1960,2890)); i=0; x,y=ppos(r)
for f in range(2400):
    r=R(); cx,cy=rd16(r,0x1bc),rd16(r,0x1be)
    if r[0x3ce]!=64: e.step(['START'] if f%30<4 else [])
    else:
        if i<len(P):
            tx,ty=P[i]; d=math.hypot(tx-x,ty-y)
            if d<=3: x,y=tx,ty; i+=1
            else: x+=3*(tx-x)/d; y+=3*(ty-y)/d
            w16(0x14ec,int(x)-cx); w16(0x14f0,int(y)-cy); wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0)
        w16(0x14d4,256); e.step([])
    r=R()
    st=(r[0x19d0],'%04X'%rd16(r,0x14ca),rd16(r,0x19f6),rd16(r,0x20a),rd16(r,0x19dc),r[0x3ce]==64,tuple(x[1] for x in enemies(r)))
    if st!=last: print(f,ppos(r),'cam',rd16(r,0x1bc),rd16(r,0x1be),st); last=st
    if f%120==0: ims.append(e.img().convert('RGB'))
    if r[0x19d0]!=3: break
for k in range(8):
    for j in range(60): e.step(['START'] if j<4 else [])
    ims.append(e.img().convert('RGB'))
r=R(); print('最後 場面',r[0x19d0],'処理 %04X'%rd16(r,0x14ca),'grav %04X'%rd16(r,0x1958))
sheet(ims,'/tmp/s3b3.png',cols=6,scale=1); open('st_s3_end.bin','wb').write(e.save())
