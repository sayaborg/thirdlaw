# レイノス2：置き場にある物の番地が、任務ごとに同じプログラムか別の物かを、主記憶の写し（/tmp/l2mN.bin）で照らす（検証 333 章）
# 使い方：python3 romtools/scratch/verify/l2addr.py
#  比べ方：番地から 0x300 バイトの命令を、PC 相対の読みこみの飛び先の値（番地のずれを除くため、$060Axxxx は「帯の中」とだけ見る）に直して比べる
import json,struct,collections,re,subprocess
D=json.loads(subprocess.run(['node','-e','console.log(JSON.stringify(require("./assets/original/vscenes.js").VSCENES))'],capture_output=True,text=True).stdout)
M={m:open(f'/tmp/l2m{m}.bin','rb').read() for m in range(1,8)}
def sig(m,a,n=0x300):
    d=M[m]; o=a-0x06000000; r=[]; lit=set()
    for p in range(o,o+n,2):
        if p in lit: r.append('L'); continue
        w,=struct.unpack('>H',d[p:p+2])
        if w>>12==0xD:
            q=(p&~3)+4+(w&255)*4; lit|={q,q+2}; v,=struct.unpack('>I',d[q:q+4]); r.append(('D',w>>8&15,'帯' if 0x060A0000<=v<0x060B0000 else v))
        else: r.append(w)
    return r
def same(x,y): return sum(p==q for p,q in zip(x,y))/len(x)
use=collections.defaultdict(lambda:collections.Counter())
for n in range(21,28):
    s=json.dumps(D[str(n)].get('l2') or D[str(n)])
    for h in re.findall(r'"(60A[0-9A-F]{4})"',s): use[h][n-20]+=1
for h in sorted(use):
    a=int('0'+h,16); ms=sorted(use[h]); g=[]
    for m in ms:
        s=sig(m,a)
        for k in g:
            if same(k[1],s)>0.9: k[0].append(m); break
        else: g.append([[m],s])
    print(h,dict(use[h]),'組',[k[0] for k in g],'' if len(g)==1 else '★別の物')
# 同じコードが別の番地にある物
al=[(h,m,sig(m,int('0'+h,16))) for h in use for m in use[h]]
for i,(h,m,s) in enumerate(al):
    for h2,m2,s2 in al[i+1:]:
        if h2!=h and same(s,s2)>0.9: print('同じコード',m,h,'＝',m2,h2,round(same(s,s2),3))
