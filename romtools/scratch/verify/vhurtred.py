# ヴァルケン：自機が傷を受けた時に背景が赤く染まるか・何 f か・自機が点滅するかを、面ごとに自然な傷で見る（検証 565 章）。使い方：python3 vhurtred.py 状態…
#  傷の f から 30 f の、画面の赤の平均 − 緑と青の平均 の、傷の 2 f 前からの差と、画面の明るさの差
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
import numpy as np
e=Emu('v')
for st in sys.argv[1:]:
    try: e.load(open('assets/original/romdata/states/%s.bin'%st,'rb').read())
    except Exception: print(st,'無い'); continue
    n=0; pre=None; pv=None; t=None; o=[]
    for f in range(2600):
        b=e.ram()[0x7E0000]; W=lambda a:struct.unpack_from('<H',b,a)[0]
        if t is None: e.data.memory.assign(0x7E14D4,'<u2',256)
        e.step(['A'] if f%40<2 else (['RIGHT'] if f%240<70 else [])); b=e.ram()[0x7E0000]; h=W(0x14D4)
        if t is None and h>=256 and f%2: continue
        a=np.asarray(e.em.get_screen())[:, :, :3].astype(int); q=(a[...,0].mean()-(a[...,1].mean()+a[...,2].mean())/2, a.mean())
        if t is None:
            if h<256: t=f; pre=pv; o=[]; d=256-h; ph='%04X'%W(0x14CA)
            pv=q
        if t is not None:
            o.append(round(q[0]-pre[0]) if pre else 0)
            if f-t>=29:
                print(st,'傷',d,'自機',ph,'重 %X'%W(0x1958),'赤み',' '.join(map(str,o)),flush=True); t=None; n+=1; pv=None
                if n>=2: break
    if not n: print(st,'2600 f の間に傷が無い')
