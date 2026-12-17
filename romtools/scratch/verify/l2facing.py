# 検証 261：銃の向きの範囲の「前」＝物の向き（r11+6 ビット 0、1＝左）が自機の側か（実）。処理の番地の範囲ごとに数える
#  python3 l2facing.py 状態 f数 lo-hi[,lo-hi…]（16 進、物+0 か物+4 がその範囲の物）
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
while e.peek16(0x06018A58)&0x200:
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v>=32768 else v
rng=[tuple(int(x,16) for x in r.split('-')) for r in sys.argv[3].split(',')]
c=collections.Counter()
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step(['LEFT'] if (f//120)%2 else ['RIGHT'])
    for n in range(4,200):
        b=OT+120*n
        for lo,hi in rng:
            if lo<=L(b)<hi or lo<=L(b+4)<hi:
                x=s16(e.peek16(b+32))
                if abs(x-1024*16)<16*8: continue
                side=-1 if x>1024*16 else 1   # 自機の側（自機は相対 1024 px）
                face=-1 if e.peek8(b+14)&1 else 1
                c[('%X'%lo,'物 %d'%n,'処理 %X'%L(b),'自機の側を向く' if side==face else '自機と逆を向く')]+=1
print(sys.argv[1],dict(c))
