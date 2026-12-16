"""任務 6 の 68 機：添え値 1 の弾（記録 $06039394）が何 f 生きるか、どの処理を通るか、速さの変わりを数える。python3 r19_p1.py l2_m6_route1.st 1000（レイノス2 解析 58）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
alive={}; life=collections.Counter(); hs=collections.Counter(); vs=collections.Counter(); dv=collections.Counter()
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    for n in range(9,249):
        h=L(OT+120*n+4); r=L(OT+120*n)
        if r==0x06039394 and h:
            v=(s16(e.peek16(OT+120*n+0x10)),s16(e.peek16(OT+120*n+0x12)))
            if n in alive: dv[(v[0]-alive[n][1][0],v[1]-alive[n][1][1])]+=1; alive[n]=(alive[n][0],v)
            else: alive[n]=(f,v); vs[v]+=1
            hs['%08X'%h]+=1
        elif n in alive: life[f-alive.pop(n)[0]]+=1
print('命 f',sorted(life.items())); print('処理',hs.most_common()); print('出たときの速さ',vs.most_common(6)); print('1 f の速さの変わり',dv.most_common(6))
