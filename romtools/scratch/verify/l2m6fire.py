# 検証 293：任務 6 で自機の武器から出る地面の火（$06036D48・$06036DCE → $06036D70・$06036A84）を、どの操作で出すか（実。試作 l2scene 296 行の【未】）
#  状態から、ボタンを 1 つずつ 300 f 押し続け（10 f おきに放す）、新しく出た物の処理を数える
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
st=sys.argv[1]; e=Sat(); e.run(2)
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
W=(0x06036D48,0x06036DCE,0x06036D70,0x06036A84,0x06036D10)
for keys in ([k.split('+') for k in sys.argv[2].split(',')] if len(sys.argv)>2 else (['B'],['A'],['Y'],['X'],['R'],['L'],['DOWN','B'],['UP','B'])):
    e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(1)
    prev={n:L(OT+120*n+4) for n in range(4,200)}; c=collections.Counter(); first={}
    for f in range(300):
        e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step(keys if f%10<8 else [])
        for n in range(4,200):
            h=L(OT+120*n+4)
            if h and h!=prev[n]: c['%08X'%h]+=1; first.setdefault('%08X'%h,f)
            prev[n]=h
    print(st,keys,'火:',{k:(v,first[k]) for k,v in c.items() if int(k,16) in W},'ほか多い順:',c.most_common(5))
