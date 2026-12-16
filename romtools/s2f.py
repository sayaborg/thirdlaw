from inject import *
import numpy as np
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
e.load(open('st_v2.bin','rb').read()); e.run(30); r=R(); print('stage1 handler',hex(rd16(r,0x14ca)),'grav',hex(rd16(r,0x1958)))
base=open('st_s2_inside.bin','rb').read()
def run(seq,label):
    e.load(base); print('==',label)
    for keys,n in seq:
        rows=[]
        for i in range(n):
            e.step(keys); w16(0x14d4,256); r=R()
            rows.append((rd16(r,0x1bc)+rd16(r,0x14ec),rd16(r,0x1be)+rd16(r,0x14f0),s32(r,0x14ca+0x18,0x14ca+0x1a),s32(r,0x14ca+0x1c,0x14ca+0x1e),rd16(r,0x14ca),rd16(r,0x1962),rd16(r,0x1958)))
        a=np.array(rows,float)
        print('  %-10s %3d f| x %d→%d y %d→%d | vx %.3f→%.3f (max %.3f) vy %.3f→%.3f (min %.3f max %.3f)| dvx %s dvy %s | %s fuel %d→%d'%('+'.join(keys) or '-',n,a[0,0],a[-1,0],a[0,1],a[-1,1],a[0,2],a[-1,2],abs(a[:,2]).max(),a[0,3],a[-1,3],a[:,3].min(),a[:,3].max(),np.round(np.diff(a[:4,2]),3).tolist(),np.round(np.diff(a[:4,3]),3).tolist(),sorted(set(hex(int(v)) for v in a[:,4])),a[0,5],a[-1,5]))
    return e.img().convert('RGB')
ims=[run([([],40),(['RIGHT'],60),([],60),(['LEFT'],40),([],40)],'左右'),
 run([([],10),(['B'],90),([],120)],'B 押し続け'),
 run([([],10),(['B'],4),([],200)],'B 短押し'),
 run([([],10),(['RIGHT','B'],60),([],100)],'右＋B'),
 run([([],10),(['UP'],40),(['DOWN'],40),(['A'],40),(['RIGHT','A'],60),([],60)],'上下・A')]
S=Image.new('RGB',(256*5,224))
for i,sc in enumerate(ims): S.paste(sc,(i*256,0))
S.save('/tmp/s2f.png')
