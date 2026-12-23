# レイノス2：状態ごとに、物の処理・耐久・装甲・箱（中心横, 半幅, 中心縦, 半高）・位置を並べる（検証 536 章）。使い方：python3 l2objlist.py 状態[:進める f] …
import sys; sys.path[:0]=['romtools','tools']
from saturn_emu import Sat; from l2kinds import NAME
e=Sat(); e.run(2); OT=0x06018824; s=lambda v:v-65536 if v>32767 else v; L=lambda a:e.peek16(a)<<16|e.peek16(a+2)
for q in sys.argv[1:]:
    st,f=(q.split(':')+['3'])[:2]; e.load(open('/home/claude/rom/saturn_save/%s.st'%st,'rb').read()); e.run(int(f)); print('==',st)
    for k in range(4,113):
        b=OT+120*k; h=L(b+4)
        if not 0x06000000<h<0x06100000 or (19<=k<81): continue
        bx=L(b+76); R=[]; a=bx
        while 0x06020000<=bx<0x06100000 and e.peek16(a)!=0xFFFF and len(R)<8: R.append(tuple(s(e.peek16(a+2*j))//16 for j in range(4))); a+=8
        print(k,'%X'%h,'耐久',s(e.peek16(b+0x1C)),'装甲',s(e.peek16(b+0x1E)),'位置',s(e.peek16(b+0x20))//16,s(e.peek16(b+0x22))//16,'印',e.peek8(b+14),'箱',R)
