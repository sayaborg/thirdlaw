# レイノス2：撃破の点と倒した量を足す道具 $06032764（r1 点・r2 量）と、罰点の $06032748（r1）を呼ぶ所を全部の任務から並べる（検証 532 章）
# 使い方：python3 l2killscan.py（/tmp/d1〜d7.txt が要る。d の行は「番地  命令  ; =0x値」）。遅延枠（呼んだ次の命令）の r1・r2 も数える
import re,collections
C=collections.defaultdict(set)
for m in range(1,8):
    T=[l.rstrip() for l in open('/tmp/d%d.txt'%m)]
    for i,l in enumerate(T):
        g=re.search(r'; =0x060327(64|48)\b',l)
        if not g: continue
        j=next((k for k in range(i,min(i+14,len(T))) if re.search(r'jsr @',T[k])),None)
        if j is None: continue
        v={}
        for q in T[max(0,i-16):j+2]:
            h=re.search(r'mov #(-?\d+),(r[12])\b',q) or None
            if h: v[h[2]]=int(h[1]); continue
            h=re.search(r'mov\.[wl] \S+,(r[12])\s+; =0x(\w+)',q)
            if h: v[h[1]]=int(h[2],16)
        C[(l[:8],g[1],v.get('r1'),v.get('r2') if g[1]=='64' else None)].add(m)
for (a,k,p,q),ms in sorted(C.items()): print(a,'撃破' if k=='64' else '罰点','任務',''.join(map(str,sorted(ms))),'点',p,'量',q)
