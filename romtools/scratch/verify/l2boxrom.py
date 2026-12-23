# レイノス2：種類の表 tools/l2kinds.py の全種類の始めの処理から、撃たれる箱（r9＋32 へ入れる表）を引いて並べる（検証 339 章）
# 使い方：python3 romtools/scratch/verify/l2boxrom.py（主記憶の写し /tmp/l2m1.bin〜7.bin が要る）
import sys,re,subprocess,struct; sys.path[:0]=['tools']
from l2kinds import KINDS
def rows(d,p):
    p-=0x06000000; o=[]
    for i in range(20):   # 〔訂正 536：前は 6 行で打ち切っていて、QZ と任務 6 の艦の 8 行を取りこぼした〕
        v=struct.unpack('>4h',d[p+8*i:p+8*i+8])
        if v[0]==-1: break
        o.append('横%g±%g 縦%g±%g'%tuple(x/16 for x in v))
    return ' ＋ '.join(o) or '空'
for k,q in KINDS.items():
    for m,a in q.items():
        f='/tmp/l2m%d.bin'%m; d=open(f,'rb').read()
        t=subprocess.run(['python3','romtools/sh2dis.py',f,'06000000',a,'170'],capture_output=True,text=True).stdout.splitlines()
        reg={}; out=[]
        for l in t:
            g=re.search(r'mov\.l \S+,(r\d+)\s+; =0x(\w+)',l)
            if g: reg[g[1]]=int(g[2],16); continue
            g=re.search(r'mov\.l (r\d+),@\(32,r9\)',l)
            if g:
                v=reg.get(g[1]); s='%s %08X %s'%(l[:8],v,rows(d,v)) if v and 0x06000000<=v<0x06100000 else l[:8]+' 式'
                if s not in out: out.append(s)
            elif (g:=re.search(r',(r\d+)$',l.strip())): reg.pop(g[1],None)
        print(k,'任務',m,a,' / '.join(out[:3]) or 'なし')
