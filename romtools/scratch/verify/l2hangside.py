# 検証 258：艇の下に吊られた R1（処理 $060A1EB0）の艇からのずれと、艇の向き（r11+6 ビット 0）・艇の横の速さ・自機の側の関係（実）。l2_m2_base から
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m2_base.st','rb').read()); e.run(1)
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v>=32768 else v
c=collections.Counter()
for f in range(int(sys.argv[1])):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step([])
    for n in range(4,200):
        k=OT+120*n
        if L(k+4)==0x060A1EB0 or L(k)==0x060A1EB0:
            p=k-120
            dx=(s16(e.peek16(k+32))-s16(e.peek16(p+32)))//16; dy=(s16(e.peek16(k+34))-s16(e.peek16(p+34)))//16
            pv=s16(e.peek16(p+16)); pf=e.peek8(p+14)&1; kf=e.peek8(k+14)&1
            c[(dx,dy,'艇の向きビット0=%d'%pf,'艇の横の速さ'+('+' if pv>0 else '-' if pv<0 else '0'),'機体の向き=%d'%kf,'自機は艇の'+('右' if 1024*16>s16(e.peek16(p+32)) else '左'))]+=1
for k,v in c.most_common(12): print(v,k)
