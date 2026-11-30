from inject import *
import numpy as np, json
A=np.load('scenes/scene_01_attr.npy')
W,H,K=5888,480,7
acc=np.zeros((K,H,W,3),np.uint8); cnt=np.zeros((H,W),np.uint8)
def s16(v): return v-65536 if v>=32768 else v
def grab(top=36):
    r=R(); cx,cy=rd16(r,0x1bc),rd16(r,0x1be)
    if cx>W-256: return
    scr=np.array(e.img().convert('RGB')); sp=np.array(sprites_only())[...,3]>0
    # スプライトの周り 1px も除く
    m=sp.copy(); m[1:]|=sp[:-1]; m[:-1]|=sp[1:]; m[:,1:]|=sp[:,:-1]; m[:,:-1]|=sp[:,1:]
    ys,xs=np.nonzero(~m[top:224]); ys=ys+top
    wy=ys+cy; wx=xs+cx; ok=(wy<H)&(wx<W); ys,xs,wy,wx=ys[ok],xs[ok],wy[ok],wx[ok]
    c=cnt[wy,wx]; ok=c<K; ys,xs,wy,wx,c=ys[ok],xs[ok],wy[ok],wx[ok],c[ok]
    acc[c,wy,wx]=scr[ys,xs]; cnt[wy,wx]=c+1
def freey(wx,cy):
    c=(wx//16)%368; best=None
    for sy in range(40,200,8):
        r0=(cy+sy)//16
        if all(A[min(29,max(0,rr)),(c+dc)%368]==0 for rr in range(r0-2,r0+3) for dc in (-2,-1,0,1,2,3)):
            if best is None or abs(sy-112)<abs(best-112): best=sy
    return best
spawn=[]; seen={}
def logobj(f,phase):
    r=R()
    for s in range(0x1578,0x1578+0x3a*24,0x3a):
        h=rd16(r,s)
        if h and seen.get(s)!=h and (seen.get(s,0)==0):
            spawn.append((phase,f,rd16(r,0x19cc),rd16(r,0x1bc),rd16(r,0x1be),'%04X'%h,s16(rd16(r,s+0x22)),s16(rd16(r,s+0x26)),rd16(r,s+0xa)))
        seen[s]=h
# 前半
e.load(open('st_stage2_fly.bin','rb').read()); same=0
for f in range(3200):
    r=R(); cam=rd16(r,0x1bc); cy=rd16(r,0x1be); y=freey(cam+100,cy)
    if y is not None: w16(0x14ec,100); w16(0x14f0,y)
    w16(0x14d4,256); e.step(['B'] if (r[0x3ce]==1 and f%8<4) else []); logobj(f,1)
    if f%2==0: grab()
    c2=rd16(R(),0x1bc); same=same+1 if c2==cam else 0
    if rd16(R(),0x14ca)==0x88e5: break
print('前半 終わり f',f,'cam',c2, flush=True)
# 後半：自機を画面の右寄りに固定してカメラを進める
phase=2; log=[]
def sweep(sx,sy,n,ph):
    last=None; still=0
    for f in range(n):
        r=R(); w16(0x14ec,sx); w16(0x14f0,sy); w16(0x14d4,256)
        w16(0x14ca+0x18,0); w16(0x14ca+0x1a,0); w16(0x14ca+0x1c,0); w16(0x14ca+0x1e,0)
        e.step(['B'] if (r[0x3ce]==1 and f%8<4) else []); logobj(f,ph)
        if f%2==0: grab()
        r=R(); k=(rd16(r,0x1bc),rd16(r,0x1be))
        still=still+1 if k==last else 0; last=k
        if f%200==0: print('  ',ph,f,'cam',k,'handler',hex(rd16(r,0x14ca)),flush=True)
        if still>240: break
        if rd16(r,0x14ca)==0: print('dead'); break
    return last
print(sweep(200,60,5000,2)); open('st_s2_right_top.bin','wb').write(e.save())
print(sweep(200,200,1500,3)); open('st_s2_right_bot.bin','wb').write(e.save())
print(sweep(40,200,5000,4))
print(sweep(40,60,1200,5))
np.save('/tmp/s2_cnt.npy',cnt)
out=np.zeros((H,W,3),np.uint8)
for k in range(1,K+1):
    m=cnt==k
    if m.any(): out[m]=np.median(acc[:k][:,m],axis=0).astype(np.uint8)
Image.fromarray(out).save('/tmp/s2_stitch.png'); json.dump(spawn,open('/tmp/s2_spawn.json','w'))
print('covered',(cnt>0).mean(), 'spawns',len(spawn))
