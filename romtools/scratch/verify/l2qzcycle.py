# レイノス2：任務 7 の QZ の部品（物 101〜112）の銃の回り：待つ段・撃つ段（考える処理が r10＋24 の番地の間）の f 数、撃つ段の中で弾・誘導弾が増えた f、始めの撃つ段までの f を実機で数える（検証 379 章）。
# 使い方：python3 romtools/scratch/verify/l2qzcycle.py 状態 f 数。撃った f は、その部品の撃つ段の中で数え r11＋2 が増えた f
import sys,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
st,N=sys.argv[1],int(sys.argv[2]); T=0x06018824; e=Sat(); e.run(2); e.load(open(f'/home/claude/rom/saturn_save/{st}.st','rb').read()); e.run(1)
P=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); now={}; C=collections.Counter(); W=collections.Counter(); F={}; born={}
for f in range(N):
    e.poke8(0x060189A8,0x0B); e.poke8(0x060189A9,0xB8); e.step([])
    for k in range(101,113):
        o=T+120*k; t=P(o+4)
        if not t: now.pop(k,None); born.pop(k,None); continue
        born.setdefault(k,f); s=P(o); on=s==P(o-36+24) and s!=0; n=e.peek8(o+10); q=now.get(k)
        if q is None: now[k]=[on,0,[],n,False]; continue
        if q[0] and not on and n>q[3]: q[2].append(q[1])
        if on!=q[0]:
            if q[4]: (C if q[0] else W)[(k,e.peek16(o-36+(2 if q[0] else 4)),q[1],tuple(q[2]))]+=1
            if on and k not in F: F[k]=f-born[k]
            q[0]=on; q[1]=0; q[2]=[]; q[4]=True
            if on: q[3]=0
        if on and n>q[3]: q[2].append(q[1])
        q[1]+=1; q[3]=n
print(st,'難しさ',e.peekL8(0x002FFC00),'出てから始めの撃つ段まで',F)
for (k,l,n,s),c in sorted(C.items()): print('  部品',k,'表の長さ',l,'撃つ段',n,'f 撃った f',s[:12],'計',len(s),'×',c)
for (k,l,n,s),c in sorted(W.items()): print('  部品',k,'表の待ち',l,'撃たない間',n,'f ×',c)
