# 処理落ちの測り（検証 122）：$19C2（主の回りの数え。処理落ちで止まる）が進まなかった f の続きの長さの分布。
#  1〜2 f の止まり＝処理落ち、長い止まり＝話・切りかえ。自機は無敵、話は A で送る。 python3 vlag.py f数 状態…
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
e=Emu('v'); N=int(sys.argv[1])
for st in sys.argv[2:]:
    e.load(open(D+st,'rb').read()); prev=rd(e.ram()[0x7e0000],0x19C2); runs=collections.Counter(); z=0; adv=0
    for f in range(N):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        e.step(['A'] if f%20==0 else [])
        c=rd(e.ram()[0x7e0000],0x19C2)
        if c!=prev: adv+=1; (runs.update([z]) if z else None); z=0
        else: z+=1
        prev=c
    short=sum(n*k for k,n in runs.items() if k<=2)
    print(st,'進んだ f',adv,'短い止まり（1〜2 f）の f',short,'長い止まり',{k:n for k,n in runs.items() if k>2}, '末尾の止まり',z)
