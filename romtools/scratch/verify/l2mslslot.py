# 設計の見直し 105：誘導弾が取る枠（プ＋実）。
#  プ：任務ごとの主記憶で、誘導弾の処理 $06036454 を物に入れる所をさがし、その直前に呼ぶ「空きさがし」の道具（$06020DE4〜$06020E08。検証 295 章）を出す
#  実：状態から f 数進め、枠 113〜127 の中身と、誘導弾が同時に居る数の最大を数える（自機は 120 f ごとに左右へ歩き、耐久を保つ）
#  使い方：python3 l2mslslot.py f 数 状態.st…
import sys,collections,struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
A={0x06020DE4:'160〜251',0x06020DEA:'81〜112',0x06020DF0:'9〜18',0x06020DF6:'113〜127',0x06020DFC:'128〜159',0x06020E02:'20〜32',0x06020E08:'33〜80'}
e=Sat(); e.run(2); OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
def lit(mem,base,a):
    w=struct.unpack('>H',mem[a-base:a-base+2])[0]
    if w>>12!=0xD: return None
    q=(a&~3)+4+(w&255)*4-base; return struct.unpack('>I',mem[q:q+4])[0] if q+4<=len(mem) else None
for st in sys.argv[2:]:
    e.load(open(st,'rb').read()); e.run(1); base=0x06020000; mem=b''.join(struct.pack('>H',e.peek16(base+i)) for i in range(0,0xA0000,2)); out=[]
    for a in range(base,base+len(mem),2):
        if lit(mem,base,a)==0x06036454:
            b=a; hit=None
            while b>a-0x200 and hit is None: b-=2; v=lit(mem,base,b); hit=A.get(v)
            out.append('$%08X→%s'%(a,hit))
    print('==',st.split('/')[-1],'任務',e.peekL8(0x002FFC19)+1,'撃つ所',len(out),collections.Counter(o.split('→')[1] for o in out)); print('  ',' '.join(out))
    top=0; full=0; hs=collections.Counter(); N=int(sys.argv[1])
    for f in range(N):
        e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step(['LEFT'] if (f//120)%2 else ['RIGHT']); h=[L(OT+120*n+4) for n in range(4,252)]; m=[n+4 for n,v in enumerate(h) if v in (0x06036454,0x06036528)]; occ=sum(1 for n in range(113,128) if h[n-4]); top=max(top,len(m)); full+=occ==15
        for n in m: hs['113〜127' if 113<=n<=127 else n]+=1
        for n in range(113,128):
            if h[n-4]: hs['処理 %08X'%h[n-4]]+=0; 
    print('   実',N,'f：同時の誘導弾の最大',top,'／枠 113〜127 が全部埋まった f',full,'／居た枠',dict((k,v) for k,v in hs.items() if v),'／113〜127 に居た処理',[k for k in hs if str(k).startswith('処理')])
