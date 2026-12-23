# レイノス2 任務 1 の戦車 R5 の体の縦の揺れ（$060A42E8：位相 ＋48・6 回ずらし。検証 461.2）を、自機との縦の差で見る。使い方：python3 l2tankbob.py
import sys; sys.path[:0]=['romtools']
from saturn_emu import Sat
e=Sat(); e.run(2)
s=lambda v:v-65536 if v&32768 else v;O=lambda n:0x06018824+120*n
for st in ['l2_begin_m1','l2_play_m1_3000','l2_run_m1_3000','l2_run_m1_6000','l2_run_m1_9000','l2_m1_play','l2_m1_enemy']:
    e.load(open('/home/claude/rom/saturn_save/%s.st'%st,'rb').read()); e.run(1)
    T=[n for n in range(60,113) if e.peek16(O(n)+4)==0x60A and e.peek16(O(n)+6)==0x4238]
    print(st,T)
    if T:
        n=T[0]; ys=[];
        for f in range(70): ys.append((s(e.peek16(O(n)+0x22))-s(e.peek16(O(3)+0x22)))/16); e.step([])
        print(ys); break
