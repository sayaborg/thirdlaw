from inject import *
def s16(v): return v-65536 if v>=32768 else v
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
e.load(open('st_s2_bossarea.bin','rb').read()); ims=[]; last={}
for f in range(900):
    r=R(); w16(0x14d4,256); pass
    e.step(['B'] if (r[0x3ce]==1 and f%8<4) else []); r=R()
    for s in range(0x1578,0x1578+0x3a*24,0x3a):
        h=rd16(r,s)
        if h in (0xb060,0xaf07) or (h and h!=last.get(s) and h not in (0xb17d,)):
            if h!=last.get(s) or f%60==0: print(f,'%04X'%s,'%04X'%h,'pos',s16(rd16(r,s+0x22)),s16(rd16(r,s+0x26)),'v %.2f %.2f'%(s32(r,s+0x18,s+0x1a),s32(r,s+0x1c,s+0x1e)),'hp',s16(rd16(r,s+0xa)),'t',rd16(r,s+0x12),' '.join('%04X'%rd16(r,s+o) for o in range(0x28,0x3a,2)))
        last[s]=h
    if f==5:
        for s in range(0x1578,0x1578+0x3a*24,0x3a):
            if rd16(r,s)==0xb17d: print('  seg','%04X'%s,s16(rd16(r,s+0x22)),s16(rd16(r,s+0x26)),'hp',rd16(r,s+0xa),' '.join('%04X'%rd16(r,s+o) for o in range(0x28,0x3a,2)))
    if f%60==0: ims.append(e.img().convert('RGB'))
    nsh=sum(1 for s in range(0x1286,0x14ca,0x3a) if rd16(r,s))
S=Image.new('RGB',(256*5,224*3))
for i,sc in enumerate(ims[:15]): S.paste(sc,((i%5)*256,(i//5)*224))
S.save('/tmp/s2p.png'); print('cam',rd16(r,0x1bc),rd16(r,0x1be),'grav',hex(rd16(r,0x1958)),hex(rd16(r,0x14ca)))
