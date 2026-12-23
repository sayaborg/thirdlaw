# レイノス：耐久が尽きても消えずに段が替わる物を実機で総当たり（検証 531 章）。使い方：lystages.py 状態 [先に進める f]
#  敵の枠の物 1 種類ずつ、耐久（＋$14）を −1 にして 90 f 進め、処理・絵の並び（＋4）・箱（＋$10）・耐久を 1・8・40・90 f で並べる。消える物は「消える」
import sys; sys.path[:0]=['romtools']
from leynos_watch import emu, mem, w16, s16, s32, SLOTS, D
n=sys.argv[1]; e=emu(); e.load(open(D+n+'.bin','rb').read()); e.run(1)
put=lambda a,v: e.data.memory.assign(0xFF0000+a,'|u1',v&255)
def step(): put(0xB044,16); e.run(1)
for _ in range(int(sys.argv[2]) if len(sys.argv)>2 else 2): step()
b=e.em.get_state(); m=mem(e); by=lambda m,a: int(m[a]); seen=set(); row=lambda m,s: (w16(m,s),w16(m,s+4),w16(m,s+0x10),by(m,s+0x14))
def trace(k):
    e.load(b); 
    if k is not None: put(k+0x14,0xFF)
    o=[]
    for f in range(1,91):
        step()
        if f in(1,8,40,90): o.append(row(mem(e),k if k is not None else 0))
    return o
for s in SLOTS:
    h,p,q,hp=row(m,s)
    if h<0x400 or h in seen or not 0<hp<128: continue
    seen.add(h); t=trace(s)
    r='消える' if any(x[0]==0 for x in t) else ' → '.join('%04X 絵%04X 箱%04X 耐久%d'%x for x in t)
    print(n,'枠%04X 処理%04X 絵%04X 箱%04X 耐久%d：'%(s,h,p,q,hp),r)
