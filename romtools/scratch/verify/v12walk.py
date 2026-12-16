# ヴァルケン場面 10 の種類 12（V51、耐久 280）の歩く速さを実機で。自機を右へ進めて（先読みの道さがし）種類 12 を出させ、
# 地図の上の横の位置（カメラ $19CC ＋ 物の ＋22）の 1 f の差を数える。使い方：python3 v12walk.py st_sc10_c.bin 6000
import sys,struct,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/'
e=Emu('v'); e.load(open(S+sys.argv[1],'rb').read()); rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
def hpw(): e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
C=[['RIGHT','UP','B'],['RIGHT','DOWN'],['RIGHT'],['RIGHT','UP']]; cur=['RIGHT']; live={}; D=collections.Counter(); n=0
for f in range(int(sys.argv[2])):
    if f%10==0:
        base=e.save(); best=None
        for c in C:
            e.load(base)
            for i in range(60): hpw(); e.step(c)
            r=e.ram()[0x7e0000]; sc=rd(r,0x19CC)+s16(rd(r,0x14CA+0x22))
            if best is None or sc>best[0]: best=(sc,c)
        e.load(base); cur=best[1]
    e.data.memory.assign(0x7E19D4,'|u1',1)
    hpw(); e.step(cur); r=e.ram()[0x7e0000]; seen=set()
    for s in range(0x600,0x1A00,2):
        if rd(r,s+2) not in (0x8283,0x8483) or s==0x14CA or rd(r,s)==0: continue
        seen.add(s); X=rd(r,0x19CC)+s16(rd(r,s+0x22))+r[s+0x21]/256; Y=s16(rd(r,s+0x26))
        if s not in live: live[s]=[s16(rd(r,s+0x0A)),X,Y]; n+=live[s][0]==280; continue
        if live[s][0]==280 and Y==live[s][2]: D[round(abs(X-live[s][1]),4)]+=1
        live[s][1]=X; live[s][2]=Y
    for s in list(live):
        if s not in seen: live.pop(s)
print(sys.argv[1],'耐久 280 の物',n,'横の差（縦が動かない f、多い順）',D.most_common(8))
