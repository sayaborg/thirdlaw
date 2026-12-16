# 集めたスプライトを、種類ごとの 1 枚にまとめて assets/original/sprites/ に書く
import pickle, glob, json, os, sys, numpy as np
from PIL import Image
OUT='/home/claude/thirdlaw/assets/original/sprites'
def merge(names):
    M={}
    for nm in names:
        for k,d in pickle.load(open(nm,'rb')).items():
            D=M.setdefault(k,{})
            for h,(img,anc,c) in d.items():
                if h in D: D[h][2]+=c
                else: D[h]=[img,anc,c]
    return M
def pack(items,maxw=1024,pad=1):
    # items: [(img,anc,count)] → 1 枚の絵と矩形の表
    items=sorted(items,key=lambda t:(-t[0].shape[0],-t[0].shape[1]))
    x=y=0; rowh=0; pos=[]; W=0
    for img,anc,c in items:
        h,w=img.shape[:2]
        if x+w>maxw: x=0; y+=rowh+pad; rowh=0
        pos.append((x,y)); x+=w+pad; rowh=max(rowh,h); W=max(W,x)
    H=y+rowh
    S=np.zeros((H,W,4),np.uint8); rects=[]
    for (img,anc,c),(px,py) in zip(items,pos):
        h,w=img.shape[:2]; S[py:py+h,px:px+w]=img; rects.append([px,py,w,h,anc[0],anc[1],c])
    return Image.fromarray(S),rects
if __name__=='__main__':
    M=merge(sorted(glob.glob('cap/*.pkl'))); index={}
    mincount=int(sys.argv[1]) if len(sys.argv)>1 else 1
    for (scene,lab),d in sorted(M.items()):
        items=[v for v in d.values() if v[2]>=mincount]
        if not items: continue
        im,rects=pack(items); p='%s/scene%d'%(OUT,scene); os.makedirs(p,exist_ok=True)
        im.save('%s/%s.png'%(p,lab)); index['scene%d/%s'%(scene,lab)]=dict(size=im.size,frames=rects)
    json.dump(index,open(OUT+'/index.json','w'))
    for k,v in index.items(): print(k,len(v['frames']),v['size'])
