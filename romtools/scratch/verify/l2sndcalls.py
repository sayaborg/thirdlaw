# レイノス2：音を頼む処理 $06004FFC を呼ぶ所を、任務ごとの主記憶の写し（L2MEM の l2wram1〜7.bin）から全部拾い、番号（r0 に入れる定数）・出すファイルの有無・試作の src に番号があるかを並べる（検証 519 章。プ）
import struct,sys,os,re,glob,collections
D=os.environ.get('L2MEM','/tmp'); src=''.join(open(f).read() for f in glob.glob('src/*.js')); have={f[5:7] for f in os.listdir('assets/original/sound/se') if f.startswith('l2_se')}
T={0x06004FFC,0x06021348,0x06021366,0x06021388,0x060213AA,0x060213B2,0x0602C9E4,0x0602CA06}   # 直に頼む処理と、自機の口（一度だけ・鳴り続ける）を通す処理
G=collections.defaultdict(set); un=collections.defaultdict(set)
for m in range(1,8):
    r=open('%s/l2wram%d.bin'%(D,m),'rb').read(); n=len(r)//2; H=struct.unpack('>%dH'%n,r); W=lambda a:H[a//2]<<16|H[a//2+1]
    for p in range(0,len(r)-4,2):
        i=H[p//2]
        if i>>12!=0xD: continue
        q=(p&~3)+4+(i&255)*4
        if q+4>len(r) or W(q) not in T: continue
        reg=i>>8&15
        for k in range(1,40):       # この番地を入れた後ろの jsr @reg
            if p//2+k+1>=n: break
            j=H[p//2+k]
            if j==0x400B|reg<<8 or j==0x402B|reg<<8:
                a=p+k*2; v=None
                for t in [a+2]+[a-2*z for z in range(1,14)]:   # 遅延枠、その前
                    if t<0: continue
                    h=H[t//2]
                    if h>>8==0xE0: v=h&255; break
                    if h>>8==0x90: v=H[(t+4+(h&255)*2)//2]&255; break
                    if h&0xFF0F in (0x6003,) or h>>8 in (0xD0,0x50,0x85,0x84): break
                (G['%02x'%v] if v is not None else un['?']).add((m,0x06000000+a))
            if j>>8==0xD0|reg and k>1: break
for v in sorted(G):
    A=sorted(G[v]); ad=collections.defaultdict(set); [ad[a].add(m) for m,a in A]
    print(v,'音有' if v in have else '音無','src有' if re.search(r"'%s'"%v,src) else 'src無',len(ad),' '.join('%X(%s)'%(a,''.join(map(str,sorted(s)))) for a,s in sorted(ad.items()))[:230])
print('番号が定数でない所',len({a for _,a in un['?']}),' '.join('%X'%a for a in sorted({a for _,a in un['?']})[:40]))
