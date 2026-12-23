# 全面の突き合わせ（検証 512）：rominv.py の一覧から、文書に無い処理のうち、文書にある処理から直に入らないもの（みなし子）だけを並べる。使い方：python3 romorphans.py 一覧.tsv 番地の頭 小さい限り（バイト）
import sys,bisect,collections
f=sys.argv[1]; pre=sys.argv[2]; mn=int(sys.argv[3])
Q=[l.split('\t') for l in open(f,encoding='utf-8').read().split('\n')[1:] if l]
n=lambda s:int(s.replace(':',''),16)
S=[n(q[0]) for q in Q]; D={}
def own(a):
    i=bisect.bisect_right(S,a)-1
    return i if i>=0 and a<=n(Q[i][1])+3 else None
out=[]; near=0
for i,q in enumerate(Q):
    if q[5] not in('無','弱') or not q[0].startswith(pre) or int(q[2])<mn: continue
    src=[n(x) for x in q[8].split()if len(x)>=4] if len(q)>8 else []
    o=[own(a) for a in src]
    st=[Q[k] for k in o if k is not None]
    if any(x[5] in('完全','中') for x in st): near+=1; continue
    out.append((int(q[2]),q[0],q[4],'src'+q[6],q[8] if len(q)>8 else '', '親',' '.join(x[0] for x in st)[:40], '前', next((Q[k][0]+'='+Q[k][7][:40] for k in range(i-1,-1,-1) if Q[k][5]=='完全'),'')))
print('文書の処理から入る',near,'みなし子',len(out),sum(o[0] for o in out))
for o in out: print(*o)
