# capture2 の結果を、種類ごとの 1 枚にまとめて assets/original/frames/ に書く
import pickle, glob, json, os, numpy as np
from PIL import Image
OUT='/home/claude/thirdlaw/assets/original/frames'
M={}; Q={}
for nm in sorted(glob.glob(os.environ.get('CAPDIR','cap2')+'/*.pkl')):
    S,SQ=pickle.load(open(nm,'rb'))
    for k,d in S.items():
        D=M.setdefault(k,{})
        for key,(img,anc,c,_) in d.items():
            if key in D: D[key][2]+=c
            else: D[key]=[img,anc,c]
    for k,s in SQ.items(): Q.setdefault(k,[]).append(s)
# 名札のまとめ：種類の分からない名札が、種類の分かる名札と同じコマを持っていたら、そちらへ入れる
for sc in sorted(set(k[0] for k in M)):
    ks=[k for k in M if k[0]==sc and k[1].startswith('k')]
    own={}
    for k in ks:
        for key in M[k]: own.setdefault(key,k)
    for k in [k for k in M if k[0]==sc and k[1].startswith('obj_')]:
        hit=[own[key] for key in M[k] if key in own]
        if hit:
            t=max(set(hit),key=hit.count)
            for key,v in M[k].items():
                if key in M[t]: M[t][key][2]+=v[2]
                else: M[t][key]=v
            Q.setdefault(t,[]).extend(Q.pop(k,[])); del M[k]
index={}
if __name__=='__main__':
    for (sc,lab),d in sorted(M.items()):
        if not d: continue
        keys=sorted(d,key=lambda k:(k[0],k[-1],k[1] if len(k)>2 else 0))
        x=0; H=max(d[k][0].shape[0] for k in keys); rows=[]; y=0; W=0; pos={}
        for k in keys:
            h,w=d[k][0].shape[:2]
            if x+w>1024: x=0; y+=H+1
            pos[k]=(x,y); x+=w+1; W=max(W,x)
        S=np.zeros((y+H,W,4),np.uint8); fr=[]
        for i,k in enumerate(keys):
            img,anc,c=d[k]; px,py=pos[k]; h,w=img.shape[:2]; S[py:py+h,px:px+w]=img
            fr.append(dict(x=px,y=py,w=w,h=h,ax=anc[0],ay=anc[1],n=c,tbl=['%04X'%v for v in k[1:]],one=(k[0]=='i')))
        p='%s/scene%d'%(OUT,sc); os.makedirs(p,exist_ok=True); Image.fromarray(S).save('%s/%s.png'%(p,lab))
        ki={k:i for i,k in enumerate(keys)}
        seqs=[[ki[k] for k in s if k in ki] for s in Q.get((sc,lab),[])]
        seq=max(seqs,key=len)[:300] if seqs else []
        index['scene%d/%s'%(sc,lab)]=dict(size=[int(W),int(y+H)],frames=fr,seq=seq)
    json.dump(index,open(OUT+'/index.json','w'))
    for sc in range(5): print(sc,' '.join('%s:%d'%(k.split('/')[1],len(v['frames'])) for k,v in index.items() if k.startswith('scene%d/'%sc)))
    print(sum(len(v['frames']) for v in index.values()),'コマ',len(index),'種類')
