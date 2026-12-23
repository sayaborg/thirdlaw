# ヴァルケン場面 9 の 4 機目の出方（設計の見直し 113）
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/st_sc09_late.bin','rb').read())
W=lambda m,a: struct.unpack_from('<h',m,a)[0]; U=lambda m,a: struct.unpack_from('<H',m,a)[0]; t=None
# 使い方：python3 v9four.py。数え $0212 を 2 にして、今いる敵を倒れた処理 $84:BD13 へ移し、4 機目の出方を f ごとに出す
for f in range(3000):
    m=bytes(e.ram()[0x7E0000]); e.data.memory.assign(0x7E14D4,'<u2',400)
    hs=[a for a in range(0x0600,0x1A00) if U(m,a)==0xCB5F and m[a+2] in (0x82,0x83)]
    if t is None:
        for a in range(0x1578,0x17F7,0x3A):
            if 0xCB30<=U(m,a)<=0xCBBA and f==0: e.data.memory.assign(0x7E0212,'<u2',2); e.data.memory.assign(0x7E0000+a,'<u2',0xBD13); e.data.memory.assign(0x7E0000+a+2,'<u2',0x8483)
        if hs: t=hs[0]; n=0; print('出た',f,hex(t))
    if t:
        if n<40 or n%50==0: print(n,hex(U(m,t)),'横',W(m,t+0x22),'縦',W(m,t+0x26),'縦の速さ',round(W(m,t+0x1E)+U(m,t+0x1C)/65536,3),round(W(m,t+0x20)+U(m,t+0x1E)/65536,3))
        n+=1
        if n>400: break
    e.step([])
print('数え',U(m,0x212))
