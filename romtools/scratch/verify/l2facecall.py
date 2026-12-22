# レイノス2：顔を自機（$06032AC0）・的（$06032AF4）の側へ向ける道具を、どの段が呼ぶかを拾う（検証 377 章。プ）。段＝考える処理 r10+36 に書かれる番地。使い方：python3 romtools/scratch/verify/l2facecall.py 任務 始め 終わり
import sys,re,struct,subprocess
m,lo,hi=sys.argv[1],int(sys.argv[2],16),int(sys.argv[3],16); fn=f'/tmp/l2m{m}.bin'
t=subprocess.run(['python3','romtools/sh2dis.py',fn,'06000000','%08X'%lo,str((hi-lo)//2)],capture_output=True,text=True).stdout.split('\n')
seg=set(); call={}; lit=None; move={}
for i,l in enumerate(t):
    q=re.search(r'mov\.l 0x[0-9a-f]+,r0\s+; =0x([0-9A-F]{8})',l)
    if q: lit=int(q.group(1),16)
    if 'mov.l r0,@(36,r10)' in l and lit: seg.add(lit)
    if '=0x06032AC0' in l or '=0x06032AF4' in l:
        z=[re.search(r'mov #(-?\d+),r0',k) for k in t[i:i+7]]; z=[k.group(1) for k in z if k]; call[int(l[:8],16)]=z[0] if z else '?'
seg=sorted(s for s in seg if lo<=s<hi)
for i,s in enumerate(seg):
    en=seg[i+1] if i+1<len(seg) else hi; c=[(('%X'%a)[-4:],v) for a,v in call.items() if s<=a<en]
    body=[l for l in t if l[:8].strip() and re.match('[0-9A-F]{8}',l) and s<=int(l[:8],16)<en]
    mv=any('mov.w r0,@(24,r11)' in l for l in body) or any(k in l for l in body for k in('06032BD8','06032C94','06032B88','06032E50','06032D5C','06032DFC','06032C'))
    print('%X'%s,'長さ',en-s,'横に動く' if mv else '-', '顔を向ける（拍の印 %s）'%c[0][1] if c else '顔はそのまま')
