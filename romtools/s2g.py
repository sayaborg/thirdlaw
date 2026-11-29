from inject import *
import numpy as np
A=np.load('scenes/scene_01_attr.npy')
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
base=open('st_stage2_fly.bin','rb').read()
def clear():
    r=R()
    for s in range(0x1578,0x17bc+0x3a*8,0x3a):
        if rd16(r,s): 
            for i in range(0x3a): w8(s+i,0)
def test(label,py,rock=None,keys=[],n=120,fix_hp=True):
    e.load(base); r=R(); cam=rd16(r,0x1bc)
    w16(0x14ec,120); w16(0x14f0,py)
    if rock:
        slot=0x1578
        r=R()
        while rd16(r,slot): slot+=0x3a
        inject(slot,0x9a6b,rock[0],rock[1],{})
    rows=[]
    for f in range(n):
        e.step(keys); 
        if fix_hp: w16(0x14d4,256)
        r=R(); rows.append((f,rd16(r,0x14ec),rd16(r,0x14f0),round(s32(r,0x14ca+0x18,0x14ca+0x1a),3),round(s32(r,0x14ca+0x1c,0x14ca+0x1e),3),hex(rd16(r,0x14ca)),rd16(r,0x14d4), (rd16(r,slot+0x22),rd16(r,slot+0x26),rd16(r,slot+0xa),hex(rd16(r,slot))) if rock else None))
    print('==',label)
    last=None
    for row in rows:
        k=(row[1],row[2],row[5])
        if last is None or k!=last[0] : 
            if last is None or abs(row[1]-last[1])>0 or row[5]!=last[2]: print('  ',row)
        last=(k,row[1],row[5])
    return e.img().convert('RGB')
ims=[]
ims.append(test('岩が正面から来る（自機は静止）',150,rock=(300,150)))
ims.append(test('岩が来る、右を押し続ける',150,rock=(300,150),keys=['RIGHT']))
ims.append(test('岩が斜め下から（y+20）',150,rock=(300,170)))
ims.append(test('耐久力を固定しない',150,rock=(300,150),fix_hp=False))
S=Image.new('RGB',(256*4,224))
for i,sc in enumerate(ims): S.paste(sc,(i*256,0))
S.save('/tmp/s2g.png')
