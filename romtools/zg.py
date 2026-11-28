from inject import *
import numpy as np
def vel(r):
    def s32(lo,hi): v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
    return s32(0x14ca+0x18,0x14ca+0x1a), s32(0x14ca+0x1c,0x14ca+0x1e)
def run(seq,label):
    e.load(open('st_stage2.bin','rb').read()); vs=[]; f=0; hs=set()
    for keys,n in seq:
        for i in range(n):
            r=R(); dl=(rd16(r,0x3ce)&0xff)==1
            e.step(['B'] if (dl and f%8<4) else ([] if dl else keys)); w16(0x14d4,256); r=R(); vs.append(vel(r)+(rd16(r,0x1bc)+rd16(r,0x14ec),rd16(r,0x1be)+rd16(r,0x14f0),dl)); hs.add(hex(rd16(r,0x14ca))); f+=1
    v=np.array([x[:4] for x in vs]); dl=sum(x[4] for x in vs)
    print('==',label,'| dialogue frames',dl,'| handlers',sorted(hs))
    k=0
    for keys,n in seq:
        seg=v[k:k+n]; ax=np.diff(seg[:,0]); ay=np.diff(seg[:,1])
        print('  %-14s %3d f: vx %.3f→%.3f (max %.3f, min %.3f) vy %.3f→%.3f (max %.3f, min %.3f) | first dv/f x %.4f y %.4f | mid dv/f x %.4f y %.4f | x %.0f→%.0f y %.0f→%.0f'%('+'.join(keys) or '-',n,seg[0,0],seg[-1,0],seg[:,0].max(),seg[:,0].min(),seg[0,1],seg[-1,1],seg[:,1].max(),seg[:,1].min(),ax[1] if n>2 else 0,ay[1] if n>2 else 0,ax[n//2] if n>2 else 0,ay[n//2] if n>2 else 0,seg[0,2],seg[-1,2],seg[0,3],seg[-1,3]))
        k+=n
W=[([],700)]   # 開始直後の会話と発進が終わるのを待つ
run(W+[(['RIGHT'],150),([],150),(['LEFT'],150),([],100)],'左右')
run(W+[(['UP'],150),([],150),(['DOWN'],150),([],100)],'上下')
run(W+[(['B'],150),([],150),(['RIGHT','B'],150),([],100)],'B（ジャンプ）')
run(W+[(['A'],100),([],100),(['RIGHT','A'],100),([],100)],'A（ダッシュ）')
run(W+[(['RIGHT','UP'],150),([],100)],'斜め')
