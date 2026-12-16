"""任務 5・6 の味方：選ぶ処理（$060A696C）を通った直後の、決めた速さ（r9+8・+10）と、自分から的への向きを比べる。python3 ally_dir.py l2_run_m5_1500.st 3000（レイノス2 解析 58）"""
import sys,math,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
ok=lambda a: 0x06000000<=a<0x060FFFF0
prev={}; diffs=[]; nt=collections.Counter()
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    for n in (9,10,11):
        b=OT+120*n; r10=b-36; r9=b+0x2C; st=L(b)
        if prev.get(n)!=st and prev.get(n) is not None and L(r10+24)!=0xFFFFFFFF and ok(L(r10+24)):
            t=L(r10+24); vx,vy=s16(e.peek16(r9+8)),s16(e.peek16(r9+10))
            dx=s16(e.peek16(t+44+24))-s16(e.peek16(b+0x20)); dy=s16(e.peek16(t+44+26))-s16(e.peek16(b+0x22))
            if (vx,vy)!=(0,0):
                a=math.degrees(math.atan2(vy,vx)-math.atan2(dy,dx)); a=(a+180)%360-180; diffs.append(round(a)); nt[(vx,vy)]+=1
        prev[n]=st
print('向きの差（度、決めた速さ − 的への向き）の数',len(diffs)); print(sorted(diffs))
print('決めた速さ',nt.most_common(10))
