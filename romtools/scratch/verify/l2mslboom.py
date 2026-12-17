# 検証 257：誘導弾 $06036528 の爆発（$060369AC／$06036A10 → $06036C04）を実で：点の表 r10+20（物-16）、誘導弾の r11+2（物+10）、爆発の長さ
#  python3 l2mslboom.py 状態 f数（試合の状態は START で一時停止を解く）
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
while e.peek16(0x06018A58)&0x200:
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
allr2=collections.Counter(); r2={}; born={}; out=collections.Counter(); lens=collections.Counter()
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step(['LEFT'] if (f//90)%2 else ['RIGHT'])
    for n in range(4,200):
        b=OT+120*n; h=L(b+4)
        if h==0x06036528: r2[n]=e.peek8(b+10); allr2[e.peek8(b+10)]+=1
        elif h==0x06036C04:
            if n not in born: born[n]=(f,'%08X'%L(b-16),r2.get(n))
        elif n in born:
            f0,t,m=born.pop(n); out[(t,m)]+=1; lens[(t,f-f0)]+=1; r2.pop(n,None)
print('爆発（点の表、誘導弾の r11+2）→ 回数',dict(out))
print('（点の表、爆発の段の長さ f）→ 回数',dict(lens))
print('誘導弾の r11+2（f 数）',dict(allr2))
