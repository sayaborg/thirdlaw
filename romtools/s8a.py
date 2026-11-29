from u4 import *
def survey(n,label,ims,tag):
    seen={}; lc=None; stall=0; lastsc=R()[0x19d0]; print('==',label)
    for f in range(n):
        r=R(); w16(0x14d4,256); k=['B'] if (stall>300 and stall%8<4) else []
        e.step(k); r=R(); c=rd16(r,0x19c2)
        if c==lc:
            stall+=1
            if stall==100 or (stall>100 and stall%150==0 and len(ims)<60): ims.append(e.img().convert('RGB'))
            if stall==100: print(' f',f,'時計',c,'で止まった')
        else: stall=0
        lc=c
        for sl in slots(r):
            h=rd16(r,sl)
            if h not in seen: seen[h]=1; print('  f',f,'時計',c,'新しい敵',desc(r,sl))
        if r[0x19d0]!=lastsc: print('f',f,'場面',lastsc,'→',r[0x19d0],'時計',c); lastsc=r[0x19d0]; open('st_sc%02d_%s.bin'%(lastsc,tag),'wb').write(e.save()); ims.append(e.img().convert('RGB'))
        if f%600==0: print(' f',f,'場面',r[0x19d0],'時計',c,'自機',P(r),'処理 %04X'%rd16(r,0x14ca),'grav %04X'%rd16(r,0x1958),'敵',[(('%04X'%rd16(r,s)),s16(rd16(r,s+0xa))) for s in slots(r)]); ims.append(e.img().convert('RGB'))
ims=[]; e.load(open('st_sc07_after.bin','rb').read())
survey(5400,'場面 8：何もしない 90 秒',ims,'idle'); sheet(ims,'/tmp/s8a.png',cols=8,scale=0.5)
ims=[]; e.load(open('st_sc07_after.bin','rb').read())
r=R(); 
for sl in slots(r):
    if rd16(r,sl) in (0xBAC4,0xBB5F): w16(sl+0xa,0xffff)
survey(3000,'場面 8：シャトルの部品 4 つを −1 にした',ims,'kill'); sheet(ims,'/tmp/s8b.png',cols=8,scale=0.5)
