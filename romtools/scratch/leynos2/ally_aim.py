"""任務 5・6 の味方 3 機（物体 9〜11）：狙う物（r10+24）、r10+32 の指す 2 語、自分と的の位置、考える処理を見る。python3 ally_aim.py l2_run_m5_1500.st 400（レイノス2 解析 58）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
ok=lambda a: 0x06000000<=a<0x060FFFF0
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    if f%50==0:
        for n in (9,10,11):
            b=OT+120*n; r10=b-36; t=L(r10+24); p=L(r10+32)
            print(f,n,'%08X %08X'%(L(b),L(b+4)),'的 %08X'%t,((t+44-OT-8)//120) if ok(t) else '','r10+32 %08X'%p,(s16(e.peek16(p)),s16(e.peek16(p+2))) if ok(p) else '',
                  '位置',(s16(e.peek16(b+0x20))/16,s16(e.peek16(b+0x22))/16),'的の位置',(s16(e.peek16(t+44+24))/16,s16(e.peek16(t+44+26))/16) if ok(t) else '')
