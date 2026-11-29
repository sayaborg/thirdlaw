from inject import *
import numpy as np
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
def s16(v): return v-65536 if v>=32768 else v
def clr():
    for s in range(0x1578,0x17bc,0x3a): w16(s,0)
landed=open('st_s3_landed.bin','rb').read()
def run(seq,label,every=None,base=landed):
    e.load(base); print('==',label)
    for keys,n in seq:
        rows=[]
        for i in range(n):
            clr(); e.step(keys); w16(0x14d4,256); r=R()
            rows.append((rd16(r,0x1bc)+s16(rd16(r,0x14ec)),rd16(r,0x1be)+s16(rd16(r,0x14f0)),s32(r,0x14ca+0x18,0x14ca+0x1a),s32(r,0x14ca+0x1c,0x14ca+0x1e),rd16(r,0x14ca),rd16(r,0x1958),rd16(r,0x1962)))
            if every and i%every==0: print('     ',i,rows[-1][:4],hex(rows[-1][4]))
        a=np.array(rows,float)
        print('  %-10s %3d f| pos (%d,%d)→(%d,%d) | vx %.3f→%.3f (max|%.3f|) vy %.3f→%.3f (min %.3f max %.3f)| dvx %s dvy %s | %s fuel %d→%d'%('+'.join(keys) or '-',n,a[0,0],a[0,1],a[-1,0],a[-1,1],a[0,2],a[-1,2],abs(a[:,2]).max(),a[0,3],a[-1,3],a[:,3].min(),a[:,3].max(),np.round(np.diff(a[:4,2]),3).tolist(),np.round(np.diff(a[:4,3]),3).tolist(),[hex(int(v)) for v in dict.fromkeys(a[:,4])],a[0,6],a[-1,6]))
if __name__=='__main__':
    run([(['RIGHT'],40),([],60),(['LEFT'],100),([],60)],'船の上で歩く')
    run([(['B'],3),([],120),(['DOWN'],60),([],100)],'B 短押し')
    run([(['B'],60),([],60),(['UP'],60),([],30)],'B 長押し → 上')
    run([(['RIGHT','A'],60),([],60),(['A'],60)],'ダッシュ')
    run([(['DOWN'],30),(['DOWN','B'],5),([],30)],'しゃがみ')
    run([(['B'],3),([],20),(['RIGHT'],30),(['RIGHT','DOWN'],40),([],40),(['UP','LEFT'],60),([],20)],'浮いてから斜め')
