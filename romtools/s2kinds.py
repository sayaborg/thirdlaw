from inject import *
import json
k=json.load(open('scenes/kinds.json'))
e.load(open('st_stage2.bin','rb').read())
for g in range(900):
    r=R()
    if rd16(r,0x14ca)==0x8c31: break
    e.step(['B'] if ((rd16(r,0x3ce)&0xff)==1 and g%8<4) else [])
for g in range(30): e.step(['RIGHT'] if g<10 else [])
base=e.save(); open('st_stage2_fly.bin','wb').write(base)
r=R(); print('fly state: cam',rd16(r,0x1bc),rd16(r,0x1be),'player scr',rd16(r,0x14ec),rd16(r,0x14f0))
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
tiles=[]
for kind in (0x1c,0x1e,0x22,0x24,0x26,0x28,0x2a):
    t=k[str(kind)]['templates'][0]['tpl']
    e.load(base); r=R(); slot=None
    for s in range(0x1578,0x17bc,0x3a):
        if rd16(r,s)==0: slot=s; break
    inject(slot,t,230,100,{})
    tr=[]; ims=[]; nshot=0
    for f in range(120):
        e.step([]); w16(0x14d4,256); r=R(); cam=rd16(r,0x1bc)
        if rd16(r,slot): tr.append((f,hex(rd16(r,slot)),rd16(r,slot+0x22),rd16(r,slot+0x26),round(s32(r,slot+0x18,slot+0x1a),3),round(s32(r,slot+0x1c,slot+0x1e),3),rd16(r,slot+0xa)))
        if f in (6,30,60): ims.append(sprites_only())
        nshot=max(nshot,sum(1 for s in range(0x1286,0x14ca,0x3a) if rd16(r,s)))
    print('kind %02X tpl %04X HP %d: alive %d f | %s | enemy shots max %d'%(kind,t,k[str(kind)]['templates'][0]['hp'],len(tr),[tr[i] for i in (0,min(20,len(tr)-1),min(50,len(tr)-1),len(tr)-1)] if tr else None,nshot))
    tiles.append(ims)
S=Image.new('RGB',(256*3,224*len(tiles)),(50,30,70))
for j,ims in enumerate(tiles):
    for i,im in enumerate(ims): S.paste(im,(i*256,j*224),im)
S.save('/tmp/s2kinds.png'); print(S.size)
