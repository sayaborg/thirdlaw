# ヴァルケン場面 12：始めの会話 9CB6 と画面の左の限りが、画面の横のどこで出る・替わるかを実機で見る（検証 451 章）
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/st_sc13_play.bin','rb').read())
r=lambda a: struct.unpack_from('<h',e.ram()[0x7E0000],a)[0]
W=lambda a,v: [e.data.memory.assign(0x7E0000+a+i,'|u1',(v>>(8*i))&255) for i in(0,1)]
W(0x19D0,11); W(0x0202,0); W(0x01FE,2); W(0x14D2,0x8026); st=None; p=None
for f in range(3500):
    W(0x14D4,256); e.step((['A'] if f%16<2 else []) if r(0x1B7A) or st is None or f-st<700 else ['RIGHT'])
    if st is None:
        if r(0x19D0)==12 and r(0x14CA)&0xffff==0x8A92: st=f
        continue
    k=(r(0x1B7A)!=0,r(0x19C8),r(0x19CA))
    if k!=p: print(f-st,'会話',k[0],'%04X'%(r(0x6E8)&0xffff),'画面',r(0x19CC),r(0x19CE),'限り',k[1:],'自機',r(0x14EC)+r(0x19CC),r(0x14F0)+r(0x19CE)); 
    p=k
    if f-st>1500: break
