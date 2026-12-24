"""検証 571：場面 17 の砲（$82:DE21）に触れる範囲を実機で測る。自機を 4 px ずつずらして 1 f 進め、速さが左 2・下 2 に書かれる所を数える。使い方：python3 v17guntouch.py"""
import sys; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v')
def R():
    m=e.ram(); k=max(q for q in m if q<=0x7E14CA); r=m[k]; o=0x7E0000-k; return lambda a:r[a+o]|r[a+o+1]<<8
def P(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0001+a,'|u1',v>>8&255)
S=lambda v:v-65536 if v>32767 else v
e.load(open('assets/original/romdata/states/st_sc17_fight.bin','rb').read()); e.step([]); sv=e.save(); W=R()
g=[s for s in range(0x1578,0x17BD,0x3A) if W(s)==0xDE21][0]; print('砲',S(W(g+0x22)),S(W(g+0x26)),'自機',S(W(0x14EC)),S(W(0x14F0)))
# 砲は体の絵の位置から毎 f 置き直されるので、自機の側を動かす
H=[];gx,gy=0,0
for dx in range(-60,61,4):
    for dy in range(-60,61,4):
        e.load(sv); W=R(); P(0x14D4,256); P(0x14EC,(W(g+0x22)+dx)&65535); P(0x14F0,(W(g+0x26)+dy)&65535); P(0x14E4,0); P(0x14E8,0); e.step([]); W=R()
        if W(0x14E4)==0xFFFE and W(0x14E8)==2: H.append((dx,dy))
if H: print('砲に触れる範囲（自機−砲）横',min(h[0] for h in H),max(h[0] for h in H),'縦',min(h[1] for h in H),max(h[1] for h in H),len(H))
else: print('触れず',[(hex(W(0x14E4)),hex(W(0x14E8)))])
