"""検証 572：ヴァルケン場面 11 の飛ぶボスの左向きの突進（処理 $82:CF7F。571 章は速さの上のバイトを書き落として右へ戻っていた）。横の速さを書いて傾きを替え、ボスを自機のまわりへ置いた総当たりで、傷の入る範囲を出す。使い方：python3 v11ramleft.py"""
import sys; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v')
def R():
    m=e.ram(); k=max(q for q in m if q<=0x7E14CA); r=m[k]; o=0x7E0000-k; return lambda a:r[a+o]|r[a+o+1]<<8
def P(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0001+a,'|u1',v>>8&255)
e.load(open('assets/original/romdata/states/st_sc11_play.bin','rb').read()); e.step([]); sv=e.save(); S=lambda v:v-65536 if v>32767 else v
W=R(); print('slot',[hex(W(0x1578+2*i)) for i in range(29)],'player',S(W(0x14EC)),S(W(0x14F0)),hex(W(0x14CA)))
sl=0x1578; W=R(); mx,my=S(W(0x14EC)),S(W(0x14F0))
# 向きと傾きごとに、触れる四角（自機の箱 ±10・±20 を引く前）を、横と縦の総当たりで
for vx in (-0x40,-0xC0,-0x200):
    X=[];Y=[]
    for dx in range(-110,111,6):
        for dy in range(-90,91,6):
            e.load(sv); P(0x14D4,256); P(sl+0x18,0); P(sl+0x1A,vx>>8&0xFFFF); P(sl+0x18,(vx&255)<<8); 
            P(sl+0x1C,0);P(sl+0x1E,0); P(sl+0x22,mx-dx); P(sl+0x26,my-dy); e.step([]); W=R()
            if W(0x14D4)<256: X.append(S(W(0x14EC))-S(W(sl+0x22))); Y.append(S(W(0x14F0))-S(W(sl+0x26))); st=(W(sl+0x32),hex(W(sl+0xE)))
    print('横の速さ %+.2f'%(S(vx)/256),(min(X),max(X),min(Y),max(Y),len(X),st) if X else None,flush=True)
