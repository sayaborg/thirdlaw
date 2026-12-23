# 3 作品：「先に調べてから 1 減らす」所（LDA 欄→分かれ→DEC 欄）を拾う。419 章の countscan.py は「減らしてから分かれる」形だけ（検証 533 章）
# 使い方：python3 prescan.py v|l|l2  出力：調べる番地・欄・分かれ・減らす番地・その番地が文書か src に出るか（±12）
import sys,glob,re; G=sys.argv[1]
txt=''.join(open(f,errors='ignore').read() for f in glob.glob('docs/handoff/*.md')+glob.glob('src/*.js'))
ab=set(int(m,16) for m in re.findall(r'(?<![0-9A-Fa-f])([0-9A-F]{4})(?![0-9A-Fa-f])',txt)); near=lambda a:'文書あり' if any((a+d)&0xFFFF in ab for d in range(-12,13)) else '文書なし'
if G=='v':
    r=open(glob.glob('/home/claude/rom/valken/*.sfc')[0],'rb').read(); r=r[len(r)%0x8000:]
    BR={0x10:'負で通る',0x30:'0 以上で通る',0xF0:'0 でなければ通る',0xD0:'0 で通る'}
    for bk in (2,4):
        B=r[bk*0x8000:(bk+1)*0x8000]
        for i in range(0x7FE0):
            if B[i]==0xA5 and 4<=B[i+1]<0x3A and B[i+2] in BR and (B[i-2]!=0xC6 or B[i-1]!=B[i+1]):
                for j in range(i+4,i+18):
                    if B[j]==0xC6 and B[j+1]==B[i+1]: print('%02X:%04X ＋%02X %s DEC %04X %s'%(0x80+bk,0x8000+i,B[i+1],BR[B[i+2]],0x8000+j,near(0x8000+i))); break
elif G=='l':
    import capstone
    r=open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md','rb').read(); C=capstone.Cs(capstone.CS_ARCH_M68K,capstone.CS_MODE_BIG_ENDIAN|capstone.CS_MODE_M68K_000)
    a=0x1C00
    while a<0xF000:
        L=list(C.disasm(r[a:a+24],a))[:6]
        if len(L)>2:
            m=re.match(r'\$(\w+)\(a6\)$',L[0].op_str)
            if L[0].mnemonic.startswith('tst') and m and L[1].mnemonic[:3] in('bmi','bpl','beq','bne'):
                for q in L[2:]:
                    if q.mnemonic.startswith('subq') and '$%s(a6)'%m[1] in q.op_str: print('%04X ＋%s %s DEC %X %s'%(a,m[1],L[1].mnemonic,q.address,near(a))); break
        a+=2
else:
    S={}
    for m in range(1,8):
        T=[l.rstrip() for l in open('/tmp/d%d.txt'%m)]
        for i,l in enumerate(T):
            g=re.search(r'mov\.([bw]) @\((\d+),(r\d+)\),r0',l)
            if not g: continue
            w=[x[10:].split(';')[0].strip() for x in T[i+1:i+9]]
            k=next((n for n,x in enumerate(w) if re.match(r'add #-1,r0',x)),None)
            st=next((n for n,x in enumerate(w) if x=='mov.%s r0,@(%s,%s)'%(g[1],g[2],g[3])),None)
            if k is None or st is None or st<k: continue
            t=[(n,x) for n,x in enumerate(w) if re.match(r'(cmp/\S+ \S+|tst r0,r0)',x)]
            sh='先に調べる' if t and t[0][0]<k else '減らしてから調べる'
            if t: S.setdefault((l[:8],g[2]+g[3],sh,' '.join(x for n,x in t[:1])),set()).add(m)
    for (a,o,sh,c),ms in sorted(S.items()): print(a,'任務',''.join(map(str,sorted(ms))),'＋'+o,sh,c,near(int(a,16)))
