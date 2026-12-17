# 検証 252：任務 4 の大きい車（物 17、処理 $060A95D4〜）が消える所（r10+20 ≥ 0x4C000 かつ中心から 640 px 以上）を実で。
#  自機と車たちの耐久を毎 f 戻し、自機は右へ（20 f ごとに B）。python3 l2m4end.py 状態 f数
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s32=lambda v:v-(1<<32) if v>=1<<31 else v
hp={n:e.peek16(OT+120*n+0x1C) for n in range(13,19)}; last=None
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    for n,v in hp.items(): e.poke8(OT+120*n+0x1C,v>>8); e.poke8(OT+120*n+0x1D,v&255)
    e.step(['RIGHT'] if f%20 else ['RIGHT','B'])
    b=OT+120*17; h=L(b+4); row=(hex(h),e.peek8(0x0602F9D0))
    if row!=last or f%300==0:
        print(f,'処理',row[0],'印',row[1],'車 r10+20',s32(L(b-16))/16,'中心',s32(L(0x0602F954))/16,'差',(s32(L(b-16))-s32(L(0x0602F954)))/16,'罰点',e.peekL16(0x002FFC48))
    last=row
    if row[1]: break
