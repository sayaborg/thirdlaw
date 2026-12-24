# レイノス2：R21 の大砲（毎 f の処理 $060A6220）の当たりの大きさを実機で測る（検証 628 章）。状態 l2_m6_37a4_go
# 使い方：python3 romtools/scratch/verify/l2bigshot.py   出た弾を、決めた齢のあいだだけ自機から横 dx・縦 d px にずらした所へ置き（ほかの f は 250 px 横へ）、傷が入るかを見る
import sys; sys.path[:0]=['romtools']
from saturn_emu import Sat
R=0x06018824-36; P=R+360; S0=open('/home/claude/rom/saturn_save/l2_m6_37a4_go.st','rb').read()
e=Sat(); e.run(2)
def W16(a,v): v&=65535; e.poke8(a,v>>8); e.poke8(a+1,v&255)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
e.load(S0); e.run(1); n=None
for f in range(300):
    W16(0x060189A8,700); e.run(1)
    c=[k for k in range(100,230) if L(R+120*k+28)==0x060A6220]
    if c: n=c[0]; break
S1=e.save(); print('弾の物',n,'f',f)
for age in (5,14,30):
    rows=[]
    for d in range(-56,33,8):
        row=''
        for dx in range(-40,49,8):
            e.load(S1); b=R+120*n; got=0
            for k in range(age+3):
                a=e.peek8(b+51); W16(0x060189A8,700); on=a==age-1
                W16(b+68,e.peek16(P+68)+dx*16-e.peek16(b+52) if on else e.peek16(P+68)-250*16); W16(b+70,e.peek16(P+70)+d*16-e.peek16(b+54) if on else e.peek16(P+70))
                e.run(1)
                if e.peek16(0x060189A8)<700 and on: got=1
                if on: break
            row+='#' if got else '.'
        rows.append('  縦 %4d  %s'%(d,row))
    print('齢',age,'横 −40〜48 px を 8 px おき（自機の点からの弾の中心。縦は下が＋）'); print('\n'.join(rows))
