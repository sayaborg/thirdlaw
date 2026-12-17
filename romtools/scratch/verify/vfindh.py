# 処理の番地の範囲に入る物が、どの状態に居るかを探す（検証 106）。引数：最初 最後（16 進） f 数
import sys, os, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
lo,hi,N=int(sys.argv[1],16),int(sys.argv[2],16),int(sys.argv[3]); e=Emu('v'); seen=collections.defaultdict(set)
for st in sorted(x for x in os.listdir(D) if x.startswith('st_')):
    e.load(open(D+st,'rb').read())
    for f in range(N):
        e.step([]); r=e.ram()[0x7e0000]
        for b in range(0x600,0x1A00,2):
            h=rd(r,b)
            if rd(r,b+2)==0x8283 and lo<=h<hi: seen['%04X'%h].add(st[3:-4])
for k,v in sorted(seen.items()): print(k,len(v),sorted(v)[:6])
