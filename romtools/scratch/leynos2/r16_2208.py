"""R16・R20 の技 2208 で出す子の物体（$060A25A8）の段ごとの速さと長さを見る。python3 r16_2208.py l2_run_m6_1500.st 3000（レイノス2 解析 57）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
ST={0x060A2644:'飛ぶ',0x060A26B4:'止まる',0x060A2720:'戻る'}
cur={}
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    for n in range(4,300):
        w=L(OT+120*n+4)
        if w in ST:
            a=OT+120*n; v=(s16(e.peek16(a+0x10)),s16(e.peek16(a+0x12))); p=L(a-20)
            par=(p-0x06018824-8)//120 if p else None
            dx=(s16(e.peek16(a+0x20))-s16(e.peek16(p+24)))/16 if p else None
            dy=(s16(e.peek16(a+0x22))-s16(e.peek16(p+26)))/16 if p else None
            if cur.get(n,(None,))[0]!=w: print(f,n,ST[w],'親',par,'速さ',v,'親からのずれ',dx,dy,'向き',s16(e.peek16(a+0x14)))
            cur[n]=(w,f)
        elif n in cur: print(f,n,'消えた'); cur.pop(n)
