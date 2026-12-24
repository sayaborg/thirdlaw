# レイノス2：弾 $0603523C を出す所を任務 1〜7 の主記憶の写しから探し、枠 r10+20（絵）・+24（毎 f の動き）・+28（毎 f の地形の代わりの処理）に書く番地を並べる（検証 627 章）
# 使い方：python3 romtools/scratch/verify/l2shotproc.py [写しの頭 /tmp/l2m]   写しは任務の途中の主記憶 1 MB（<頭>1.bin〜7.bin）。命令を順に見るだけなので、分かれの先の値は混じることがある
import sys
HEAD=sys.argv[1] if len(sys.argv)>1 else '/tmp/l2m'
import subprocess,re
seen={}
for m in range(1,8):
    f=HEAD+'%d.bin'%m; d=open(f,'rb').read()
    for a in range(0,len(d)-3,4):
        if d[a:a+4]!=bytes.fromhex('0603523C'): continue
        A=0x06000000+a; s=A-1000
        t=subprocess.run(['python3','romtools/sh2dis.py',f,'06000000','%X'%s,'520'],capture_output=True,text=True).stdout.split('\n')
        u=[i for i,l in enumerate(t) if '0x%x,'%A in l.lower()]
        for i in u:
            reg=re.search(r',(r\d+)',t[i]).group(1)
            w=[]
            cb='-'
            last={}
            for l in t[max(0,i-40):i+20]:
                k=re.search(r'mov\.l 0x[0-9a-f]+,(r\d+).*=0x([0-9A-F]+)',l)
                if k: last[k.group(1)]=k.group(2)
                elif re.search(r'mov #(-?\d+),(r\d+)',l): q=re.search(r'mov #(-?\d+),(r\d+)',l); last[q.group(2)]='#'+q.group(1)
                k=re.search(r'mov\.l (r\d+),@\((28|24|20),(r\d+)\)',l)
                if k: w.append((k.group(2),last.get(k.group(1),'?')))
            seen.setdefault((t[i][:8],tuple(w)),[]).append(m)
for k,v in sorted(seen.items()): print(k[0],v,k[1])
