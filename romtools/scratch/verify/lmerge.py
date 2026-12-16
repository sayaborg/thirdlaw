import re,glob,collections,ast,sys
A=collections.defaultdict(lambda:{'files':set(),'birth':collections.Counter(),'big':collections.Counter(),'mv':collections.Counter(),'up':collections.Counter(),'kids':collections.Counter(),'gaps':collections.Counter()})
C=collections.defaultdict(lambda:{'sp':collections.Counter(),'pow':collections.Counter(),'par':collections.Counter()})
pre=sys.argv[1]; want=sys.argv[2].split(',') if len(sys.argv)>2 else None
for f in glob.glob(pre):
    tag=f.split('/')[-1]; t=open(f).read().split('\n')
    for i,l in enumerate(t):
        m=re.match(r'\$([0-9A-F]{4}) n=\d+ (birth\(box,pow,hp,ctl\)|hp)=(.*)$',l)
        if m:
            h=m.group(1); d=A[h]; d['files'].add(tag[:28])
            for k,c in ast.literal_eval(m.group(3)): d['birth'][k]+=c
            n=t[i+1]
            g=re.search(r"max\(c>=4\) (\[.*?\])  moving modal (\[.*?\])",n)
            for v,c in ast.literal_eval(g.group(1)): d['big'][v]+=c
            for v,c in ast.literal_eval(g.group(2)): d['mv'][v]+=c
            u=re.search(r"up (\[.*?\])",n)
            if u:
                for v,c in ast.literal_eval(u.group(1)): d['up'][v]+=c
            k=re.search(r"kids (\[.*?\])  gaps (\[.*?\])",n)
            for a,c in ast.literal_eval(k.group(1)): d['kids'][a]+=c
            for a,b,c in ast.literal_eval(k.group(2)): d['gaps'][(a,b)]+=c
        m=re.match(r'\$([0-9A-F]{4}) speed8=(\[.*?\]) (pow|dmg)=(\[.*?\]) parents=(\[.*\])',l)
        if m:
            d=C[m.group(1)]
            for v,c in ast.literal_eval(m.group(2)): d['sp'][v]+=c
            for v,c in ast.literal_eval(m.group(4)): d['pow'][v]+=c
            for v,c in ast.literal_eval(m.group(5)): d['par'][v]+=c
for h in (want or sorted(A)):
    if h in A:
        d=A[h]; print('$%s birth=%s files=%d'%(h,d['birth'].most_common(4),len(d['files'])))
        print('   big',sorted(d['big'].items(),reverse=True)[:4],'mv',d['mv'].most_common(3),'up',sorted(d['up'].items())[:3])
        print('   kids',d['kids'].most_common(4),'gaps',d['gaps'].most_common(6))
    if h in C:
        d=C[h]; print('   AS CHILD sp',d['sp'].most_common(4),'pow',d['pow'].most_common(3),'par',d['par'].most_common(3))
    if h not in A and h not in C: print('$%s  (not seen)'%h)
