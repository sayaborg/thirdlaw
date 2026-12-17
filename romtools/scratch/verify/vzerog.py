# 重力 0 の場面（5）の敵の機体の速度の変わり方と最大を記録する（検証 100）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
e=Emu('v')
for st in sys.argv[2:]:
    e.load(open(D+st,'rb').read()); prev={}; dv=collections.Counter(); vm=collections.defaultdict(float); grp=set(); hs=collections.Counter()
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        e.step([]); r=e.ram()[0x7e0000]
        for b in range(0x1578,0x1800,0x3A):
            if rd(r,b+2) in (0x8283,0x8483) and rd(r,b+0x0A)==500:
                h=rd(r,b); hs['%04X'%h]+=1; grp.add('%04X'%rd(r,b+0x2A))
                vx,vy=v32(r,b,0x18),v32(r,b,0x1C)
                vm['x']=max(vm['x'],abs(vx)); vm['y']=max(vm['y'],abs(vy))
                if b in prev: dv[(round(vx-prev[b][0],4),round(vy-prev[b][1],4))]+=1
                prev[b]=(vx,vy)
    print(st,'grav',rd(e.ram()[0x7e0000],0x1958),'handlers',dict(hs),'groups',grp,'vmax',dict(vm)); print(' dv',dv.most_common(10))
# 2 回目：時計が進んだフレームだけで、速さの分布と、seek の式 v←(v+d/32)/2 との一致を見る
import math
e.load(open(D+sys.argv[2],'rb').read()); prev={}; ok=bad=0; sp=collections.Counter(); pc=None
for f in range(int(sys.argv[1])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    r0=e.ram()[0x7e0000]; before={b:(v32(r0,b,0x18),v32(r0,b,0x1C),rd(r0,b+0x36)-rd(r0,b+0x22),rd(r0,b+0x38)-rd(r0,b+0x26)) for b in range(0x1578,0x1800,0x3A) if rd(r0,b)==0xD348}
    c0=rd(r0,0x19C2); e.step([]); r=e.ram()[0x7e0000]
    if rd(r,0x19C2)==c0: continue
    for b,(vx,vy,dx,dy) in before.items():
        if rd(r,b)!=0xD348: continue
        s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
        nvx=v32(r,b,0x18); sp[int(abs(nvx))]+=1
        pred=(vx+s16(dx)/32)/2
        if abs(nvx-pred)<0.02: ok+=1
        else: bad+=1
print('seek x match',ok,'miss',bad); print('|vx| px/f',sorted(sp.items()))
# 3 回目：外れの内わけ（目標を選び直したフレーム、y 側の式も）
e.load(open(D+sys.argv[2],'rb').read()); cnt=collections.Counter()
for f in range(int(sys.argv[1])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    r0=e.ram()[0x7e0000]; bs=[b for b in range(0x1578,0x1800,0x3A) if rd(r0,b)==0xD348]
    before={b:(v32(r0,b,0x18),v32(r0,b,0x1C),rd(r0,b+0x36),rd(r0,b+0x38),rd(r0,b+0x22),rd(r0,b+0x26)) for b in bs}
    c0=rd(r0,0x19C2); e.step([]); r=e.ram()[0x7e0000]
    if rd(r,0x19C2)==c0: continue
    s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
    for b,(vx,vy,tx,ty,x,y) in before.items():
        if rd(r,b)!=0xD348: cnt['handler changed']+=1; continue
        ntx,nty=rd(r,b+0x36),rd(r,b+0x38)
        k='retarget' if ntx!=tx else 'same'
        okx=abs(v32(r,b,0x18)-(vx+s16(ntx-x)/32)/2)<0.02
        oky=abs(v32(r,b,0x1C)-(vy+s16(nty-y)/32)/2)<0.02
        cnt[(k,'x',okx)]+=1; cnt[(k,'y',oky)]+=1
print(sorted(cnt.items(),key=str))
# 4 回目：D348 は D381 へ落ちる。seek → vy に +$0800 → A142（組 $83:BB87 の ＋0C＝$0200 を超えたら 0.059 戻す。パッド $0478 は 0）
CAP=0x200/256; K=0xF20/65536
def cap(v): return v-K if v>=CAP else (v+K if v<-CAP else v)
e.load(open(D+sys.argv[2],'rb').read()); cnt=collections.Counter(); wb=[]
for f in range(int(sys.argv[1])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    r0=e.ram()[0x7e0000]; bs=[b for b in range(0x1578,0x1800,0x3A) if rd(r0,b)==0xD348]
    before={b:(v32(r0,b,0x18),v32(r0,b,0x1C),rd(r0,b+0x22),rd(r0,b+0x26)) for b in bs}
    c0=rd(r0,0x19C2); e.step([]); r=e.ram()[0x7e0000]
    if rd(r,0x19C2)==c0: continue
    s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
    for b,(vx,vy,x,y) in before.items():
        if rd(r,b)!=0xD348: continue
        tx,ty=rd(r,b+0x36),rd(r,b+0x38)
        px=cap((vx+s16(tx-x)/32)/2); py=cap((vy+s16(ty-y)/32)/2+0x800/65536)
        okx=abs(v32(r,b,0x18)-px)<0.002; oky=abs(v32(r,b,0x1C)-py)<0.002
        cnt[('x',okx)]+=1; cnt[('y',oky)]+=1
        if not okx and len(wb)<5: wb.append((f,hex(b),vx,x,tx,v32(r,b,0x18),px))
print('full model',sorted(cnt.items(),key=str)); print(wb)
