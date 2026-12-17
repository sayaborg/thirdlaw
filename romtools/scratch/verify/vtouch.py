# 触れたときの傷：相手（処理の番地）を毎 f 自機の位置に置き、自機の耐久（$14D4）の減り方と横の速さ（$14E4）を見る。無敵にしない（検証 118）
#  python3 vtouch.py 状態 処理,処理… [f 数] [横のずれ 縦のずれ]
import sys, struct, collections, os; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
st,hs=sys.argv[1],[int(x,16) for x in sys.argv[2].split(',')]; N=int(sys.argv[3]) if len(sys.argv)>3 else 300
HOLD=[k for k in os.environ.get('HOLD','').split(',') if k]   # 押し続けるボタン（例 HOLD=R で自機の盾。検証 132）
dx,dy=(int(sys.argv[4]),int(sys.argv[5])) if len(sys.argv)>5 else (0,0)
e=Emu('v'); e.load(open(D+st,'rb').read()); drops=collections.Counter(); pushes=collections.Counter(); gone=0; n=0; hp0=None
for f in range(N):
    r=e.ram()[0x7e0000]
    if rd(r,0x14D4)<60: e.data.memory.assign(0x7E14D4,'<u2',200)    # 耐久が尽きないように足す（減り方だけ見る）
    tg=[b for b in range(0x600,0x1A00,2) if rd(r,b+2)==0x8283 and rd(r,b) in hs]
    if tg:
        t=tg[0]; e.data.memory.assign(0x7E0000+t+0x22,'<u2',(rd(r,0x14EC)+dx)&0xFFFF); e.data.memory.assign(0x7E0000+t+0x26,'<u2',(rd(r,0x14F0)+dy)&0xFFFF); n+=1
    h=rd(e.ram()[0x7e0000],0x14D4)
    e.step((['A'] if f%20<2 else [])+HOLD); r=e.ram()[0x7e0000]
    if tg:
        d=h-rd(r,0x14D4)
        if d: drops[d]+=1; pushes[(round((rd(r,0x14E4)<<16|rd(r,0x14E2))/65536 if rd(r,0x14E4)<0x8000 else ((rd(r,0x14E4)<<16|rd(r,0x14E2))-(1<<32))/65536,3), round((rd(r,0x14E8)<<16|rd(r,0x14E6))/65536 if rd(r,0x14E8)<0x8000 else ((rd(r,0x14E8)<<16|rd(r,0x14E6))-(1<<32))/65536,3))]+=1
        if rd(r,tg[0]) not in hs: gone+=1
print(st,'重ねた f',n,'耐久の減り',dict(drops),'減った f の自機の速さ(横,縦)',dict(pushes),'相手が別の処理へ',gone)
