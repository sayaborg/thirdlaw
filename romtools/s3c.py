from inject import *
import numpy as np
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
def s16(v): return v-65536 if v>=32768 else v
base=open('st_sc02_15.bin','rb').read()
def run(seq,label):
    e.load(base); print('==',label)
    for keys,n in seq:
        rows=[]
        for i in range(n):
            e.step(keys); w16(0x14d4,256); r=R()
            rows.append((rd16(r,0x1bc),rd16(r,0x1be),s16(rd16(r,0x14ec)),s16(rd16(r,0x14f0)),s32(r,0x14ca+0x18,0x14ca+0x1a),s32(r,0x14ca+0x1c,0x14ca+0x1e),rd16(r,0x14ca)))
        a=np.array(rows,float)
        print('  %-10s %3d f| cam (%d,%d)→(%d,%d) scr (%d,%d)→(%d,%d) | vx %.3f→%.3f vy %.3f→%.3f | dvx %s dvy %s | %s'%('+'.join(keys) or '-',n,a[0,0],a[0,1],a[-1,0],a[-1,1],a[0,2],a[0,3],a[-1,2],a[-1,3],a[0,4],a[-1,4],a[0,5],a[-1,5],np.round(np.diff(a[:4,4]),3).tolist(),np.round(np.diff(a[:4,5]),3).tolist(),sorted(set(hex(int(v)) for v in a[:,6]))))
run([([],30),(['RIGHT'],40),([],40),(['LEFT'],80),([],60),(['LEFT'],60)],'左右')
run([([],10),(['DOWN'],120),([],60),(['UP'],200),([],40)],'上下')
run([([],10),(['DOWN'],400),(['RIGHT'],300)],'下へずっと')
run([([],10),(['B'],60),([],60),(['A'],30),(['R'],30),(['L','DOWN'],30)],'ボタン')
