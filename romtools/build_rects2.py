import json, numpy as np, sys
from PIL import Image
def rects_from_attr(A, xoff, W):
    H,Wc=A.shape; cols=[]
    for c in range(Wc):
        segs=[]; top=None
        for r in range(H+1):
            a=int(A[r,c]) if r<H else 0
            solid = a!=0 and a!=0x82
            if solid and top is None: top=r*16+(8 if a in (0x85,0x95) else 0)
            if not solid and top is not None: segs.append((top,r*16,0)); top=None
            if a==0x82: segs.append((r*16,r*16+8,1))
        cols.append(segs)
    rects=[]; open_={}
    for c in range(Wc):
        x0=(c*16-xoff)%W; new={}
        for s in cols[c]:
            if s in open_ and open_[s][1]==x0: r=open_[s]; r[1]=x0+16; new[s]=r
            else: r=[x0,x0+16,s]; rects.append(r); new[s]=r
        open_=new
    return [[r[0],r[2][0],r[1],r[2][1]]+([1] if r[2][2] else []) for r in rects]
if __name__=='__main__':
    A=np.load('attr_cells.npy'); out=rects_from_attr(A,968,5632)
    print(len(out),'rects; thin',sum(len(r)==5 for r in out)); json.dump(out,open('stage1_rects_attr.json','w'))
    im=Image.open('s1_full61.png').convert('RGB'); a=np.array(im).astype(float)*0.55
    for x0,y0,x1,y1,*t in out:
        colr=np.array([255,230,0]) if t else np.array([0,255,90]); x1=min(x1,5632)
        a[y0:y1,x0:x1]=a[y0:y1,x0:x1]*0.6+colr*0.4; a[y0:y0+1,x0:x1]=colr
    o=Image.fromarray(a.clip(0,255).astype(np.uint8)); o.save('attr_overlay.png')
    for n,x in zip('abcd',(0,1400,2800,4200)): o.crop((x,0,x+1432,976)).save(f'attr_{n}.png')
    # 実測との一致
    d={}
    for f in ('d2_58_205.json','d2_205_352.json'): d.update({int(k):v for k,v in json.load(open(f)).items()})
    ok=bad=0; ex=[]
    for c,ch in d.items():
        for y0,fy,ly,o_ in ch:
            if ly is None or ly>=976 or not ly>fy+3: continue
            r=(ly-2)//16; a_=int(A[r,c]); top=r*16+(8 if a_ in (0x85,0x95) else 0)
            g = a_!=0 and abs(ly-2-top)<=1 and (r==0 or int(A[r-1,c]) in (0,0x82) or a_==0x82)
            ok+=g; bad+=not g
            if not g and len(ex)<12: ex.append((c,fy,ly,hex(a_)))
    print('measured landings explained by the table:',ok,'/',ok+bad,ex)
