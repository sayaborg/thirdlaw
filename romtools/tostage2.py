from inject import *
e.load(open('st_boss_real.bin','rb').read()); kills=[700,1000]; out=[]; saved=False
def boss(r):
    for s in range(0x1504,0x17bc,0x3a):
        if rd16(r,s) in (0xa9d0,0xa9e5,0xaabc): return s
for f in range(6000):
    r=R(); dl=(rd16(r,0x3ce)&0xff)==1; sc=rd16(r,0x19d0)&0xff
    keys=(['B'] if f%8<4 else []) if dl else []
    if f>1700 and rd16(r,0x14ca)==0: keys=['START'] if f%40<4 else (['B'] if f%40 in (20,21,22) else [])
    e.step(keys); r=R()
    if f<1700: w16(0x14d4,232)
    s=boss(r)
    if f in kills and s: w16(s+0x0a,0xffff)
    if f>1700 and rd16(r,0x14ca)!=0 and not saved and (rd16(r,0x3ce)&0xff)==64:
        saved=True; f0=f; open('st_stage2.bin','wb').write(e.save()); print('stage2 play at frame',f,'scene',rd16(r,0x19d0)&0xff,'cam',rd16(r,0x1bc),rd16(r,0x1be),'gravity',hex(rd16(r,0x1958)),'hp',rd16(r,0x14d4),'player scr',rd16(r,0x14ec),rd16(r,0x14f0),'map w',rd16(r,0x1a50),'cam lim',rd16(r,0x1a4c),rd16(r,0x1a4e))
    if f>1700 and f%250==0 and len(out)<12: out.append(e.img().convert('RGB'))
    if saved and f>f0+600: break
S=Image.new('RGB',(256*6,224*2))
for i,sc in enumerate(out): S.paste(sc,((i%6)*256,(i//6)*224))
S.save('/tmp/stage2.png'); print('frames',f,'saved',saved)
