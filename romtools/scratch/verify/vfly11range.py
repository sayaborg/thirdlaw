# ヴァルケン場面 11 の飛ぶボスが居る画面の範囲（検証 445 章）。自機は 90 f ごとに左右へ歩く。値は最小・1 割・中央・9 割・最大
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); W=lambda m,a:struct.unpack_from('<h',m,a)[0]
for st,n in(('st_sc11_play',3000),('st_sc11_guns_shot',3000)):
    e.load(open('assets/original/romdata/states/%s.bin'%st,'rb').read()); s=None; Y=[];X=[]
    for f in range(n):
        e.data.memory.assign(0x7E14D4,'<u2',400); e.step([['LEFT','RIGHT'][f//90%2]]); m=bytes(e.ram()[0x7E0000])
        s=s or next(s for s in range(0x1578,0x17BC,0x3A) if W(m,s)&0xffff in(0xCE58,0xCF7F))
        if W(m,s)==0: break
        Y.append(W(m,s+0x26)); X.append(W(m,s+0x22))
    q=lambda a:(min(a),sorted(a)[len(a)//10],sorted(a)[len(a)//2],sorted(a)[len(a)*9//10],max(a)); print(st,len(Y),'縦',q(Y),'横',q(X),'縦 16 未満',sum(y<16 for y in Y),'208 超',sum(y>208 for y in Y))
