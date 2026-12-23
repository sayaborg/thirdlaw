# レイノス2：任務 6 の砲 R19 が 1 回の撃つ段で何回撃つか（撃った時に入れる数え r11＋2 が増えた回）と、撃つ段・待つ段の f 数を実機で数える（検証 378 章）。使い方：python3 romtools/scratch/verify/l2r19count.py 状態 f 数 [添え値：いま居る R19 をその添え値で始めからやり直す（検証 426 章）]
import sys,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
st,N=sys.argv[1],int(sys.argv[2]); T=0x06018824; e=Sat(); e.run(2); e.load(open(f'/home/claude/rom/saturn_save/{st}.st','rb').read()); e.run(1)
P32=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
for k in range(60,240) if len(sys.argv)>3 else ():
    o=T+120*k
    if P32(o+4)==0x060A67D4:
        e.poke8(o-36+16,0); e.poke8(o-36+17,int(sys.argv[3]))
        for i,b in enumerate((0x06,0x0A,0x66,0xC4)): e.poke8(o+4+i,b)
FIRE={0x060A6FF0:0,0x060A7088:1,0x060A7128:2,0x060A71C0:3,0x060A7258:4}; now={}; C=collections.Counter(); W=collections.Counter()
for f in range(N):
    e.poke8(0x060189A8,0x0B); e.poke8(0x060189A9,0xB8); e.step([])
    for k in range(60,240):
        o=T+120*k
        if P32(o+4)!=0x060A67D4: now.pop(k,None); continue
        s=P32(o); par=FIRE.get(s); n=e.peek8(o+8+2); q=now.get(k)
        if q is None: now[k]=[par is not None,0,[],n,False,0]; continue   # 撃つ段か, 段の f, 撃った f, 前の数え, 始めから見たか, 添え値
        if q[0] and par is None and n>q[3]: q[2].append(q[1])   # 段を出る f にも撃つ（撃ってから、長さの数えが尽きて出る）
        if (par is not None)!=q[0]:
            if q[0] and q[4]: C[(q[5],e.peek16(o-36+2),q[1],tuple(q[2]))]+=1
            elif q[4]: W[(e.peek8(o+9),e.peek16(o-36+4),q[1])]+=1
            q[0]=par is not None; q[1]=0; q[2]=[]; q[4]=True; q[5]=par
            if q[0]: q[3]=0
        if q[0] and n>q[3]: q[2].append(q[1])
        q[1]+=1; q[3]=n
print(st,'難しさ',e.peekL8(0x002FFC00))
for (p,l,n,s),c in sorted(C.items()): print('  添え値',p,'表の長さ',l,'撃つ段',n,'f 撃った f',s,'×',c)
for (p,l,n),c in sorted(W.items()): print('  添え値',p,'表の待ち',l,'撃たない間',n,'f ×',c)
