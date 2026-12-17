# 検証 254：R9 の近くの打撃 6274 に入る間と銃の数え r11+2（物+10）（実）。自機は R9 から横 40 px より離れたら R9 の方へ歩く（運ぶと地形から外れて R9 が落ち続けたので歩かせる）。会話 4 の前（f 3100）まで
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m2_base.st','rb').read()); e.run(1)
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
who=None; prev=None; ent=[]; shots=[]; cnt=collections.Counter(); P=OT+120*3
for f in range(3100):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    k=[]
    if who is not None:
        dx=(e.peek16(OT+120*who+32)-e.peek16(P+32))/16
        k=['RIGHT'] if dx>40 else ['LEFT'] if dx<-40 else []
    e.step(k)
    if who is None:
        for n in range(81,113):
            if 0x060A5D58<=L(OT+120*n)<=0x060A6A00: who=n; break
        continue
    b=OT+120*who; st=L(b)&0xFFFF; c=e.peek8(b+10); cnt[st]+=1
    if st==0x6274 and prev!=0x6274: ent.append((f,c))
    if prev==0x6164: shots.append((f,'%04X'%st,c,(e.peek16(b+32)-e.peek16(P+32))//16,(e.peek16(b+34)-e.peek16(P+34))//16))
    prev=st
print('段の f 数',{'%04X'%k:v for k,v in cnt.most_common(12)})
print('6274 に入った f と r11+2',ent)
print('間',[b[0]-a[0] for a,b in zip(ent,ent[1:])])
print('選ぶ 6164 の次の段と r11+2（頭 14、横・縦の差 px）',shots[:14])
