from sv import *
import json
import sys; ims=[]; e.load(open(sys.argv[1],'rb').read())
o=json.load(open('scenes/objects.json'))['16']
pts=sorted([(x[1],x[2]) for x in o if x[0] in (0x78,0x7e,0x80,0x70)])
# 始まりへ戻るのを待つ（play は途中なので、いったん何もしないで頭から）
survey(420,'頭出し',[],'x',every=5000)
r=R(); x,y=P(r); print('始点',(x,y),'cam',rd16(r,0x1bc),s16(rd16(r,0x1be)))
seen={}; dead=0
for tx,ty in pts:
    if tx<x: continue
    ty-=24
    while x<tx:
        d=math.hypot(tx-x,ty-y); x+=3.5*(tx-x)/d; y+=3.5*(ty-y)/d
        r=R(); cx,cy=rd16(r,0x1bc),s16(rd16(r,0x1be)); w16(0x14ec,(int(x)-cx)&0xffff); w16(0x14f0,(int(y)-cy)&0xffff); w16(0x14d4,256); c0=rd16(r,0x19c2); e.step([]); n=0
        while rd16(R(),0x19c2)==c0 and n<2500: n+=1; w16(0x14d4,256); e.step(['B'] if (n>150 and n%8<4) else [])
        if n>100: print('   会話 時計',c0,'自機',(int(x),int(y))); ims.append(e.img().convert('RGB'))
        r=R()
        for sl in slots(r):
            h=rd16(r,sl)
            if h not in seen: seen[h]=1; print('  新しい敵',desc(r,sl),'自機',(int(x),int(y)),'cam',rd16(r,0x1bc),s16(rd16(r,0x1be)))
        if rd16(r,0x14ca)==0: dead=1; break
        if int(x)%400<4: ims.append(e.img().convert('RGB'))
    r=R(); print(' 着いた',(tx,ty),'cam',rd16(r,0x1bc),s16(rd16(r,0x1be)),'処理 %04X'%rd16(r,0x14ca),'時計',rd16(r,0x19c2),'場面',r[0x19d0])
    if dead or r[0x19d0]!=16: print('  止まった'); break
    if (tx,ty+24)==(10344,1384): open('st_sc16_boss.bin','wb').write(e.save())
sheet(ims[:80],'/tmp/s16a.png',cols=10,scale=0.5); open('st_sc16_end.bin','wb').write(e.save())
