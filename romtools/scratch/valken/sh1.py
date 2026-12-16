from inject import *
def s16(v): return v-65536 if v>=32768 else v
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
ims=[]
# 1) 地上：各ボタンを押したときの見た目と状態
for btn in ([],['L'],['R'],['X']):
    e.load(open('st_v2.bin','rb').read()); e.run(20)
    for f in range(40): e.step(btn)
    r=R(); print('stage1',btn,'handler %04X'%rd16(r,0x14ca),'+0E..+16',' '.join('%04X'%rd16(r,0x14ca+o) for o in (0x0e,0x10,0x12,0x14,0x16)),'+28..+38',' '.join('%04X'%rd16(r,0x14ca+o) for o in range(0x28,0x3a,2)))
    ims.append(e.img().convert('RGB').crop((40,90,170,200)))
# 2) 無重力（ポッド）：ミサイルの敵を置いて、L を押す／押さないで耐久力を比べる
for btn in ([],['L'],['L','LEFT'],['Y']):
    e.load(open('st_stage2_fly.bin','rb').read()); r=R(); slot=[s for s in range(0x1578,0x17bc,0x3a) if rd16(r,s)==0][0]
    inject(slot,0x9a85,220,112,{}); hp=[]; v=[]
    for f in range(420):
        w16(0x14ec,90); w16(0x14f0,112); e.step(btn); r=R(); hp.append(rd16(r,0x14d4)); v.append(round(s32(r,0x14ca+0x18,0x14ca+0x1a),2))
        if f==150: ims.append(e.img().convert('RGB').crop((30,60,160,170)))
    ch=[(i,hp[i-1],hp[i],v[i-1],v[i]) for i in range(1,len(hp)) if hp[i]!=hp[i-1]]
    print('stage2',btn,'耐久 256 →',hp[-1],'変化',ch[:8])
S=Image.new('RGB',(130*8,110))
for i,im in enumerate(ims): S.paste(im,(i*130,0))
S=S.resize((S.width*2,S.height*2),Image.NEAREST); S.save('/tmp/sh1.png')
