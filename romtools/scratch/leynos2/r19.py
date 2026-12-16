"""任務 6 の 68 機（$060A66C4、coverage R19）の砲の向き（物の ＋0x14）が、撃つ間も自機を追うかを毎フレーム見る。python3 r19.py l2_m6_route1.st 600
（レイノス2 解析 56。状態は /home/claude/rom/saturn_save/）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
hist=collections.defaultdict(list)
keys=sys.argv[3].split('+') if len(sys.argv)>3 else []
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    k=keys if (f//120)%2==0 else (['DOWN'] if keys else [])
    e.step(k)
    for n in range(81,113):
        a=OT+120*n
        if L(a+4)==0: continue
        br=L(a)
        if not (0x060A6900<=br<=0x060A7400): continue
        hist[n].append((f,'%04X'%(br&0xFFFF),s16(e.peek16(a+0x14)),s16(e.peek16(a-36+20)) if False else s16(e.peek16(a+0x20-36+20)) if False else None))
for n,h in list(hist.items()):
    ch=[(h[i][0],h[i][1],h[i][2]-h[i-1][2]) for i in range(1,len(h)) if h[i][2]!=h[i-1][2]]
    c=collections.Counter(d for _,_,d in ch)
    print('物',n,'フレーム',len(h),'向きの範囲',min(x[2] for x in h),max(x[2] for x in h),'1 フレームの変わり',c.most_common(6))
    print('   撃つ間（7258）に向きが変わった回数',sum(1 for x in ch if x[1]=='7258'),'状態',collections.Counter(x[1] for x in h).most_common(5))
# 物ごとの添え値（＋1）、回る速さ（r10＋0 ＝ 物の −36 の 1 バイト）、向きの下限・上限（r9＋14・＋16 ＝ 物の ＋0x3A・＋0x3C）
for n in hist:
    a=OT+120*n
    print('物',n,'添え値',e.peek8(a+1),'回る速さ',e.peek8(a-36),'下限',s16(e.peek16(a+0x2C+14)),'上限',s16(e.peek16(a+0x2C+16)),'向きを数える状態',collections.Counter(x[1] for x in hist[n]).most_common(2))
