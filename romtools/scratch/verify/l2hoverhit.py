"""レイノス2 任務 2 の飛ぶ敵：浮く（F $060A8AA4）の間に物の ＋0D（r11＋5。傷 1〜49 で 1 になる。検証 161 章）を 1 にして、G $060A8B30 → H $060A8B88 に移るか、H の長さと速さを見る。
python3 l2hoverhit.py l2_m2_top.st（検証 180 章）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v>=32768 else v
done=None; prev=None
for f in range(900):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    for n in range(1,113):
        a=OT+120*n
        if done is None and L(a+4)==0x060A86C8 and L(a)==0x060A8AA4 and f>50: e.poke8(a+13,1); done=n; print(f,'物',n,'の ＋0D を 1 に')
    e.step([])
    if done:
        a=OT+120*done; st=L(a); vx,vy=s16(e.peek16(a+16))/16,s16(e.peek16(a+18))/16
        if st!=prev: print(f,'状態 %08X'%st,'速さ (%.2f,%.2f)'%(vx,vy),'＋0D',e.peek8(a+13),'向き',e.peek8(a+14)&1)
        prev=st
