import probe2, numpy as np, json, sys
from probe2 import *
from collections import defaultdict, Counter
probe2.st=open('st_live_5000.bin','rb').read()
BASE=0x14ca; SZ=0x3a
def s16(v): return v-65536 if v>=32768 else v
def slots(r):
    out={}
    for k in range(0,17):
        a=BASE+k*SZ; h=rd16(r,a)
        if h==0 or rd16(r,a+2)!=0x8283: continue
        out[k]=dict(h=h,hp=rd16(r,a+0xa),x=s16(rd16(r,a+0x22)),y=s16(rd16(r,a+0x26)),w=[rd16(r,a+2*i) for i in range(29)])
    return out
def watch(px,py,frames=600,keys=lambda f:[]):
    probe2.setup(px,py); tracks=defaultdict(list); hp=[]
    for f in range(frames):
        e.step(keys(f)); r=R(); camx,camy=rd16(r,0x1bc),rd16(r,0x1be); hp.append(rd16(r,0x14d4))
        for k,o in slots(r).items():
            if k==0: continue
            tracks[(k,o['h'])].append((f,camx+o['x'],camy+o['y'],o['hp']))
    return tracks,hp
def summarize(tracks,hp):
    # 連続した区間ごと（同じスロット・同じ処理）に、寿命と速さ
    by=defaultdict(list)
    for (k,h),tr in tracks.items():
        seg=[tr[0]]
        for a,b in zip(tr,tr[1:]):
            if b[0]!=a[0]+1 or abs(b[1]-a[1])>40 or abs(b[2]-a[2])>40: by[h].append(seg); seg=[]
            seg.append(b)
        by[h].append(seg)
    for h,segs in sorted(by.items()):
        segs=[s for s in segs if len(s)>=3]
        if not segs: continue
        sp=[np.hypot(s[-1][1]-s[0][1],s[-1][2]-s[0][2])/(len(s)-1) for s in segs]; life=[len(s) for s in segs]; starts=sorted(s[0][0] for s in segs)
        print(f"  {h:04X}: n={len(segs)} speed px/f med {np.median(sp):.2f} max {max(sp):.2f}  life med {int(np.median(life))}  hp {Counter(s[0][3] for s in segs).most_common(3)}  first pos {segs[0][0][1:3]}  starts {starts[:10]}")
    d=[(i,a-b) for i,(a,b) in enumerate(zip(hp,hp[1:])) if a!=b]; print('  player hp',hp[0],'->',hp[-1],'drops',d[:10])
if __name__=='__main__':
    recs=json.load(open('scenes/objects.json'))['0']; done=Counter()
    for kind,x,y,sub in recs:
        if kind in (0x02,) or done[(kind,sub)]>=1: continue
        done[(kind,sub)]+=1
        print(f'kind {kind:02X} sub {sub} at ({x},{y}) — player placed 90 px to the left')
        t,hp=watch(x-90,y-30); summarize(t,hp)
