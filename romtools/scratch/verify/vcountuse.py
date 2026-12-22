# ヴァルケン：機体の組（表 $83:Cxxx の行）ごとに、考える処理・武器の処理が物の数え ＋12 を読むか（検証 367 章）。着地 $82:A326 は ＋12 を 0 にする。
# 使い方：python3 romtools/scratch/verify/vcountuse.py
import re,subprocess,sys
def dis(b,a,n=70):
    o=subprocess.run(['python3','romtools/dis65816.py',b,a,str(n),'go'],capture_output=True,text=True).stdout.split('\n'); r=[]
    for l in o:
        m=re.match(r'\s*(\w\w:\w{4})\s+(.*)',l)
        if not m: continue
        r.append((m[1],m[2].strip()))
    return r
def body(b,a,depth=2,seen=None):   # 分かれ・呼ぶ先を含めてたどる
    seen=set() if seen is None else seen; q=[(b,a,0)]; out=[]
    while q:
        b,a,d=q.pop()
        if (b,a) in seen: continue
        seen.add((b,a))
        for ad,t in dis(b,a):
            out.append((ad,t)); seen.add(tuple(ad.split(':')))
            m=re.match(r'(JSR|JSL|B\w\w|JMP|BRL|JML) \$(\w+)',t)
            if m:
                x=m[2]; nb,na=(x[:2],x[2:]) if len(x)==6 else (b,x)
                if m[1] in('JSR','JSL'):
                    if d<depth: q.append((nb,na,d+1))
                elif m[1]!='BRK' and len(na)==4: q.append((nb,na,d))
            if t.split()[0] in('RTS','RTL','RTI','JMP','BRA','BRL','JML'): break
    return out
if __name__=='__main__':
    for a in sys.argv[1:]:
        b,x=a.split(':'); o=body(b,x); h=sorted({(ad,t) for ad,t in o if re.search(r'\$12$',t)})
        i=[(ad,t) for ad,t in h]; print(a,'命令',len(o),'＋12：',' / '.join('%s %s'%z for z in i) or 'なし')
