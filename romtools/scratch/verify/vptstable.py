# 試作の得点の表 VPTS（src/sim.js）を、配置の種類 → 出す処理（表 $84:D712）→ ひな形 ＋0C と照らす（検証 338 章）
import sys,re; sys.path[:0]=['romtools','romtools/scratch/verify']
import vchild as V; R,o,w=V.R,V.o,V.w
s=open('src/sim.js').read(); t=re.search(r'const VPTS = \{(.*?)\};',s,re.S)[1]
P={int(a,16):int(b) for a,b in re.findall(r'(0x[0-9A-F]+): (\d+)',t)}
# 種類→処理の表をさがす：64 語の並びで、どの行も $8000 以上、行 0x10 の処理が $83:93xx のひな形を使う所
def tmpl(b,a,d=0):
    for q in range(a,a+70):
        p=o(b,q)
        if R[p]==0xA0 and w(p+1)>=0x8000:
            for z in range(3,12):
                if (R[p+z]==0x20 and w(p+z+1) in(0x82A4,0x827B)) or (R[p+z]==0x22 and w(p+z+1) in(0x82A4,0x827B,0x82A0,0x8277)): return w(p+1)
    return None
best=[]
for b in (0x84,0x83,0x82):
  for a in range(0x8000,0xFF00):
    n=0
    for k,v in P.items():
        h=w(o(b,(a+k)&0xFFFF)) if a+k<0xFFFE else 0
        if h<0x8000: n=-1;break
        y=tmpl(0x84,h)
        if y and w(o(0x83,y+12))==int(str(v),16): n+=1
    if n>8: best.append((n,b,a))
best.sort(reverse=True); print(best[:4],len(P))
n,b,a=best[0]
for k,v in P.items():
    h=w(o(b,a+k)); y=tmpl(0x84,h); g='%X'%w(o(0x83,y+12)) if y else None
    if g!=str(v): print('%02X'%k,'処理 84:%04X'%h,'ひな形',y and '%04X'%y,'ROM',g,'試作',v)
for k in range(0,0x82,2):
    if k not in P:
        h=w(o(b,a+k)); y=tmpl(0x84,h) if h>=0x8000 else None; print('表に無い %02X %04X'%(k,h), y and '%04X 点 %X 耐久 %d'%(y,w(o(0x83,y+12)),w(o(0x83,y+10))))
