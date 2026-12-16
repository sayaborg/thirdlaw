from inject import *
import numpy as np
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
def s16(v): return v-65536 if v>=32768 else v
e.load(open('st_sc02_15.bin','rb').read())
for i in range(140): e.step(['DOWN']); w16(0x14d4,256)
for i in range(60): e.step([]); w16(0x14d4,256)
landed=e.save(); open('st_s3_landed.bin','wb').write(landed)
def run(seq,label,every=None):
    e.load(landed); print('==',label); ims=[]
    for keys,n in seq:
        rows=[]
        for i in range(n):
            e.step(keys); w16(0x14d4,256); r=R()
            rows.append((rd16(r,0x1bc)+s16(rd16(r,0x14ec)),rd16(r,0x1be)+s16(rd16(r,0x14f0)),s32(r,0x14ca+0x18,0x14ca+0x1a),s32(r,0x14ca+0x1c,0x14ca+0x1e),rd16(r,0x14ca),rd16(r,0x1958),rd16(r,0x1962)))
            if every and i%every==0: print('     ',i,rows[-1][:4],hex(rows[-1][4]))
        a=np.array(rows,float)
        print('  %-10s %3d f| pos (%d,%d)→(%d,%d) | vx %.3f→%.3f (max|%.3f|) vy %.3f→%.3f (min %.3f)| dvx %s dvy %s | %s g %x fuel %d→%d'%('+'.join(keys) or '-',n,a[0,0],a[0,1],a[-1,0],a[-1,1],a[0,2],a[-1,2],abs(a[:,2]).max(),a[0,3],a[-1,3],a[:,3].min(),np.round(np.diff(a[:4,2]),3).tolist(),np.round(np.diff(a[:4,3]),3).tolist(),[hex(int(v)) for v in dict.fromkeys(a[:,4])],int(a[-1,5]),a[0,6],a[-1,6]))
        ims.append(e.img().convert('RGB'))
    return ims
i1=run([(['RIGHT'],120),([],40),(['LEFT'],60),([],30)],'船の上で歩く')
i2=run([(['B'],3),([],120),(['DOWN'],60)],'B 短押し')
i3=run([(['B'],60),([],60)],'B 長押し')
i4=run([(['RIGHT','A'],90),([],60)],'ダッシュ')
i5=run([(['LEFT'],400)],'左へ歩き続ける（端から出る）',every=40)
ims=i1+i2+i3+i4+i5
S=Image.new('RGB',(256*6,224*((len(ims)+5)//6)))
for i,sc in enumerate(ims): S.paste(sc,((i%6)*256,(i//6)*224))
S.save('/tmp/s3d.png')
