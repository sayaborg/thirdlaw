# 検証 291：R21（任務 6、物 112）の銃の係 r10＋28 の段の移りと、誘導弾・弾が出た f（試作 l2scene 211 行の【未】：実の 2 か所が合わない）
#  l2_m6_37a4_go から、自機は 90 f ごとに左右へ歩く（288 章と同じ）。段が変わった f、r10＋18・r11＋2、誘導弾・弾が出た f、枠を取る道具の失敗を書く
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m6_37a4_go.st','rb').read()); e.run(1)
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
R=OT+120*112; r10=R-36; r11=R+8
prev={n:L(OT+120*n+4) for n in range(4,200)}; last=None
for f in range(int(sys.argv[1]) if len(sys.argv)>1 else 2500):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step(['LEFT'] if (f//90)%2 else ['RIGHT'])
    st=L(r10+28)
    if st!=last: print(f,'段 %08X'%st,'r10+18',e.peek16(r10+18),'r11+2',e.peek8(r11+2),'足の段 %08X'%L(R),'耐久',e.peek16(r11+20))
    last=st
    for n in range(4,200):
        h=L(OT+120*n+4)
        if h!=prev[n] and h in (0x06036528,0x06036454,0x06035374,0x0603523C): print(f,'  出た 物',n,'%08X'%h)
        prev[n]=h
