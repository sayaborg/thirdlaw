"""任務 2 の転がる落石（$060A9838、coverage R7）：地面で跳ねたフレームの速さ（前→後）。python3 r7.py l2_run_m2_1500.st 1500
跳ねた＝縦の速さ（＋0x12、1/16 px/f）が正から負へ変わったフレーム。（レイノス2 解析 56。状態は /home/claude/rom/saturn_save/）"""
import sys,math; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
prev={}; out=[]
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step([])
    for n in range(81,113):
        a=OT+120*n
        if L(a)!=0x060A9838: prev.pop(n,None); continue
        v=(s16(e.peek16(a+0x10)),s16(e.peek16(a+0x12)))
        p=prev.get(n)
        if p and p[1]>0 and v[1]<0:
            out.append((f,n,p,v,round(math.hypot(*p)/16,3),round(math.hypot(*v)/16,3)))
        prev[n]=v
for o in out[:25]: print(o[0],'物',o[1],'前',o[2],'後',o[3],'速さの大きさ 前 %.3f 後 %.3f px/f'%(o[4],o[5]))
print('跳ねた数',len(out),'後/前 の比',[round(o[5]/o[4],3) for o in out[:25] if o[4]])
