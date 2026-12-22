# レイノス2：任務 6 の砲 R19（$060A66C4）が出てから最初に撃つ段へ入るまでの f と、始めの砲の向きを実機で見る（検証 377 章）。使い方：python3 romtools/scratch/verify/l2r19first.py 状態 f 数（いま居る R19 に始めの処理 $060A66C4 をもう一度通す）
import sys; sys.path[:0]=['romtools']
from saturn_emu import Sat
st,N=sys.argv[1],int(sys.argv[2]); T=0x06018824; e=Sat(); e.run(2); e.load(open(f'/home/claude/rom/saturn_save/{st}.st','rb').read()); e.run(1)
P32=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); S=lambda v:v-65536 if v&0x8000 else v
B={}; out=[]; seen=set()
for k in range(60,240):
    o=T+120*k
    if P32(o+4)==0x060A67D4:
        e.poke8(o-36+16,0); e.poke8(o-36+17,e.peek8(o+9))
        for i,b in enumerate((0x06,0x0A,0x66,0xC4)): e.poke8(o+4+i,b)
print(st,'難しさ',e.peekL8(0x002FFC00))
for f in range(N):
    e.poke8(0x060189A8,0x0B); e.poke8(0x060189A9,0xB8); e.step([])
    for k in range(60,240):
        o=T+120*k
        if P32(o+4)!=0x060A67D4: seen.discard(k); B.pop(k,None); continue
        if k in seen: continue
        if k not in B: B[k]=[f,e.peek8(o+9),S(e.peek16(o+0x14)),S(e.peek16(o-36+4)),[S(e.peek16(o+0x14))]]
        elif P32(o) not in(0x060A6960,0x060A6970,0x060A6988): out.append((B[k],f-B[k][0])); seen.add(k)
        elif len(B[k][4])<6: B[k][4].append(S(e.peek16(o+0x14)))
for b,t in out: print('  添え値',b[1],'出た f',b[0],'最初の撃つ段まで',t,'表の待ち',b[3],'砲の向き 始め',b[4])
