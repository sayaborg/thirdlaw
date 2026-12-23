# レイノス2：撃たれる箱の表（r9＋32＝物の ＋76）を書く所を全部の任務のプログラムから集め、書く値（決まった番地か、式か）と箱を並べる（検証 531 章）
# 使い方：python3 romtools/scratch/verify/l2boxwrite.py（/tmp/d1〜d7.txt（sh2dis の逆アセンブル）と /tmp/l2wram1〜7.bin が要る）
import re,struct
seen={}
for m in range(1,8):
    d=open('/tmp/l2wram%d.bin'%m,'rb').read(); T=[l.rstrip() for l in open('/tmp/d%d.txt'%m)]
    def rows(p):
        p-=0x06000000; o=[]
        for i in range(20):   # 〔訂正 536：前は 6 行で打ち切っていて、QZ と任務 6 の艦の 8 行を取りこぼした〕
            v=struct.unpack('>4h',d[p+8*i:p+8*i+8])
            if v[0]==-1: break
            o.append('%g±%g,%g±%g'%tuple(x/16 for x in v))
        return ' + '.join(o) or '空'
    for i,l in enumerate(T):
        g=re.search(r'mov\.l (r\d+),@\(32,r9\)',l)
        if not g: continue
        r=g[1]; src='式'
        for q in reversed(T[max(0,i-60):i]):
            h=re.search(r'mov\.l \S+,%s\s+; =0x(\w+)'%r,q)
            if h: v=int(h[1],16); src='%08X %s'%(v,rows(v) if 0x06000000<=v<0x06100000 else ''); break
            if re.search(r',%s$'%r,q.split(';')[0].strip()): src='式 '+q[10:].split(';')[0].strip(); break
        k=(l[:8],src)
        seen.setdefault(k,[]).append(m)
for (a,s),ms in sorted(seen.items()): print(a,'任務',''.join(map(str,ms)),s)
