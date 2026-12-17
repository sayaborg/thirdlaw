"""レイノス2 任務 4 の補給部隊：車を 1 台ずつ耐久 0 にして、$002FFC35（車の失った記録）と $002FFC48（罰点）の変わり方を見る。
python3 m4carflag.py l2_m4_escort.st 14 15 18 13（壊す物の番号を順に。60 f おき）（検証 176 章）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
LO=lambda a:e.ram()[(a-0x00200000)^1]
LW=lambda a:(LO(a)<<8)|LO(a+1)
ks=[int(x) for x in sys.argv[2:]]
print('始め 35=%02X 48=%d'%(LO(0x002FFC35),LW(0x002FFC48)))
for i,n in enumerate(ks):
    e.poke8(OT+120*n+0x1C,0); e.poke8(OT+120*n+0x1D,0)
    for f in range(60): e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    print('物 %d を壊した後 35=%02X 48=%d'%(n,LO(0x002FFC35),LW(0x002FFC48)))
