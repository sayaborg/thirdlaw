"""誘導弾の物体（$06036454、動き $06036528）が自機に当たったときの傷を測る。python3 missile_hit.py l2_m5_wave.st 1500
自機の耐久力（$060189A8）を毎フレーム 700 に戻し、減ったフレームに近くの誘導弾と、その年（480 − 寿命の残り）を出す。（レイノス2 解析 57）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824; P=0x06018960
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
keys=sys.argv[3].split(',') if len(sys.argv)>3 else []
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    ms={n:(s16(e.peek16(OT+120*n+0x20))//16-1024, s16(e.peek16(OT+120*n+0x22))//16-1024, 480-s16(e.peek16(OT+120*n-36+24)), s16(e.peek16(OT+120*n-36+16))) for n in range(120) if L(OT+120*n+4)==0x06036528}
    e.step(keys)
    hp=e.peek16(0x060189A8)
    if hp!=700:
        near={n:v for n,v in ms.items() if abs(v[0])<64 and abs(v[1])<64}
        print(f,'傷',700-hp,'近くの誘導弾 (dx,dy,年,威力 r10+16)',near)
