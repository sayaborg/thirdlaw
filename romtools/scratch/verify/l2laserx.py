# レイノス2：L-90000（番号 53）と L-90000X（54）を撃ち続け、線の色の番号と太さを f ごとに比べる（検証 388 章）。使い方：python3 …
import sys; sys.path[:0]=['romtools']
import inspect, leynos2_laser as L
from leynos2_vdp1 import parse, cmds
W=L.W; e=L.e if hasattr(L,'e') else W.e
def run(k):
    W.load('l2_m1_play.st'); e.run(2); W.setslot(2,k); e.run(10); R=[]
    for f in range(90):
        e.step(['B']); q=[t for t in cmds(parse(e.save())[0]) if t['cmd']==4 and t['colr']&0xFF00==0x2100 and t['xy'] and max(p[0] for p in t['xy'])-min(p[0] for p in t['xy'])>60]
        ys=[p[1] for p in q[0]['xy']] if q else None; R.append((q[0]['colr']&255,max(ys)-min(ys)+1) if q else None)
    return R
a,b=run(53),run(54)
print('同じ f',sum(x==y for x,y in zip(a,b)),'/',len(a)); print([x for x in zip(range(90),a,b) if x[1]!=x[2]][:20]); print(b[20:60])
