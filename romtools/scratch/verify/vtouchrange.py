"""検証 571：触れる範囲を実機で測る。相手を画面のまん中へ置き、ほかの物を消し、自機を 2 px ずつずらして 1 f 進める。自機の箱は横 ±10・縦 ±20。使い方：python3 vtouchrange.py"""
import sys; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v')
def R():
    m=e.ram(); k=max(q for q in m if q<=0x7E14CA); r=m[k]; o=0x7E0000-k; return lambda a:r[a+o]|r[a+o+1]<<8
def P(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0001+a,'|u1',v>>8&255)
for name,st,H in (('場面 11 の飛ぶボスの突進','sc11_play',0xCF7F),('ステージ2 の岩','s2_k28',0xAC17),('ボスの岩','s2_right_bot',0xB1B4),('場面 17 の砲','sc17_fight',0xDE21)):
    e.load(open('assets/original/romdata/states/st_%s.bin'%st,'rb').read()); sl=None
    for f in range(900):
        W=R(); c=[s for s in range(0x1578,0x17BD,0x3A) if W(s)==H and W(s+10)<0x8000]
        if c and (f>5 or H==0xCF7F): sl=c[0]; break
        P(0x14D4,256); e.step([])
    if sl is None: print(name,'居ない'); continue
    B=W(sl+8); sv=e.save(); out=[]
    for ax in (0,1):
        for d in range(-90,91,2):
            e.load(sv); W=R(); hx,hy=128,112
            for s in range(0x1286,0x17BD,0x3A):
                if s!=sl and s!=0x14CA and H!=0xDE21: P(s,0)
            P(0x14D4,256); P(sl+0x22,hx); P(sl+0x26,hy); P(0x14EC,hx+(d if ax==0 else 0)); P(0x14F0,hy+(d if ax else 0)); P(0x14E4,0); P(0x14E8,0); e.step([])
            W=R(); out.append((ax,d,256-W(0x14D4),W(0x14E4)))
    for ax in (0,1):
        t=[(d,h,v) for a,d,h,v in out if a==ax and (h or v in(0xFFFD,0xFFFE,0xFFFC))]
        g=[d for d in range(t[0][0],t[-1][0]+1,2) if d not in {q[0] for q in t}] if t else []; print(name,'箱 %04X'%B,'とび',g[:4],'横' if ax==0 else '縦','触れるずれ',(t[0][0],t[-1][0]) if t else [ (o[1:]) for o in out[:2]],'傷',sorted({q[1] for q in t}),'横の速さ',sorted({'%04X'%q[2] for q in t}))
