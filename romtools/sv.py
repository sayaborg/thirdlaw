from u4 import *
def survey(n,label,ims,tag,keys=lambda f:[],every=600,stopsc=True):
    seen={}; lc=None; stall=0; lastsc=R()[0x19d0]; print('==',label)
    for f in range(n):
        r=R(); w16(0x14d4,256); k=['B'] if (stall>300 and stall%8<4) else list(keys(f))
        e.step(k); r=R(); c=rd16(r,0x19c2)
        if c==lc:
            stall+=1
            if stall==100 or (stall>100 and stall%150==0 and len(ims)<70): ims.append(e.img().convert('RGB'))
            if stall==100: print(' f',f,'時計',c,'で止まった')
        else: stall=0
        lc=c
        for sl in slots(r):
            h=rd16(r,sl)
            if h not in seen: seen[h]=1; print('  f',f,'時計',c,'新しい敵',desc(r,sl),'画面(%d,%d)'%(s16(rd16(r,sl+0x22)),s16(rd16(r,sl+0x26))))
        if r[0x19d0]!=lastsc:
            print('f',f,'場面',lastsc,'→',r[0x19d0],'時計',c); lastsc=r[0x19d0]; open('st_sc%02d_%s.bin'%(lastsc,tag),'wb').write(e.save()); ims.append(e.img().convert('RGB'))
            if stopsc: return f
        if f%every==0: print(' f',f,'場面',r[0x19d0],'時計',c,'自機',P(r),'処理 %04X'%rd16(r,0x14ca),'cam',rd16(r,0x1bc),s16(rd16(r,0x1be)),'範囲',[s16(rd16(r,a)) for a in range(0x19c4,0x19cc,2)],'grav %04X'%rd16(r,0x1958),'敵',[(('%04X'%rd16(r,s)),s16(rd16(r,s+0xa))) for s in slots(r)]); ims.append(e.img().convert('RGB'))
    return n
