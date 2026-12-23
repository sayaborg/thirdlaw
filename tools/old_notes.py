# src/ の注から、前の形の説明（「前は…だった」の文）を外す（検証 435.1 の案。試作 473）。
#   python3 tools/old_notes.py           外す文を出すだけ
#   python3 tools/old_notes.py --write   注を書きかえる（コードは変えない。外した文は docs/handoff/old-notes-….md に残す）
# 「今は」「決定」「【案】」などを含む文は、今の決まりの説明も兼ねるので残す
import re,sys,glob,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
MARK=r'(?:〔(?:訂正 )?(?:試作|設計の見直し|検証)[^〕]*〕|〔訂正〕|訂正：)'
OP,CL='（(〔「『［[','）)〕」』］]'
def ends_past(s): return re.search(r'(た|だった|なかった)(（.*）|【[^】]*】)*$',s) is not None
def is_old(s):
    t=re.sub(r'^\s*(?:'+MARK+r'\s*)*','',s)
    return re.match(r'前は(?!右|左|上|下|自機)',t) and ends_past(t.rstrip('。 ')) and not re.search(r'今は|いまは|→|【案】|K の|決定|ユーザー|計画スレッド|わざと',t)
def groups(s):   # 括弧の中から先に
    out=[];i=0
    while i<len(s):
        if s[i]=='（':
            d=0
            for j in range(i,len(s)):
                if s[j]=='（': d+=1
                elif s[j]=='）':
                    d-=1
                    if d==0: break
            else: return None
            out.append(('g',s[i+1:j])); i=j+1
        else:
            j=s.find('（',i); j=len(s) if j<0 else j
            out.append(('t',s[i:j])); i=j
    return out
def clean(s,rm):
    g=groups(s)
    if g is None: return s
    r=''
    for k,x in g:
        if k=='t': r+=x
        else:
            y=clean(x,rm)
            if y.strip(): r+='（'+y+'）'
    # 文に分ける（括弧の外の 。）
    parts=[];d=0;c=''
    for ch in r:
        c+=ch
        if ch in OP: d+=1
        elif ch in CL: d=max(0,d-1)
        elif ch=='。' and d==0: parts.append(c);c=''
    if c: parts.append(c)
    keep=[];pr=False
    for p in parts:
        o=is_old(p)
        if not o and pr and any(k in p for k in DROP): o=True
        # 消す文に続く、前の形の説明（過去形で、指し示す言葉から始まる）も一緒に
        if not o and pr and re.match(r'\s*(それ|どちらも|そのため|だから|その|これ|実際は|同じ)',p) and ends_past(p.rstrip('。 ')): o=True
        if o: rm.append(p.strip())
        else:
            keep.append(p)
            if pr: NEXT.append(p.strip())
        pr=o
    out=''.join(keep)
    if len(keep)<len(parts) and not parts[-1].endswith('。') and out.endswith('。') and not s.endswith('。'): out=out[:-1]
    return out
def cpos(l):   # 行の注の始まり（文字列・正規表現の外の //）。迷ったら -1
    q=None;i=0
    while i<len(l)-1:
        c=l[i]
        if q:
            if c=='\\': i+=1
            elif c==q: q=None
        elif c in '\'"`': q=c
        elif c=='/' and l[i+1]=='/' and (i==0 or l[i-1] in ' \t;,{}()'): return i
        i+=1
    return -1
NEXT=[]
DROP=[]   # 消す文に続く文のうち、一緒に消す物（文の一部。目で見て足す）。試作 473 で使った 18 個は git の記録ではなく docs/handoff/old-notes-20261223.md の文を見る
W='--write' in sys.argv; log=[]
for f in sorted(glob.glob('src/*.js'))+['src/page.html']:
    L=open(f,encoding='utf8').read().split('\n');O=[]
    for n,l in enumerate(L,1):
        i=cpos(l);rm=[]
        if i<0 or '前は' not in l[i:]: O.append(l);continue
        c=clean(l[i+2:],rm)
        if not rm: O.append(l);continue
        log.append((f,n,rm))
        sp=re.match(r'\s*',l[i+2:]).group(0); c=sp+c.lstrip() if c.strip() else ''
        nl=l[:i]+'//'+c.rstrip() if c.strip() else l[:i].rstrip()
        if nl.strip() or l[:i].strip(): O.append(nl)
    if W: open(f,'w',encoding='utf8').write('\n'.join(O))
for f,n,rm in log:
    for r in rm: print(f'- {f}:{n}　{r}')
for q in NEXT: print('続き：'+q[:80],file=sys.stderr)
