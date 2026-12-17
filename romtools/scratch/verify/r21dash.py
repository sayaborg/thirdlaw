"""レイノス2 任務 6 の人型（$060A37A4）の速い移動（$060A4358）と止まりぎわ（$060A4424）：f ごとの横の速さ・顔の向き・自機との横の差。
顔の向きが速い移動の途中で変わるか、止まりぎわの長さ、壁で止まったかを見る。python3 r21dash.py 状態 f（検証 181 章）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v>=32768 else v
D={0x060A4358:'速い',0x060A4424:'止まりぎわ'}; seg={}; out=[]
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step((['RIGHT'] if (f//150)%2 else ['LEFT']))
    for n in range(1,113):
        a=OT+120*n; st=L(a)
        if st in D:
            r11=a+8; vx=s16(e.peek16(r11+8)); fa=e.peek8(r11+6)&1; dx=s16(e.peek16(0x06018994+24))-s16(e.peek16(r11+24))
            sg=seg.setdefault(n,[]); sg.append((f,D[st],vx,fa,dx))
        elif n in seg and seg[n]:
            out.append((n,seg.pop(n)))
for n,sg in out[:12]:
    fs=[x for x in sg if x[1]=='速い']; sk=[x for x in sg if x[1]=='止まりぎわ']
    faces=sorted(set(x[3] for x in fs)); flips=sum(1 for a,b in zip(fs,fs[1:]) if a[3]!=b[3])
    print('物',n,'速い',len(fs),'f 顔',faces,'顔の変わり',flips,'速さ',[x[2] for x in fs[:3]],'…',[x[2] for x in fs[-3:]],'止まりぎわ',len(sk),'f',[x[2] for x in sk[:2]],'…',[x[2] for x in sk[-2:]],'自機の側 始め/終わり',(fs[0][4]>0) if fs else None,(fs[-1][4]>0) if fs else None)
