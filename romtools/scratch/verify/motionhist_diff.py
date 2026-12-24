# motionhist_proto.js の表を版の順に並べ、12 % をこえて変わった所を出す（検証 653 章）。/tmp/mh/list に版、/tmp/mh/版.tsv に表。使い方：python3 motionhist_diff.py 1 行の字数
import sys
L=[l.strip() for l in open('/tmp/mh/list')]; D={}
for i,c in enumerate(L):
    for l in open(f'/tmp/mh/{c}.tsv'):
        _,m,k,v=l.rstrip('\n').split('\t'); D.setdefault((k,m),[None]*len(L))[i]=v
f=lambda v: None if v in(None,'-') else float(v)
ev={}
for (k,m),s in D.items():
    for i in range(1,len(L)):
        a,b=s[i-1],s[i]
        if a is None or b is None or a==b: continue
        x,y=f(a),f(b)
        if x is None or y is None or abs(x-y)>max(.12*max(abs(x),abs(y)),.12): ev.setdefault(i,[]).append(f'{k} {m} {a}→{b}')
for i in sorted(ev): print(L[i-1],L[i],len(ev[i]),' / '.join(ev[i])[:int(sys.argv[1])])
