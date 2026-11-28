from inject import *
e.load(open('st_boss_real.bin','rb').read()); out=[]; log=[]; prev=None
def boss(r):
    for s in range(0x1504,0x17bc,0x3a):
        if rd16(r,s) in (0xa9d0,0xa9e5,0xaabc): return s
for f in range(3000):
    r=R(); dl=(rd16(r,0x3ce)&0xff)==1
    e.step((['B'] if f%8<4 else []) if dl else []); w16(0x14d4,232); r=R()
    s=boss(r); cam=(rd16(r,0x1bc),rd16(r,0x1be))
    if f==600 and s: w16(s+0x26,(90-cam[1])&0xffff); log.append((f,'本体を世界 y 90 へ移した'))
    st=(tuple(sorted(set(hex(rd16(r,q)) for q in range(0x1504,0x17bc,0x3a) if rd16(r,q)))), hex(rd16(r,0x14ca)), rd16(r,0x19d0)&0xff, rd16(r,0x202), rd16(r,0x3ce)&0xff)
    if st!=prev: log.append((f,'cam',cam,'objs',st[0],'player',st[1],'scene',st[2],'$0202',st[3],'dlg',st[4],'boss y',s and ((rd16(r,s+0x26)+cam[1])&0xffff),'hp',rd16(r,0x14d4))); prev=st
    if f>=600 and f%100==0 and len(out)<24: out.append(e.img().convert('RGB'))
for l in log[:40]: print(str(l)[:330])
S=Image.new('RGB',(256*8,224*3))
for i,sc in enumerate(out): S.paste(sc,((i%8)*256,(i//8)*224))
S.resize((S.width*3//4,S.height*3//4)).save('/tmp/bossfail.png')
