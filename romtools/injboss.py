from inject import *
for t in (0x9928,0x993a): print(hex(t),[hex(RW(t+i*2)) for i in range(9)])
e.load(open('st_v2.bin','rb').read()); e.run(20); r=R()
inject(0x1578,0x9928,170,110,{0x28:0x40,0x1c:0xE400,0x1e:0xFFFF,0x2a:0,0x2c:0x30})
inject(0x15b2,0x993a,170,110,{0x38:0x1578})
out=[]; log=[]
for f in range(900):
    e.step([]); r=R()
    if f%150==20: out.append((sprites_only(),e.img().convert('RGB')))
    if f%30==0: log.append((f,hex(rd16(r,0x1578)),rd16(r,0x1578+0x22),rd16(r,0x1578+0x26),rd16(r,0x1578+0xa),hex(rd16(r,0x15b2)),rd16(r,0x15b2+0x22),rd16(r,0x15b2+0x26),rd16(r,0x14d4)))
for l in log: print(l)
S=Image.new('RGB',(256*6,224*2),(50,30,70))
for i,(sp,sc) in enumerate(out[:6]): S.paste(sc,(i*256,0)); S.paste(sp,(i*256,224),sp)
S.save('/tmp/boss.png')
