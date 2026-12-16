"""レイノス2：機体 8 機を 1 面目で作り、歩き・ダッシュ・跳び・重力・空中の横・耐久力を測る（解析 44）。
  python3 romtools/leynos2_bodies.py 0 1 2 …   # 状態 l2_body{n}_b.st が無ければ l2_main_loaded.st から作る（解析 03 の 3 章の手順）"""
import sys, time; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from saturn_emu import Sat
SS='/home/claude/rom/saturn_save/'
e=Sat(); e.run(2)
base=open(SS+'l2_main_loaded.st','rb').read()
REC=0x06018960
def s16(v): return v-65536 if v>=32768 else v
def make(n):
    e.load(base); e.run(1)
    assert e.peek16(0x0605404E)==0x6D43, hex(e.peek16(0x0605404E))
    e.poke8(0x0605404E,0xED); e.poke8(0x0605404F,n)
    for k in range(55): e.run(4,['B']); e.run(96)
    open(SS+'l2_body%d_b.st'%n,'wb').write(e.save())
def meas(n):
    st=open(SS+'l2_body%d_b.st'%n,'rb').read(); r={}
    e.load(st); e.run(30)
    hp=e.peek16(0x060189A8)
    mx=0
    for f in range(150): e.step(['RIGHT']); mx=max(mx,s16(e.peek16(REC+0x3C)))
    r['walk']=mx
    e.load(st); e.run(30); mx=0
    for f in range(150): e.step(['RIGHT','R2']); mx=max(mx,s16(e.peek16(REC+0x3C)))
    r['dash']=mx
    e.load(st); e.run(30); y0=s16(e.peek16(REC+0xA2)); vys=[]; ys=[]
    for f in range(120):
        e.step(['A'] if f<3 else []); vys.append(s16(e.peek16(REC+0x3E))); ys.append(s16(e.peek16(REC+0xA2)))
    r['v0']=min(vys); r['tap_h']=round((y0-min(ys))/1.0,1)
    d=[vys[i+1]-vys[i] for i in range(10,30)]; r['grav']=max(set(d),key=d.count)
    e.load(st); e.run(30); ys=[]
    for f in range(120): e.step(['A']); ys.append(s16(e.peek16(REC+0xA2)))
    r['hold_h']=y0-min(ys)
    e.load(st); e.run(30); mx=0
    for f in range(60): e.step(['A','RIGHT'] if f<40 else ['RIGHT']); mx=max(mx,s16(e.peek16(REC+0x3C)))
    r['airx']=mx; r['hp']=hp
    return r
t=time.time()
for n in [int(a) for a in sys.argv[1:]]:
    import os
    if not os.path.exists(SS+'l2_body%d_b.st'%n): make(n)
    print(n, meas(n), round(time.time()-t), flush=True)
