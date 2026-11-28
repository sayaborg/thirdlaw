from inject import *
e.load(open('st_boss_real.bin','rb').read()); out=[]; log=[]; prev=None; kills=[700,1000]
def boss(r):
    for s in range(0x1504,0x17bc,0x3a):
        if rd16(r,s) in (0xa9d0,0xa9e5,0xaabc): return s
    return None
for f in range(4200):
    r=R(); dl=(rd16(r,0x3ce)&0xff)==1
    e.step((['B'] if f%8<4 else []) if dl else []); w16(0x14d4,232); r=R()
    s=boss(r)
    if f in kills and s: w16(s+0x0a,0xffff); log.append((f,'HP を負にした'))
    cam=(rd16(r,0x1bc),rd16(r,0x1be))
    st=(tuple(sorted(set(hex(rd16(r,q)) for q in range(0x1504,0x17bc,0x3a) if rd16(r,q)))), hex(rd16(r,0x14ca)), rd16(r,0x19d0)&0xff, rd16(r,0x7a))
    if st!=prev: log.append((f,'cam',cam,'objs',st[0],'player handler',st[1],'scene',st[2],'$7A',st[3], 'boss',(s and ((rd16(r,s+0x22)+cam[0])&0xffff,(rd16(r,s+0x26)+cam[1])&0xffff,rd16(r,s+0xa),hex(rd16(r,s+0x1c)),hex(rd16(r,s+0x1e)),rd16(r,s+0x2a))))); prev=st
    if f%60==0 and f>=990 and len(out)<36: out.append(e.img().convert('RGB'))
    if f%300==0: log.append((f,'cam',cam,'pl',cam[0]+rd16(r,0x14ec),cam[1]+rd16(r,0x14f0),'dlg',rd16(r,0x3ce)&0xff,'boss',s and ((rd16(r,s+0x26)+cam[1])&0xffff,rd16(r,s+0xa))))
for l in log: print(str(l)[:400])
S=Image.new('RGB',(256*9,224*4))
for i,sc in enumerate(out): S.paste(sc,((i%9)*256,(i//9)*224))
S.resize((S.width*2//3,S.height*2//3)).save('/tmp/bosskill.png')
