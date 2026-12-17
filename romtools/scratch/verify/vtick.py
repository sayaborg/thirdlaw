# 物の処理が毎 f 回るか（検証 122）：指定の処理の物の速さ（＋18〜＋1E）か位置が変わった f の割合と、変わった f の間の長さの分布。自機は無敵、話は A で送る。
#  python3 vtick.py 状態 処理,処理… [f 数] [near]
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
e=Emu('v'); e.load(open(D+sys.argv[1],'rb').read())
H=tuple(int(x,16) for x in sys.argv[2].split(',')); N=int(sys.argv[3]) if len(sys.argv)>3 else 1500
prev={}; last={}; gaps=collections.Counter(); seen=0; moved=0
for f in range(N):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step(['A'] if f%20==0 else [])
    r=e.ram()[0x7e0000]
    for o in range(0x600,0x1A00,2):
        if rd(r,o+2)!=0x8283 or rd(r,o) not in H: continue
        s=bytes(r[o+0x18:o+0x20])+bytes(r[o+0x22:o+0x28])
        if o in prev and prev[o][0]==f-1:
            seen+=1
            if s!=prev[o][1]:
                moved+=1
                if o in last: gaps[f-last[o]]+=1
                last[o]=f
        prev[o]=(f,s)
print(sys.argv[1], sys.argv[2], '見た f', seen, '変わった f', moved, '間', dict(sorted(gaps.items())))
