"""任務 4 の強い機体（$060A4A84、coverage R2）：撃つ状態（$060A5150）に入ったら腕の向き（＋0x14）をわざと上の端 $C4 に書き、自機の方へ戻る 1 フレームの量を見る（試すための書きかえ）。python3 r2b.py l2_m4_r4b.st 3000
（レイノス2 解析 56。状態は /home/claude/rom/saturn_save/）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
done=set(); log=collections.defaultdict(list)
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step([])
    for n in range(81,113):
        a=OT+120*n; br=L(a)&0xFFFF
        if L(a) in (0x060A5150,):
            if n not in done:
                done.add(n); e.poke8(a+0x14,0x00); e.poke8(a+0x15,0xC4); print(f,'物',n,'腕を $C4 に書いた。回す量のバイト',e.peek8(a-26))
            if len(log[n])<30: log[n].append(s16(e.peek16(a+0x14)))
for n,v in log.items(): print('物',n,'向き',v,'差',[v[i]-v[i-1] for i in range(1,len(v))])
