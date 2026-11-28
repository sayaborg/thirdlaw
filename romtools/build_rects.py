import json, numpy as np
from PIL import Image
d={}
for f in ('d2_58_205.json','d2_205_352.json'): d.update({int(k):v for k,v in json.load(open(f)).items()})
W=5632; cols={}
for c,ch in sorted(d.items()):
    segs=[]; cur=None
    for i,(y0,fy,ly,ok) in enumerate(ch):
        if ly is None:
            if cur: segs.append((cur[0],cur[1]+8,0)); cur=None
            continue
        if ly>fy+3:
            if cur: segs.append((cur[0],min(cur[1]+8,fy),0)); cur=None
            nxt=ch[i+1] if i+1<len(ch) else None
            thin = nxt is not None and nxt[2] is not None and nxt[2]>nxt[1]+3 and abs(nxt[0]-(ly+10))<=1
            if thin: segs.append((ly,ly+8,1))
            else: cur=[ly,ly]
        else:
            if cur is None: cur=[min(fy,ly),fy]
            else: cur[1]=max(cur[1],fy)
    if cur: segs.append((cur[0],min(976,cur[1]+8),0))
    cols[c]=[s for s in segs if s[1]-s[0]>=2]
rects=[]; open_={}
for c in range(58,352):
    x0=(c*16-968)%W; segs=cols.get(c,[]); new={}
    for s in segs:
        if s in open_ and open_[s][1]==x0: r=open_[s]; r[1]=x0+16; new[s]=r
        else: r=[x0,x0+16,s]; rects.append(r); new[s]=r
    open_=new
out=[[r[0],r[2][0],r[1],r[2][1]]+([1] if r[2][2] else []) for r in rects]
print(len(out),'rects; thin',sum(len(r)==5 for r in out))
json.dump(out,open('stage1_rects.json','w'))
im=Image.open('s1_full61.png').convert('RGB'); a=np.array(im).astype(float)*0.55
for x0,y0,x1,y1,*t in out:
    colr=np.array([255,230,0]) if t else np.array([0,255,90])
    a[y0:y1,x0:x1]=a[y0:y1,x0:x1]*0.6+colr*0.4; a[y0:y0+1,x0:x1]=colr
o=Image.fromarray(a.clip(0,255).astype(np.uint8)); o.save('rect_overlay.png')
for n,x in zip('abcd',(0,1400,2800,4200)): o.crop((x,0,x+1432,976)).save(f'rect_{n}.png')
