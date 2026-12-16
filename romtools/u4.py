# 場面 4 以降の観察の共通の道具（START を押さない。会話は放っておくと進む）
from s3obs3 import *
def P(r): return ppos(r)
def slots(r,a=0x1578,b=0x17bc): return [sl for sl in range(a,b,0x3a) if rd16(r,sl)]
def desc(r,sl):
    cx,cy=rd16(r,0x1bc),s16(rd16(r,0x1be))
    return '%04X@(%d,%d) v(%.2f,%.2f) hp%d'%(rd16(r,sl),cx+s16(rd16(r,sl+0x22)),cy+s16(rd16(r,sl+0x26)),s32(r,sl+0x18,sl+0x1a),s32(r,sl+0x1c,sl+0x1e),s16(rd16(r,sl+0xa)))
def watch(n,keys=lambda f:[],god=False,holdat=None,every=60,img=None,ims=None,shotmax=40,label='',quiet=False,btn_on_stall=None):
    print('==',label); hp0=rd16(R(),0x14d4); seen={}; ns=0; hits=[]; lc=None; stall=0; lasth={}
    for f in range(n):
        r=R()
        if holdat:
            cx,cy=rd16(r,0x1bc),s16(rd16(r,0x1be)); w16(0x14ec,(holdat[0]-cx)&0xffff); w16(0x14f0,(holdat[1]-cy)&0xffff); wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0)
        if god: w16(0x14d4,256)
        k=list(keys(f))
        if btn_on_stall and stall>300 and stall%8<4: k=[btn_on_stall]
        hpb=rd16(R(),0x14d4); e.step(k); r=R(); hpa=rd16(r,0x14d4); c=rd16(r,0x19c2)
        stall=stall+1 if c==lc else 0; lc=c
        if hpa!=hpb:
            hits.append((f,hpa-hpb)); 
            if not quiet and len(hits)<=30: print('   f%4d 自機の耐久力 %+d （%d）自機 %s'%(f,hpa-hpb,hpa,P(r)))
            if not god and hpa<60: w16(0x14d4,256)
        for sl in slots(r):
            h=rd16(r,sl)
            if lasth.get(sl)!=h:
                if not quiet and (h not in seen or seen[h]<3): print('  f%4d 敵 %04X → %s +08=%04X +0E=%04X'%(f,sl,desc(r,sl),rd16(r,sl+8),rd16(r,sl+0xe)))
                seen[h]=seen.get(h,0)+1; lasth[sl]=h
            elif every and f%every==0 and not quiet: print('  f%4d    %04X   %s'%(f,sl,desc(r,sl)))
        for sl in list(lasth):
            if lasth[sl] and not rd16(r,sl): 
                if not quiet: print('  f%4d 敵 %04X 消えた（処理 %04X）'%(f,sl,lasth[sl]))
                lasth[sl]=0
        for s in slots(r,0x1286,0x14ca):
            hs=rd16(r,s)
            if seen.get(('s',s))!=hs and ns<shotmax and not quiet:
                svx,svy=s32(r,s+0x18,s+0x1a),s32(r,s+0x1c,s+0x1e); px,py=P(r); cx,cy=rd16(r,0x1bc),s16(rd16(r,0x1be))
                print('     f%4d 弾 処理 %04X 自機から(%d,%d) 速度(%.2f,%.2f) 速さ %.2f +0A=%d'%(f,hs,cx+s16(rd16(r,s+0x22))-px,cy+s16(rd16(r,s+0x26))-py,svx,svy,math.hypot(svx,svy),s16(rd16(r,s+0xa)))); ns+=1
            seen[('s',s)]=hs
        for s in range(0x1286,0x14ca,0x3a):
            if not rd16(r,s): seen[('s',s)]=0
        if img and f%img==0 and ims is not None: ims.append(e.img().convert('RGB'))
        if r[0x19d0]!=seen.get('sc',r[0x19d0]): print('  f%4d 場面 → %d'%(f,r[0x19d0]))
        seen['sc']=r[0x19d0]
    r=R(); print('  終わり：自機',P(r),'処理 %04X'%rd16(r,0x14ca),'時計',rd16(r,0x19c2),'場面',r[0x19d0],'傷の回数',len(hits),'合計',sum(h[1] for h in hits),'内訳',sorted(set(h[1] for h in hits)))
    return hits
def place(x,y,n=3):
    for _ in range(n):
        r=R(); cx,cy=rd16(r,0x1bc),s16(rd16(r,0x1be)); w16(0x14ec,(x-cx)&0xffff); w16(0x14f0,(y-cy)&0xffff); wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0); w16(0x14d4,256); e.step([])
def carry(goal,step=4,n=2000):
    r=R(); x,y=P(r)
    for f in range(n):
        d=math.hypot(goal[0]-x,goal[1]-y)
        if d<step: break
        x+=step*(goal[0]-x)/d; y+=step*(goal[1]-y)/d; place(int(x),int(y),1)
def setkill(handlers):
    r=R(); n=0
    for sl in slots(r):
        if rd16(r,sl) in handlers: w16(sl+0xa,0xffff); n+=1
    return n
