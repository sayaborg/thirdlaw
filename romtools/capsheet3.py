# capture3 の結果（部品）を場面ごとにまとめる。VRAM のスプライト用タイルの全体も書く。
import pickle, glob, json, os, numpy as np
from PIL import Image, ImageDraw
from snesgfx import tile4, rgb555
OUT='/home/claude/thirdlaw/assets/original/cells'; os.makedirs(OUT,exist_ok=True)
M={}; V={}
for nm in sorted(glob.glob('cap3/*.pkl')):
    C,VS=pickle.load(open(nm,'rb'))
    for k,(img,n,own,name) in C.items():
        if k in M:
            M[k][1]+=n
            for l,c in own.items(): M[k][2][l]=M[k][2].get(l,0)+c
        else: M[k]=[img,n,dict(own),name]
    V.update(VS)
index={}
for sc in sorted(set(k[0] for k in M)):
    groups={}
    for k,(img,n,own,name) in M.items():
        if k[0]!=sc: continue
        lab=max(own,key=own.get); groups.setdefault(lab,[]).append((name,k[1],k[2],img,n))
    labs=sorted(groups); rows=[]; y=0; W=1024
    pos=[]
    for lab in labs:
        x=0; cells=sorted(groups[lab],key=lambda c:(c[1],c[0])); y+=10; rowh=0
        for name,pal,sz,img,n in cells:
            if x+sz>W: x=0; y+=rowh+1; rowh=0
            pos.append((lab,name,pal,sz,img,n,x,y)); x+=sz+1; rowh=max(rowh,sz)
        y+=rowh+2
    S=np.zeros((y,W,4),np.uint8); fr=[]
    for lab,name,pal,sz,img,n,x,yy in pos:
        S[yy:yy+sz,x:x+sz]=img; fr.append(dict(owner=lab,tile=int(name),pal=int(pal),size=int(sz),x=x,y=yy,n=int(n)))
    Image.fromarray(S).save('%s/scene%d.png'%(OUT,sc)); index['scene%d'%sc]=fr
    # 名札つきの確認用（黒い地）
    T=Image.new('RGB',(W,y),(58,40,78)); im=Image.fromarray(S); T.paste(im,(0,0),im); d=ImageDraw.Draw(T); last=None
    for lab,name,pal,sz,img,n,x,yy in pos:
        if lab!=last: d.text((2,yy-10),lab,fill=(255,255,120)); last=lab
    T.save('/home/claude/out/cells_scene%d.png'%sc)
    print('scene',sc,len(fr),'部品',len(labs),'持ち主', T.size)
    # VRAM のスプライト用タイル全体（512 タイル）。色の組は、見えた部品のもの。無ければ 0
    if sc in V:
        vr,cg=V[sc]; tp={}
        for f in fr:
            m=f['size']//8
            for ty in range(m):
                for tx in range(m):
                    tn=(f['tile']&0x100)|((f['tile']+(ty<<4))&0xf0)|((f['tile']+tx)&0x0f); tp.setdefault(tn,f['pal'])
        A=np.zeros((256,128,4),np.uint8)
        for tn in range(512):
            wa=0x4000+((tn&0xff)<<4)+(0x1000 if tn&0x100 else 0); a=(wa&0x7fff)*2-0x8000
            if a<0 or a+32>len(vr): continue
            tl=tile4(vr,a); pal=tp.get(tn,0); msk=tl>0
            pal4=np.array([(*rgb555(cg[128+pal*16+k]),255) for k in range(16)],np.uint8)
            A[(tn//16)*8:(tn//16)*8+8,(tn%16)*8:(tn%16)*8+8][msk]=pal4[tl][msk]
        Image.fromarray(A).save('%s/scene%d_vram_obj.png'%(OUT,sc))
json.dump(index,open(OUT+'/index.json','w'))
