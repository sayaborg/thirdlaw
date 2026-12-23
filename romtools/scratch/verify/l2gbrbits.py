# レイノス2：gbr からの共通の値を、ビットの命令（and.b・or.b・xor.b・tst.b #n,@(r0,gbr)）で触る所を全部並べる（検証 529 章）
#  使い方：l2gbrbits.py 主記憶の写し…（r0 は、手前 10 命令の mov #n,r0 か mov.w @(n,PC),r0 から決める）
import sys,struct,collections
O={0xCC:'読む',0xCD:'消す',0xCE:'返す',0xCF:'立てる'}; T=collections.defaultdict(lambda:collections.defaultdict(set))
G=collections.defaultdict(lambda:collections.defaultdict(set))
for k,p in enumerate(sys.argv[1:],1):
    d=open(p,'rb').read(); w=lambda a: struct.unpack_from('>H',d,a)[0]
    for a in range(0x4000,len(d)-2,2):
        h=w(a)>>8; n=w(a)&255
        if h in O:
            for b in range(a-2,max(a-22,0),-2):
                x=w(b)
                if x>>8==0xE0: r=x&255; break
                if x>>8==0x90: r=struct.unpack_from('>h',d,b+4+(x&255)*2)[0] if b+4+(x&255)*2+2<=len(d) else None; break
            else: continue
            if r is not None and 0<=r<256: T[r]['%s %02X'%(O[h],n if h!=0xCD else n^255)].add(0x06000000+a)
        if h in(0xC0,0xC1,0xC2): G[n*(1,2,4)[h-0xC0]][h].add(0x06000000+a)
for r in sorted(T):
    print('gbr＋%d'%r,' / '.join('%s：%s'%(o,','.join('%X'%x for x in sorted(s)[:5])+('…%d'%len(s) if len(s)>5 else '')) for o,s in sorted(T[r].items())),'｜丸ごと書く',sum(len(s) for s in G[r].values()))
