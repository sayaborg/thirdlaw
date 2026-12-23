# レイノス：敵を 1 つ倒した時（耐久 $FF）に、倒さない時と比べて、早く消えたほかの物と弾を出す（検証 534 章）。使い方：python3 lyorphans.py 割る数 余り [f 数 150]
import sys,glob,os; sys.path[:0]=['romtools']
from leynos_watch import emu,mem,w16,SLOTS,D
n,r=int(sys.argv[1]),int(sys.argv[2]); F=int(sys.argv[3]) if len(sys.argv)>3 else 150
e=emu(); poke=lambda a,v:e.data.memory.assign(0xFF0000+a,'|u1',v)
ALL=list(range(0xB080,0xB9C0,0x2C)) if not SLOTS else sorted(set(SLOTS))
def run(b,k):
    e.load(b); o=[]
    for f in range(F):
        poke(0xB044,100)
        if k and f==0: poke(k+0x14,0xFF)
        e.step([]); m=mem(e); o.append({a:w16(m,a) for a in ALL if w16(m,a)})
    return o
done=set()
for i,p in enumerate(sorted(glob.glob(D+'*.bin'))):
    if i%n!=r: continue
    b=open(p,'rb').read(); e.load(b); e.step([]); m=mem(e); sc=w16(m,0xF000)
    es=[a for a in range(0xB3A0,0xB559,0x2C) if w16(m,a) and 0<m[a+0x14]<128]
    if not es: continue
    base=run(b,0)
    for a in es:
        h=w16(m,a)
        if (os.path.basename(p)[:9],h) in done: continue
        k=run(b,a); done.add((os.path.basename(p)[:9],h))
        if k[60].get(a)==h: print(os.path.basename(p)[:-4],'%04X 倒れない'%h); continue
        o=[]
        for q in base[0]:
            if q==a: continue
            dk=next((f for f in range(F) if q not in k[f]),None); db=next((f for f in range(F) if q not in base[f]),None)
            ck=next((f for f in range(F) if k[f].get(q)!=base[0][q]),None); cb=next((f for f in range(F) if base[f].get(q)!=base[0][q]),None)
            if dk is not None and (db is None or db>dk+20): o.append('%04X:%04X 消える f%d'%(q,base[0][q],dk))
            elif ck is not None and (cb is None or cb>ck+20): o.append('%04X:%04X→%04X f%d'%(q,base[0][q],k[ck].get(q,0),ck))
        print(os.path.basename(p)[:-4],'倒す %04X'%h,'|',' / '.join(o) or '—',flush=True)
