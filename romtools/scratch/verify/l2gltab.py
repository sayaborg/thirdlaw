# レイノス2：難しさ GL（$002FFC00）を読む所を、任務 1〜7 の主記憶の写し（/tmp/l2mN.bin）から全部拾い、引く表と段を出す（検証 332 章）
# 使い方：python3 romtools/scratch/verify/l2gltab.py
import struct,collections
seen=collections.defaultdict(list)
for m in range(1,8):
    d=open(f'/tmp/l2m{m}.bin','rb').read(); U=lambda a:struct.unpack('>H',d[a:a+2])[0]; Q=lambda a:struct.unpack('>I',d[a:a+4])[0]
    for lit in range(0x6000,0xF0000,4):
        if Q(lit)!=0x002FFC00: continue
        for a in range(max(0,lit-1024),lit,2):
            w=U(a)
            if w>>12!=0xD or ((a&~3)+4+(w&255)*4)!=lit: continue
            r=(w>>8)&15
            # その後ろ 160 命令で、@r を読む所と、その近くの表の番地（$06039xxx〜$0603Axxx）
            tabs=[]; reads=0
            for b in range(a-40,a+320,2):
                v=U(b)
                if v>>12==0xD:
                    t=Q((b&~3)+4+(v&255)*4)
                    if 0x06039000<=t<0x0603B000 and b>=a-40: tabs.append(t)
                if b>a and (v&0xF0FF)==(0x6000|(r<<4)): reads+=1
            # いちばん近い処理の頭（前の rts/jmp @r12 のあと）
            s=a
            while s>a-600 and U(s-4) not in (0x000B,0x4C2B): s-=2
            seen[(tuple(sorted(set(tabs))),)].append((m,0x06000000+a,0x06000000+s,reads))
for k,v in sorted(seen.items(),key=lambda x:x[0]):
    print('表',' '.join('%X'%t for t in k[0]) or '無し','｜',' '.join('%d:%X'%(m,a) for m,a,s,r in v[:70]),'…%d'%len(v) if len(v)>70 else '')
