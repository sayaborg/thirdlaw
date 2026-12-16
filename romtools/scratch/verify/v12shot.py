# ヴァルケン場面 10 の種類 12：出たあと自機を止め、押し方 K2（例 B＝撃つ）を続けて、撃たれた種類 12 が歩き出すかを見る。
# 使い方：python3 v12shot.py st_sc10_mid.bin 490 900 '' --hit   （--hit：止めた f に、出ている種類 12 の耐久を 280→130（+36 の 140 より下） にして「撃たれた」ことにする）
import sys,struct,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/'
e=Emu('v'); e.load(open(S+sys.argv[1],'rb').read()); rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
def hpw(): e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
HIT='--hit' in sys.argv; K2=[k for k in (sys.argv[4] if len(sys.argv)>4 else '').split('+') if k]
C=[['RIGHT','UP','B'],['RIGHT','DOWN'],['RIGHT'],['RIGHT','UP']]; cur=['RIGHT']; N1=int(sys.argv[2]); N2=int(sys.argv[3])
trk=collections.defaultdict(list)
for f in range(N1+N2):
    if f<N1 and f%10==0:
        base=e.save(); best=None
        for c in C:
            e.load(base)
            for i in range(60): hpw(); e.step(c)
            r=e.ram()[0x7e0000]; sc=rd(r,0x19CC)+s16(rd(r,0x14CA+0x22))
            if best is None or sc>best[0]: best=(sc,c)
        e.load(base); cur=best[1]
    if f==N1 and HIT:
        r0=e.ram()[0x7e0000]
        for s0 in range(0x600,0x1A00,2):
            if rd(r0,s0+2) in (0x8283,0x8483) and s0!=0x14CA and rd(r0,s0) and s16(rd(r0,s0+0x0A))==280: e.data.memory.assign(0x7E0000+s0+0x0A,'<u2',130)
    e.data.memory.assign(0x7E19D4,'|u1',1); hpw(); e.step(cur if f<N1 else K2); r=e.ram()[0x7e0000]
    for s in range(0x600,0x1A00,2):
        if rd(r,s+2) not in (0x8283,0x8483) or s==0x14CA or rd(r,s)==0: continue
        if s16(rd(r,s+0x0A)) not in (280,130) and s not in trk: continue
        X=rd(r,0x19CC)+s16(rd(r,s+0x22))+r[s+0x21]/256; Y=rd(r,0x19CE)+s16(rd(r,s+0x26))+r[s+0x25]/256
        trk[s].append((f,round(X,3),round(Y,3),s16(rd(r,s+0x0A)),hex(rd(r,s)),hex(rd(r,s+4))))
p=rd(r,0x19CC)+s16(rd(r,0x14CA+0x22)); print('自機の横（終わり）',p)
for s,t in trk.items():
    xs=sorted({x for _,x,_,_,_,_ in t}); ys=sorted({y for _,_,y,_,_,_ in t})
    print(hex(s),'f',t[0][0],'〜',t[-1][0],'横の値',xs[:6],'縦の値の幅',ys[0],ys[-1],'処理',sorted({h for *_,h,_ in t}),'状態',sorted({q for *_,q in t})[:8])
py=rd(r,0x19CE)+s16(rd(r,0x14CA+0x26)); print('自機の縦（終わり）',py)
for s,t in trk.items():
    near=[(f,x,y) for f,x,y,*_ in t if f>=N1]
    if near: print(hex(s),'止めたあと',len(near),'f、横',sorted({x for _,x,_ in near}),'縦',sorted({y for *_,y in near})[:3],'…')
for s,t in trk.items():
    after=[(f,x,hp) for f,x,_,hp,_,_ in t if f>=N1]
    if after:
        hit=[f for f,x,hp in after if hp<280]; f0=hit[0] if hit else None
        mv=[(f,x) for f,x,hp in after if f0 is not None and f>=f0]
        d=collections.Counter(round(abs(mv[i+1][1]-mv[i][1]),4) for i in range(len(mv)-1))
        print(hex(s),'初めて傷',f0,'耐久の最後',after[-1][2],'傷のあとの横の差（多い順）',d.most_common(5),'最大',max(d) if d else None,'1.125 の f',d.get(1.125,0),'横の幅',min(x for _,x in mv) if mv else None,max(x for _,x in mv) if mv else None)
if '--trace' in sys.argv:
    for s,t in trk.items():
        a=[(f,x,y) for f,x,y,hp,_,_ in t if f>=N1]
        print(hex(s),' '.join('%d:%+.3f/%+.1f'%(a[i+1][0],a[i+1][1]-a[i][1],a[i+1][2]-a[i][2]) for i in range(min(len(a)-1,400))))
