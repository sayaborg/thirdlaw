"""レイノス2 R23（任務 7 の QZ）の部品の「2 発」（記録 $060393E4＝番号 38・$06039420＝番号 41）が、向きをずらした 2 方向か、同じ向きの 2 つの銃口かを見る。
新しく出た弾の f・記録・位置・速さ（px/f）・速さの向き（/1024 周）を並べる。python3 qzpair.py l2_begin_m7.st 800（検証 175 章）"""
import sys,math; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v>=32768 else v
W={0x060393E4:'38',0x06039420:'41'}; prev={}
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    for n in range(1,250):
        a=OT+120*n; h=L(a+4); r=L(a)
        if h and not prev.get(n) and r in W:
            x,y=s16(e.peek16(a+0x20))/16,s16(e.peek16(a+0x22))/16; vx,vy=s16(e.peek16(a+0x10))/16,s16(e.peek16(a+0x12))/16
            print(f,n,'番号',W[r],'位置 (%.1f,%.1f)'%(x,y),'速さ (%.2f,%.2f)'%(vx,vy),'向き %.1f'%(math.atan2(vy,vx)/2/math.pi*1024))
        prev[n]=h
