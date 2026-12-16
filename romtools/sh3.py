from inject import *
def s16(v): return v-65536 if v>=32768 else v
ims=[]
for label,btn,ex in (('前から・何もしない',[],230),('前から・R',['R'],230),('後ろから・何もしない',[],10),('後ろから・R',['R'],10),('前から・R+Y',['R','Y'],230),('前から・R+右',['R','RIGHT'],230),('前から・R+B',['R','B'],230)):
    e.load(open('st_v2.bin','rb').read()); e.run(20); r=R(); slot=[s for s in range(0x1578,0x17bc,0x3a) if rd16(r,s)==0][0]
    x0=rd16(r,0x1bc)+s16(rd16(r,0x14ec)); y0=s16(rd16(r,0x14f0))
    inject(slot,0x9a85,ex,y0-20,{}); hp=[]; hs=[]; ys=[]
    nobj0=sum(1 for s in range(0x1000,0x1286,0x3a) if rd16(r,s))
    mx=0
    for f in range(420):
        w16(slot+0x22,ex); w16(slot+0x26,y0-20); w16(slot+0x36,ex); w16(slot+0x38,y0-20); w16(slot+0x12,10)
        e.step(btn); r=R(); hp.append(rd16(r,0x14d4)); hs.append('%04X'%rd16(r,0x14ca)); ys.append(s16(rd16(r,0x14f0)))
        mx=max(mx,sum(1 for s in range(0x1000,0x1286,0x3a) if rd16(r,s)))
        if f==200: ims.append(e.img().convert('RGB').crop((0,60,256,200)))
    x1=rd16(r,0x1bc)+s16(rd16(r,0x14ec))
    print(label,'耐久 %d →'%hp[0],hp[-1],'被弾',len([i for i in range(1,len(hp)) if hp[i]<hp[i-1]]),'回 | 処理',sorted(set(hs)),'| 横に動いた',x1-x0,'px | 高さの変化',min(ys)-y0,'| 物体の数 最大',mx,'（最初',nobj0,'）')
S=Image.new('RGB',(256*4,140*2))
for i,im in enumerate(ims[:8]): S.paste(im,((i%4)*256,(i//4)*140))
S.save('/tmp/sh3.png')
