"""歩く機体の別種（動き $060A2C74）の考える処理（状態）ごとに、続いた長さ・横と縦の速さ・次の状態を数える。python3 w2bb4_states.py l2_boss_m1_go.st 3000（レイノス2 解析 58 の 5 章）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
cur={}; dur=collections.defaultdict(list); nxt=collections.defaultdict(collections.Counter); v=collections.defaultdict(collections.Counter)
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    for n in range(9,249):
        if L(OT+120*n+4)!=0x060A2C74: cur.pop(n,None); continue
        st=L(OT+120*n)&0xFFFF; v[st][(abs(s16(e.peek16(OT+120*n+0x10)))/16,s16(e.peek16(OT+120*n+0x12))/16)]+=1
        if n in cur and cur[n][0]!=st: dur[cur[n][0]].append(f-cur[n][1]); nxt[cur[n][0]]['%04X'%st]+=1; cur[n]=(st,f)
        elif n not in cur: cur[n]=(st,f)
for st in sorted(dur,key=lambda s:-len(dur[s])):
    d=sorted(dur[st]); print('%04X'%st,'回',len(d),'長さ',d[0],d[len(d)//2],d[-1],'次',dict(nxt[st]),'速さ(横,縦)',v[st].most_common(3))
