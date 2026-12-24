# ヴァルケン：場面 14 のエースが自機のそばに居る f・跳び・突進・自機の傷を実機で数える（検証 604 章）
# 使い方：python3 romtools/scratch/verify/v14cling.py lr ／ 地図の横 px（歩いて行って、そこに居る）
import sys,struct,collections; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/st_sc14_play.bin','rb').read()); e.data.update_ram(); T=collections.Counter(); C=collections.Counter(); D=[]; prev=0; hurt=0; ph=256; q=sys.argv[1]
def ram(): r=e.ram()[0x7E0000]; return lambda a: struct.unpack_from('<H',r,a)[0]
for f in range(6000):
    w=ram()
    if w(0x14D4)==w(0x14FE):   # 耐久の写しが追いついてから満タンに戻す
        for a in(0x7E14D4,0x7E14FE): e.data.memory.assign(a,'|u1',0); e.data.memory.assign(a+1,'|u1',1)
    x=w(0x14EC)+w(0x19CC)
    e.step((['RIGHT'] if f//240%2==0 else ['LEFT'])+(['B'] if f%90<20 else []) if q=='lr' else ['RIGHT'] if x<int(q)-8 else ['LEFT'] if x>int(q)+8 else [])
    w=ram(); hp=w(0x14D4); hurt+=ph-hp if hp<ph<=256 else 0; ph=hp
    for t in range(0x1578,0x17F6,0x3A):
        h=w(t)
        if 0xD9C0<=h<0xDA60:
            C['%X'%h]+=1; D.append(abs((w(t+0x22)-w(0x14EC)+32768)%65536-32768)); T['%X→%X'%(prev,h)]+=h!=prev; prev=h
D.sort(); print(q,'横の差の中央',D[len(D)//2],'48 px 以内',sum(d<48 for d in D),'処理の f',dict(C),'移り',{k:v for k,v in T.items() if v},'傷',hurt)
