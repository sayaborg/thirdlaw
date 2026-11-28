from inject import *
import numpy as np
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
def run(seq,label):
    e.load(open('st_stage2.bin','rb').read()); rows=[]; f=0
    for g in range(900):
        r=R()
        if rd16(r,0x14ca)==0x8c31: break
        e.step(['B'] if ((rd16(r,0x3ce)&0xff)==1 and g%8<4) else [])
    for g in range(20): e.step([])
    for keys,n in [([],0)]+seq:
        for i in range(n):
            e.step(keys); w16(0x14d4,256); r=R()
            sx=rd16(r,0x14ec)+rd16(r,0x14ea)/65536; sy=rd16(r,0x14f0)+rd16(r,0x14ee)/65536
            rows.append((sx,sy,s32(r,0x14ca+0x18,0x14ca+0x1a),s32(r,0x14ca+0x1c,0x14ca+0x1e),rd16(r,0x1bc),rd16(r,0x14ca),rd16(r,0x14ca+0xe),rd16(r,0x1962))); f+=1
    a=np.array(rows,dtype=float); k=0; print('  発進が終わったフレーム',g)
    print('==',label)
    for keys,n in seq:
        s=a[k:k+n]; dx=np.diff(s[:,0]); dy=np.diff(s[:,1])
        print('  %-9s %2d f|画面 dx %.2f→%.2f [%.2f,%.2f] dy %.2f→%.2f [%.2f,%.2f]|vx %.3f→%.3f vy %.3f→%.3f|dv x %s y %s|cam %.2f|%s 向き%s 燃料%d→%d'%('+'.join(keys) or '-',n,dx[0],dx[-1],dx.min(),dx.max(),dy[0],dy[-1],dy.min(),dy.max(),s[0,2],s[-1,2],s[0,3],s[-1,3],np.round(np.diff(s[:5,2]),3).tolist(),np.round(np.diff(s[:5,3]),3).tolist(),(s[-1,4]-s[0,4])/(n-1),sorted(set(hex(int(v)) for v in s[:,5])),sorted(set(hex(int(v)) for v in s[:,6])),s[0,7],s[-1,7]))
        k+=n
run([([],60),(['RIGHT'],70),([],80),(['LEFT'],70),([],80)],'左右')
run([([],30),(['UP'],60),([],80),(['DOWN'],70),([],80)],'上下')
run([([],30),(['RIGHT','UP'],50),([],60)],'斜め')
run([([],30),(['B'],60),([],60),(['A'],60),([],60)],'B と A')
run([([],30),(['RIGHT','A'],50),([],60),(['L'],40),(['R'],40)],'A＋右、L、R')
