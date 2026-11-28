import numpy as np, json
from emu import *
e=Emu('v')
def table(stbytes, H=None):
    e.load(stbytes); e.run(2); r=e.ram()[0x7e0000]; ram=np.frombuffer(r,np.uint8)
    w=lambda a:int(ram[a])|(int(ram[a+1])<<8)
    W=w(0x1a50)*16; Hh=(w(0x1a4e)+224)
    best=None
    # 終端 0xFFFF（種類の位置）から逆にたどる
    for a in range(0x2000,0xfff0,2):
        if w(a)!=0xffff: continue
        k=0; b=a-8
        while b>=0x2000:
            kind,x,y,sub=w(b),w(b+2),w(b+4),w(b+6)
            if not (kind<0x80 and kind%2==0 and x<=W+64 and y<=Hh+64 and sub<0x40): break
            k+=1; b-=8
        if k>=3 and (best is None or k>best[0]): best=(k,b+8)
    if not best: return None
    k,b=best; return dict(addr=hex(0x7e0000+b),recs=[[w(b+8*i),w(b+8*i+2),w(b+8*i+4),w(b+8*i+6)] for i in range(k)])
if __name__=='__main__':
    from collections import Counter
    out={}
    for sc,f in [(0,'st_v2.bin')]+[(s,f'st_sc{s:02x}_23.bin') for s in range(1,0x12)]:
        t=table(open(f,'rb').read())
        if t is None: print(hex(sc),'none'); continue
        out[sc]=t; print(hex(sc),t['addr'],len(t['recs']),'kinds',dict(Counter(hex(r[0]) for r in t['recs'])))
    json.dump(out,open('scenes/objects.json','w'))
