# 検証 286：任務 6 の R18（$060A62B0）が 1200 拍で自分を放し、それまでひもで回りこむか（実。272.3 の【未】）
# l2_run_m6_1500 から、自機は動かさず（耐久だけ保つ）、R18 の数え r10＋22・位置 r10＋20・放す印 物＋50・罰点を記録する
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_run_m6_1500.st','rb').read()); e.run(1)
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s32=lambda v: v-(1<<32) if v>>31 else v
ids=[n for n in range(120) if L(OT+120*n+4)==0x060A634C]; last={}
pen0=e.peekL16(0x002FFC48); print('R18',ids,'罰点',pen0,'中心',s32(L(0x0602F954))/256)
for f in range(int(sys.argv[1]) if len(sys.argv)>1 else 1500):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    e.step([])
    for n in ids:
        o=OT+120*n; h=L(o+4)
        row=(h!=0, e.peek8(o+50), )
        if n not in last or row!=last[n] or f%300==0:
            print(f,'物',n,'処理 %08X'%h,'数え',e.peek16(o-36+22),'横 %.1f'%(s32(L(o-36+20))/256 if h else 0),'中心 %.1f'%(s32(L(0x0602F954))/256),'＋50',e.peek8(o+50),'罰点',e.peekL16(0x002FFC48))
        last[n]=row
# 2 回目（引数 wrap）：位置 物＋32（横）・＋34（縦）を追い、1 f に 300 px 以上とんだ f（ひもで反対の端へ置き直した f）を書く
if len(sys.argv)>2 and sys.argv[2]=='wrap':
    e.load(open('/home/claude/rom/saturn_save/l2_run_m6_1500.st','rb').read()); e.run(1)
    s16=lambda v: v-65536 if v>>15 else v; px={}
    for f in range(1400):
        e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step([])
        for n in ids:
            o=OT+120*n
            if not L(o+4): continue
            x,y=s16(e.peek16(o+32)),s16(e.peek16(o+34))
            if n in px and (abs(x-px[n][0])>300 or abs(y-px[n][1])>200): print('とんだ',f,'物',n,px[n],'→',(x,y),'＋50',e.peek8(o+50),'中心',s16(e.peek16(0x0602F954)),s16(e.peek16(0x0602F956)))
            if f%200==0: print(f,'物',n,(x,y),'＋50',e.peek8(o+50))
            px[n]=(x,y)
