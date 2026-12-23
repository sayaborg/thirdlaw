# レイノス2：敵を 1 つ倒した時（耐久 0）に、倒さない時と比べて、早く消えた・処理が替わったほかの物を出す（検証 534 章）。使い方：python3 l2orphans.py f数 状態:任務…
import sys; sys.path[:0]=['romtools','tools']
from saturn_emu import Sat; from l2kinds import NAME
e=Sat(); e.run(2); F=int(sys.argv[1]); L=lambda a:e.peek16(a)<<16|e.peek16(a+2); OT=0x06018824
def snap(): return {n:L(OT+120*n+4) for n in range(4,125) if 0x06000000<L(OT+120*n+4)<0x06100000}
done=set()
for q in sys.argv[2:]:
    st,M=q.split(':'); M=int(M); nm=lambda h:NAME.get((M,'%X'%h),'%X'%h); b=open('/home/claude/rom/saturn_save/%s.st'%st,'rb').read()
    def run(k):
        e.load(b); e.run(1); o=[]
        for f in range(F):
            e.poke8(0x060189A8,2); e.poke8(0x060189A9,188)
            if k and f==0: e.poke8(OT+120*k+0x1C,0); e.poke8(OT+120*k+0x1D,0)
            e.step([]); o.append(snap())
        return o
    e.load(b); e.run(1); s=snap(); es=[n for n in range(81,113) if n in s and 0<e.peek16(OT+120*n+0x1C)<32768 and s[n]>=0x060A0000]
    if not es: print(st,'敵なし'); continue
    base=run(0)
    for a in es:
        h=s[a]
        if (M,h) in done: continue
        done.add((M,h)); k=run(a); o=[]
        for n in base[0]:
            if n==a: continue
            dk=next((f for f in range(F) if n not in k[f]),None); db=next((f for f in range(F) if n not in base[f]),None)
            if dk is not None and (db is None or db>dk+20): o.append('%d:%s 消える f%d'%(n,nm(base[0][n]),dk))
        print(st,'任務',M,'倒す %d:%s'%(a,nm(h)),'' if k[-1].get(a)!=h else '（枠は残る）','|',' / '.join(o) or '—',flush=True)
