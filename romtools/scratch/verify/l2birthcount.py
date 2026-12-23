# レイノス2：物の枠を取る道具（$06020DFC・$06020E08・$06020DE4）の近く（同じ処理の中、±70 行）で数えを 1 減らす所を並べる。1 つずつ出す数の数え方（N か N＋1 か）を見るため（検証 533 章）
import re
S={}
for m in range(1,8):
    T=[l.rstrip() for l in open('/tmp/d%d.txt'%m)]
    X=[i for i,l in enumerate(T) if re.search(r'=0x06020(DFC|E08|DE4)\b',l)]
    for i,l in enumerate(T):
        if not re.search(r'add #-1,r0',l) or not ('060A0000'<=l[:8]<'060AF000'): continue
        f=re.search(r'mov\.[bw] @\((\d+),(r\d+)\),r0',T[i-1]); s=re.search(r'mov\.[bw] r0,@\((\d+),(r\d+)\)',' '.join(T[i+1:i+5]))
        if not f or not s or f[1]!=s[1]: continue
        c=re.search(r'(cmp/p[lz] r0|tst r0,r0|cmp/eq #0,r0)',' '.join(T[i+1:i+5])); lo=i
        if not c: continue
        e0=max([k for k in range(max(0,i-70),i) if 'rts' in T[k]] or [i-70]); e1=min([k for k in range(i,min(i+70,len(T))) if 'rts' in T[k]] or [i+70])
        a=[x for x in X if e0<=x<=e1]
        if a: S.setdefault((l[:8],'＋%s%s'%(f[1],f[2]),c[1]),set()).add(m)
for k,ms in sorted(S.items()): print(*k,'任務',''.join(map(str,sorted(ms))))
