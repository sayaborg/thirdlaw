# 散弾 1 発（Y）または機関砲 1 発（B）を、敵の dx px 左から撃ち、その敵の耐久力（＋1C）がフレームごとにどう減るかを見る
# 敵の探し方と自機の運び方は romtools/leynos2_hunt.py と同じ（敵は物体 81〜112、位置は（＋20 − 0x4000）÷ 16 が自機からの px）
# 使い方：python3 romtools/leynos2_sg_hit.py 状態（例 l2_run_m1_12000.st） Y 距離px（的の左から撃つので負。例 -30）。2 フレーム押して 1 発、18 フレーム目にもう 1 発
import sys; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from saturn_emu import Sat
e=Sat(); e.run(2); st=open(sys.argv[1],'rb').read(); btn=sys.argv[2]; dx=int(sys.argv[3])
def L(a): return (e.peek16(a)<<16)|e.peek16(a+2)
def W32(a,v):
    for i in range(4): e.poke8(a+i,(v>>(24-8*i))&255)
def objs():
    out=[]
    for n in range(81,113):
        a=0x06018824+n*120; h=L(a+4) or L(a); hp=e.peek16(a+0x1C)
        if (h>>16)==0x060A and 0<hp<=20000: out.append((n,h,hp,(e.peek16(a+0x20)-0x4000)/16,(e.peek16(a+0x22)-0x4000)/16))
    return out
e.load(st); e.run(3)
if btn=='Y': e.run(6,['Y']); e.run(34)
tgt=None
for k in range(4000):
    o=[x for x in objs() if abs(x[3])<300 and abs(x[4])<24]
    if o: tgt=min(o,key=lambda x:abs(x[3])); break
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step(['RIGHT'] if (k//400)%3!=2 else ['LEFT'])
print('的',tgt,'探したフレーム',k)
px,py=L(0x060189FC),L(0x06018A00); W32(0x060189FC,(px+int((tgt[3]+dx)*16))&0xFFFFFFFF); W32(0x06018A00,(py+int(tgt[4]*16))&0xFFFFFFFF)
for k in range(6): e.step(['RIGHT'])
a=0x06018824+tgt[0]*120; e.poke8(a+0x1C,0x4E); e.poke8(a+0x1D,0x20)   # 耐久力を 20000 にして、倒れずに全部の粒を受けるようにする
prev=e.peek16(a+0x1C); log=[]
for f in range(60):
    e.step([btn] if (f<2 or 18<=f<20) else []); h=e.peek16(a+0x1C)
    if h!=prev: log.append((f,prev-h)); prev=h
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
print(btn,'dx',dx,'減り（フレーム, 量）',log,'合計',sum(d for _,d in log))
