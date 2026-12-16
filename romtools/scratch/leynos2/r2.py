"""任務 4 の強い機体（$060A4A84、coverage R2）の腕の向き（物の ＋0x14、1 周 $400）を 1 フレームにどれだけ回すか。python3 r2.py l2_m4_go.st 2000
回す量は物の −26 の 1 バイト（r10＋10）。（レイノス2 解析 56。状態は /home/claude/rom/saturn_save/）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
hist=collections.defaultdict(list); keys=sys.argv[3].split('+') if len(sys.argv)>3 else []
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    e.step(keys if (f//90)%2==0 else [])
    for n in range(81,113):
        a=OT+120*n; br=L(a)
        if 0x060A4A84<=br<=0x060A5500: hist[n].append((f,'%04X'%(br&0xFFFF),s16(e.peek16(a+0x14)),e.peek8(a-26)))
for n,h in hist.items():
    d=collections.Counter((h[i][2]-h[i-1][2],h[i][1]) for i in range(1,len(h)) if h[i][2]!=h[i-1][2] and h[i][1]==h[i-1][1])
    print('物',n,'フレーム',len(h),'回す量（バイト）',collections.Counter(x[3] for x in h).most_common(2),'向きの範囲',min(x[2] for x in h),max(x[2] for x in h))
    print('   1 フレームの変わり（量, 状態）',d.most_common(8))
