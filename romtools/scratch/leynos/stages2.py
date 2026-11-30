from stages import *
ims=[]
for n in range(1,8):
    e,f=jump(n)
    for k in range(900): e.step(['C'] if k%30<3 else [])
    for k in range(600):
        m=mem(e)
        if (w16(m,0x8000)<<16|w16(m,0x8002)) in MAIN and w16(m,0x8076)>200: break
        e.step(['START'] if (k%60<3 and (w16(m,0x8000)<<16|w16(m,0x8002))==0x12872) else ['C'] if k%30<3 else [])
    m=mem(e); print('面',n+1,'経過フレーム',w16(m,0x8076),'仕事 %X'%(w16(m,0x8000)<<16|w16(m,0x8002)),'画面',w16(m,0xF096),w16(m,0xF098),'自機 画面上',w16(m,0xB03C),w16(m,0xB038),'耐久',int(m[0xB044]),'出やすさ',w16(m,0xF0BC))
    open('st_stage%d_play.bin'%(n+1),'wb').write(e.save()); ims.append(e.img())
sheet(ims,4,'/tmp/view/stages_play.png',1)
