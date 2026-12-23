# ヴァルケン：敵を 1 つ倒した時（耐久 −1）に、倒さない時と比べて、ほかの物の枠がどうなるかを見る（検証 534 章）
# 使い方：python3 vorphans.py 割る数 余り [見る f 150]  出力：場面・倒した物の処理 → 60 f 以内に消えた／処理が替わった、ほかの物（倒さない時には起きないものだけ）
import sys,glob,os; sys.path[:0]=['romtools']
from emu import Emu
n,r=int(sys.argv[1]),int(sys.argv[2]); F=int(sys.argv[3]) if len(sys.argv)>3 else 150
e=Emu('v'); SL=[0x14CA+k*0x3A for k in range(-54,14)]; EN=[a for a in SL if 0x1578<=a<=0x17F6]
def ram(): return bytes(e.ram()[0x7E0000])
w=lambda m,a:m[a]|m[a+1]<<8
def put(a,v): e.data.memory.assign(0x7E0000+a,'<u2',v&65535)
def run(b,kill):
    e.load(b); out=[]
    for f in range(F):
        put(0x14D4,256)
        if f==0 and kill: put(kill+10,-1)
        e.step([]); m=ram(); out.append({a:w(m,a) for a in SL if a!=0x14CA and w(m,a)>=0x8000})
    return out,m
done=set()
for i,p in enumerate(sorted(glob.glob('assets/original/romdata/states/st_*.bin'))):
    if i%n!=r: continue
    b=open(p,'rb').read()
    try: e.load(b)
    except Exception: continue
    e.step([]); m=ram(); sc=w(m,0x19D0); par=[a for a in EN if w(m,a)>=0x8000 and 0<w(m,a+10)<0x8000 and (sc,w(m,a)) not in done]
    if not par: continue
    base,_=run(b,None); t0=w(m,0x19C2)
    for a in par[:6]:
        h=w(m,a)
        if (sc,h) in done: continue
        k,_=run(b,a)
        if k[60].get(a)==h and k[-1].get(a)==h: continue   # 倒れなかった（会話で止まっている など）
        done.add((sc,h)); o=[]
        for q in SL:
            if q==a or q not in base[0]: continue
            dk=next((f for f in range(F) if k[f].get(q) is None),None); db=next((f for f in range(F) if base[f].get(q) is None),None)
            ck=next((f for f in range(F) if k[f].get(q)!=k[0].get(q)),None); cb=next((f for f in range(F) if base[f].get(q)!=base[0].get(q)),None)
            if dk is not None and (db is None or db>dk+20): o.append('%04X %04X 消える f%d'%(q,base[0][q],dk))
            elif db is not None and (dk is None or dk>db+20): o.append('%04X %04X 倒さなければ f%d に消える'%(q,base[0][q],db))
            elif ck is not None and (cb is None or cb>ck+20): o.append('%04X %04X→%04X f%d'%(q,k[0][q],k[ck].get(q,0),ck))
        print(os.path.basename(p)[:-4],'場面',sc,'倒す %04X @%04X'%(h,a),'|',' / '.join(o) or '—',flush=True)
