# レイノス2：任務 3 の試合の相手（物 112）の顔を段ごとに実機で見る：自機と逆を向いた f、段の途中で顔が変わった f（検証 379 章。377.2 の表の実）。使い方：python3 romtools/scratch/verify/l2duelface.py 状態 f 数
import sys,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
st,N=sys.argv[1],int(sys.argv[2]); T=0x06018824; e=Sat(); e.run(2); e.load(open(f'/home/claude/rom/saturn_save/{st}.st','rb').read()); e.run(1)
P=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); S=lambda v:v-65536 if v&0x8000 else v
while e.peek16(0x06018A58)&0x200:   # 一時停止を START で解く（検証 222）
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
o=T+120*112; C=collections.defaultdict(lambda:[0,0,0,0]); q=None
for f in range(N):
    e.poke8(0x060189A8,0x0B); e.poke8(0x060189A9,0xB8)
    e.step(['LEFT' if f//90%2 else 'RIGHT'])   # 自機は 90 f ごとに左右へ
    if not P(o+4): break
    s=P(o)&0xFFFF; x=S(e.peek16(o+0x20)); px=S(e.peek16(0x060189AC)); fc=e.peek8(o+0xE)&1; c=C[s]; c[0]+=1
    if abs(px-x)>16 and (px<x)!=bool(fc): c[1]+=1
    if q and q[0]==s and q[1]!=fc: c[2]+=1
    if q and q[0]!=s and q[1]!=fc: c[3]+=1
    q=(s,fc)
print(st,'f',f+1,'段：[f, 自機と逆の f, 段の途中で変わった回, 段に入る時に変わった回]')
for s,c in sorted(C.items()): print('  %04X'%s,c)
