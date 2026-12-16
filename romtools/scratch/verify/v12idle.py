# ヴァルケン場面 10 の種類 12（耐久 280）：出たあと自機を止めて、物が歩くかを見る。
# 使い方：python3 v12idle.py st_sc10_mid.bin 490 900   （先読みで右へ 490 f 進め、そのあと 900 f 何も押さない。印 $19D4 は 1 に保つ）
import sys,struct,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/'
e=Emu('v'); e.load(open(S+sys.argv[1],'rb').read()); rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
def hpw(): e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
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
    e.data.memory.assign(0x7E19D4,'|u1',1); hpw(); e.step(cur if f<N1 else []); r=e.ram()[0x7e0000]
    for s in range(0x600,0x1A00,2):
        if rd(r,s+2) not in (0x8283,0x8483) or s==0x14CA or rd(r,s)==0: continue
        if s16(rd(r,s+0x0A))!=280 and s not in trk: continue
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
