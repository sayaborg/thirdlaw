from inject import *
e.load(open('st_live_5000.bin','rb').read()); r=R(); print('start cam',rd16(r,0x1bc),rd16(r,0x1be),'hp',rd16(r,0x14d4))
out=[]; hit=None
for f in range(4000):
    keys=['RIGHT','Y']
    if (f//40)%3==0: keys.append('B')
    r=R()
    if rd16(r,0x3ce)==1: keys=['B'] if f%8<4 else []   # 会話を送る
    w16(0x14d4,232)
    e.step(keys); r=R()
    if f%100==0: print(f,'cam',rd16(r,0x1bc),rd16(r,0x1be),'lock',rd16(r,0x19c8),'dlg',rd16(r,0x3ce),'slots',[hex(rd16(r,s)) for s in (0x1578,0x15b2,0x15ec)])
    if hit is None and any(rd16(r,s)==0xa9d0 for s in range(0x1504,0x17bc,0x3a)): hit=f; open('st_boss0.bin','wb').write(e.save()); print('BOSS at',f)
    if hit is not None and (f-hit) in (30,150,300,450,600,750): out.append((sprites_only(),e.img().convert('RGB')))
    if hit is not None and f-hit>800: break
if out:
    S=Image.new('RGB',(256*6,224*2),(50,30,70))
    for i,(sp,sc) in enumerate(out[:6]): S.paste(sc,(i*256,0)); S.paste(sp,(i*256,224),sp)
    S.save('/tmp/boss2.png')
