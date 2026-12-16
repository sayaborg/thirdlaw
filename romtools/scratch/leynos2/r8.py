"""任務 2 の基地の中の種類 15（$060A8F20 → $060A8F84、coverage R8）：はじめの待ち（r10＋15 ＝ 物の −21 の 1 バイト）、出せる残り（r10＋0 ＝ 物の −36）と、大きな飛ぶ艇（$060A05D4）を出したフレーム。python3 r8.py l2_m2_base.st 3000
（レイノス2 解析 56。状態は /home/claude/rom/saturn_save/）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
last={}; ships=set()
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step([])
    for n in range(1,300):
        a=OT+120*n; h=L(a+4)
        if h in (0x060A8F20,0x060A8F84):
            st=(e.peek8(a-21),e.peek8(a-36),'%04X'%(h&0xFFFF))
            if last.get(n) is None or st[1]!=last[n][1] or st[0]==0:
                print(f,'物',n,'待ち',st[0],'残り',st[1],'処理',st[2],'受け持つ範囲の語 %04X'%e.peek16(a+16-36+36) if False else '')
            last[n]=st
        if h==0x060A05D4 and n not in ships: ships.add(n); print(f,'大きな飛ぶ艇を出した 物',n,'位置',e.peek16(a+0x20),e.peek16(a+0x22))
        if h!=0x060A05D4 and n in ships: ships.discard(n)
