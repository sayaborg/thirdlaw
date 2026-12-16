# ヴァルケン ステージ3：脚の多い敵（種類 52、処理 $82:C217）の動きを、st_s3_at_4A.bin で毎フレーム記録する（解析 81）。python3 s3_walker_trace.py <フレーム数> [押すボタン]
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_s3_at_4A.bin','rb').read())
R=lambda: e.ram()[0x7e0000]; rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
S=0x1578; prev=None; nb=0
def nshots(r): return sum(1 for b in range(0x600,0x1a00,2) if rd(r,b)==0xF905 or False)
for f in range(int(sys.argv[1])):
    W(0x14d4,256); e.step(sys.argv[2].split(',') if len(sys.argv)>2 and sys.argv[2] else []); r=R()
    st=rd(r,S); x=s16(rd(r,S+0x22)); y=s16(rd(r,S+0x26)); vx=s16(rd(r,S+0x1A))+rd(r,S+0x18)/65536; vy=s16(rd(r,S+0x1E))+rd(r,S+0x1C)/65536
    hp=rd(r,S+0xA); t30=s16(rd(r,S+0x30)); px=s16(rd(r,0x14ec)); py=s16(rd(r,0x14f0))
    if f%4==0 or st!=prev: print(f,hex(st),'x',x,'y',y,'vx %.3f vy %.3f'%(vx,vy),'$30',t30,'hp',hp,'p',px,py,'cam',rd(r,0x1bc),rd(r,0x1be))
    prev=st
    if st==0: break
