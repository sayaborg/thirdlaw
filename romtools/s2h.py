from inject import *
import numpy as np
A=np.load('scenes/scene_01_attr.npy')
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
base=open('st_stage2_fly.bin','rb').read()
def test(label,p,rock,keys,n=70,rv=None):
    e.load(base); w16(0x14ec,p[0]); w16(0x14f0,p[1])
    r=R(); slot=0x1578
    while rd16(r,slot): slot+=0x3a
    if rock: inject(slot,0x9a6b,rock[0],rock[1],{})
    prev=None; out=[]
    for f in range(n):
        e.step(keys); r=R()
        v=(round(s32(r,0x14ca+0x18,0x14ca+0x1a),3),round(s32(r,0x14ca+0x1c,0x14ca+0x1e),3)); hp=rd16(r,0x14d4)
        alive=rd16(r,slot)!=0 if rock else None
        if prev and (hp!=prev[2] or alive!=prev[3]):
            out.append('f%d 自機(%d,%d) v %s→%s 耐久 %d→%d 岩(%d,%d) %s'%(f,rd16(r,0x14ec),rd16(r,0x14f0),prev[1],v,prev[2],hp,prev[4][0],prev[4][1],'残る' if alive else '消える'))
        prev=(f,v,hp,alive,(rd16(r,slot+0x22),rd16(r,slot+0x26)))
    print('==',label,'|',' / '.join(out) or '接触なし', '| 最後 自機(%d,%d) v %s'%(rd16(r,0x14ec),rd16(r,0x14f0),v))
test('岩が左後ろ、左へ押す',(200,150),(150,150),['LEFT'])
test('岩が真下、下へ押す',(200,100),(215,150),['DOWN'])
test('岩が真上、上へ押す',(200,180),(215,130),['UP'])
test('岩が右、右へ押す',(100,150),(260,150),['RIGHT'])
test('岩の少し上を通る dy=16',(120,134),(300,150),[])
test('dy=24',(120,126),(300,150),[])
test('dy=32',(120,118),(300,150),[])
test('dy=-16',(120,166),(300,150),[])
test('dy=-24',(120,174),(300,150),[])
# 地形：自機の前方の地形を探す
r=R(); cam=rd16(R(),0x1bc)
e.load(base); cam=rd16(R(),0x1bc)
for c in range((cam+140)//16,(cam+900)//16):
    col=A[:14,c%368]
    if (col==0x98).sum()>=3:
        rows=[i for i in range(14) if col[i]==0x98]; print('地形の列',c,'x',c*16,'行',rows); break
ty=rows[len(rows)//2]*16+8
e.load(base); w16(0x14ec,120); w16(0x14f0,ty); out=[]
for f in range(400):
    e.step([]); r=R(); w16(0x14d4,256) if False else None
    out.append((f,rd16(r,0x1bc),rd16(r,0x14ec),rd16(r,0x14f0),round(s32(r,0x14ca+0x18,0x14ca+0x1a),3),rd16(r,0x14d4),hex(rd16(r,0x14ca))))
ch=[o for i,o in enumerate(out) if i and (o[2]!=out[i-1][2] or o[5]!=out[i-1][5] or o[6]!=out[i-1][6])]
print('地形に流される（y=%d）:'%ty); 
for o in ch[:6]+ch[-8:]: print('  ',o)
e.shot('/tmp/s2h.png')
