# レイノス2：敵の弾を出す所（$0603523C を入れる所）を任務 1〜7 の主記憶の写しから並べ、書く番号（r10＋1 火花、r10＋2 記録）を出す（検証 522 章）。行の数の 3 つ目は書く値、4 つ目は所からのずれ
import struct,collections
G=collections.defaultdict(set)
for m in range(1,8):
    d=open(f'/tmp/l2wram{m}.bin','rb').read(); U=lambda a:struct.unpack('>H',d[a:a+2])[0]; Q=lambda a:struct.unpack('>I',d[a:a+4])[0]
    for a in range(0x6000,0xF0000,2):
        w=U(a)
        if w>>12!=0xD: continue
        p=(a&~3)+4+(w&255)*4
        if p+4>len(d) or Q(p)!=0x0603523C: continue
        # 前後 120 命令、r0 の定数の列と @(1,rn)・@(2,rn) への書きこみ
        r0=None; ev=[]
        for b in range(a-60,a+80,2):
            x=U(b)
            if x>>8==0xE0: r0=x&255
            elif x>>8==0x90:
                r0=U(b+4+(x&255)*2)
            elif x&0xFF00==0x8000 and (x&15) in(1,2): ev.append((x&15,x>>4&15,r0,b-a))
            elif x&0xF00F in(0x6003,) and x>>8&15==0: r0=None
            elif x>>8 in (0x84,0x85): r0=None
        G['%X'%(0x06000000+a)].add((m,str(ev)))
for k in sorted(G):
    v=sorted(G[k]); print(k,'m'+''.join(str(x[0]) for x in v),v[0][1][:230])
