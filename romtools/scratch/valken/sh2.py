from inject import *
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
ims=[]
for label,btn,ex,px in (('前から・何もしない',[],220,90),('前から・R',['R'],220,90),('後ろから・何もしない',[],30,170),('後ろから・R',['R'],30,170),('前から・R+Y',['R','Y'],220,90)):
    e.load(open('st_stage2_fly.bin','rb').read()); r=R(); slot=[s for s in range(0x1578,0x17bc,0x3a) if rd16(r,s)==0][0]
    inject(slot,0x9a85,ex,112,{}); hp=[]; hs=set(); nshot=0; seen={}
    for f in range(420):
        w16(0x14ec,px); w16(0x14f0,112); w16(slot+0x22,ex); w16(slot+0x36,ex); e.step(btn); r=R(); hp.append(rd16(r,0x14d4)); hs.add('%04X'%rd16(r,0x14ca))
        for s in range(0x1000,0x1286,0x3a):
            h=rd16(r,s)
            if h and seen.get(s)!=h: nshot+=1
            seen[s]=h
        if f==150: ims.append(e.img().convert('RGB').crop((px-70,60,px+70,170)))
    print(label,'耐久 256 →',hp[-1],'被弾の時刻',[i for i in range(1,len(hp)) if hp[i]!=hp[i-1]],'自機の処理',sorted(hs),'自機の弾らしき物',nshot)
S=Image.new('RGB',(140*5,110))
for i,im in enumerate(ims): S.paste(im,(i*140,0))
S=S.resize((S.width*2,S.height*2),Image.NEAREST); S.save('/tmp/sh2.png')
