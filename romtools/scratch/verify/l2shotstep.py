# レイノス2：弾の記録ごとに、1 f に進む px・見えている f・記録の「1 f にくり返す数」（記録の 16 バイト目 → 枠 r10+4）を実機で測る（検証 627 章）
# 使い方：python3 romtools/scratch/verify/l2shotstep.py 状態 [f の数] [start]   start：一時停止のままの状態を START で解く
import sys,math,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; R10=0x06018824-36; st=sys.argv[1]; N=int(sys.argv[2]) if len(sys.argv)>2 else 900
e=Sat(); e.run(2); e.load(open(SAVE+st+'.st','rb').read()); e.run(1)
if 'start' in sys.argv:
    e.step(['START']); e.step(['START']); e.run(6)
def W16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
cur={}; done=collections.defaultdict(list)
def end(n):
    t=cur.pop(n)
    if len(t['p'])>2:
        v=[math.dist(a,b) for a,b in zip(t['p'][1:],t['p'][2:])]
        done[(t['rec'],t['rep'],t['v'])].append((sorted(v)[len(v)//2],len(t['p']),t['life']))
for f in range(N):
    W16(0x060189A8,700); e.run(1)
    for n in range(100,230):
        b=R10+120*n; H=L(b+40); on=H in(0x06035374,0x06035380)
        if n in cur and (not on or H==0x06035374): end(n)
        if on:
            p=(e.peek16(b+68)/16,e.peek16(b+70)/16)
            if n not in cur: cur[n]=dict(rec=e.peek8(b+2),rep=e.peek8(b+4),v=0,p=[],life=e.peek16(b+16))
            t=cur[n]; t['p'].append(p)
            sv=lambda q:q-65536 if q>32767 else q
            t['v']=round(math.hypot(sv(e.peek16(b+52)),sv(e.peek16(b+54)))/16)
for (r,k,v),q in sorted(done.items()):
    q.sort(); print(st,'記録',r,'くり返し +%d'%k,'1 回 %d px'%v,'発',len(q),'1 f に %.1f px'%q[len(q)//2][0],'見えた f 最大',max(x[1] for x in q),'始めの命',max(x[2] for x in q))
