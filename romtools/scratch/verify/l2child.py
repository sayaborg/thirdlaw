# レイノス2：物の枠を取る道具（$06020DE4〜$06020E08）を呼ぶ所を任務 1〜7 の主記憶の写し（/tmp/l2mN.bin）から拾い、枠に入れる処理（@(40,rN) へ書く定数）を出す（検証 334 章）
# 使い方：python3 romtools/scratch/verify/l2child.py
import struct,collections
ALLOC={0x06020DE4:'DE4',0x06020DEA:'DEA',0x06020DF0:'DF0',0x06020DF6:'DF6',0x06020DFC:'DFC',0x06020E02:'E02',0x06020E08:'E08'}
NG=collections.defaultdict(set); tab=collections.defaultdict(lambda:collections.defaultdict(set))
for m in range(1,8):
    d=open(f'/tmp/l2m{m}.bin','rb').read(); U=lambda a:struct.unpack('>H',d[a:a+2])[0]; Q=lambda a:struct.unpack('>I',d[a:a+4])[0]
    for a in range(0x6000,0xF0000,2):
        w=U(a)
        if w>>12!=0xD: continue
        v=Q((a&~3)+4+(w&255)*4)
        if v not in ALLOC: continue
        # 呼んだ後ろを 110 命令たどる（次の枠取りか rts で終わり）
        reg={}; kids=[]; rec=[]; r0=None
        for b in range(a+2,a+260,2):
            x=U(b)
            if x>>12==0xD:
                y=Q((b&~3)+4+(x&255)*4); reg[x>>8&15]=y
                if y in ALLOC: break
            elif x>>12==0xE: reg[x>>8&15]=x&255
            elif x&0xF00F==0x6003: reg[x>>8&15]=reg.get(x>>4&15)
            elif x&0xF00F==0x100A and (reg.get(x>>4&15) or 0)>=0x06000000: kids.append((x>>8&15,reg[x>>4&15]))   # mov.l rm,@(40,rn)
            elif x&0xFF00==0x8000 and (x&15)==2 and isinstance(reg.get(0),int): rec.append(reg[0])
            elif x==0x000B: break
        if not [k for r,k in kids if r!=10]: NG[(ALLOC[v],'%08X'%(0x06000000+a))].add(m)
        for r,k in kids:
            if r in(10,): continue
            tab['%08X'%k][(ALLOC[v],'%08X'%(0x06000000+a),tuple(rec[:2]))].add(m)
for k in sorted(tab):
    s=sorted(tab[k].items()); print(k,len(s),'｜',' '.join('%s@%s%s%s'%(t[0],t[1][2:],('#'+','.join(map(str,t[2]))) if k in('0603523C',) else '','m'+''.join(map(str,sorted(ms)))) for t,ms in s[:200]))
print('入れる処理が読めなかった所',len(NG),' '.join('%s@%sm%s'%(k[0],k[1][2:],''.join(map(str,sorted(v)))) for k,v in sorted(NG.items(),key=lambda x:x[0][1])))
