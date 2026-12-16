# R9（任務 2 の最後の敵）の状態の続いた長さ。しゃがみ 6818 の長さを見る
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
who=None; runs=[]; frc=0x0601FDD8
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step([])
    if who is None:
        for n in range(81,113):
            if 0x060A5D58<=L(OT+120*n)<=0x060A6A00: who=n; break
        continue
    b=L(OT+120*who)&0xFFFF
    if runs and runs[-1][0]==b: runs[-1][2]+=1
    else: runs.append([b,f,1])
c=collections.defaultdict(list)
for b,f,n in runs: c['%04X'%b].append(n)
print('物',who); [print(k,v[:20]) for k,v in sorted(c.items())]
print('並び',[('%04X'%b,n) for b,f,n in runs[:80]])
