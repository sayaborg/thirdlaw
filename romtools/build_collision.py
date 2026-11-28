import json, numpy as np
ids=np.load('map_ids61.npy'); ROWS,W=ids.shape
prof={int(k):v for k,v in json.load(open('block_profile.json')).items()}
ow={int(k):v for k,v in json.load(open('block_oneway.json')).items()}
pr0={int(k):v for k,v in json.load(open('block_probe.json')).items()}
typ={}
for i,v in prof.items():
    L,R=v['L'],v['R']
    if sum(L)+sum(R)==0: typ[i]=('empty',); continue
    o=ow.get(i,{}); up=o.get('up')
    if up is not None and up['miny']<0:                       # 下から抜けられた → すり抜け足場
        land=pr0.get(i,{}).get('land'); surf=land if (land is not None and 0<=land<=15) else o.get('surf',2)
        typ[i]=('oneway',int(surf))
    else: typ[i]=('solid',L,R,'tested' if up is not None else 'untested')
from collections import Counter
print(Counter(t[0]+('/'+t[3] if t[0]=='solid' else '') for t in typ.values()))
# 画素格子（横 8px・縦 2px）に実体を塗る。世界 x は 968 始まりに並べ替え
XS=968
GW=W*2; GH=ROWS*8; solid=np.zeros((GH,GW),bool); one=[]
for r in range(ROWS):
    for c in range(W):
        i=int(ids[r,c]); t=typ.get(i,('empty',))
        wx=(c*16-XS)%(W*16)
        if t[0]=='solid':
            for half,col in ((0,t[1]),(1,t[2])):
                gx=((wx+half*8)//8)%GW
                for k,s in enumerate(col):
                    if s: solid[r*8+k,gx]=True
        elif t[0]=='oneway': one.append((wx,r*16+t[1]))
# 矩形にまとめる
def rects_from(mask):
    out=[]; active={}
    for y in range(mask.shape[0]+1):
        runs=set()
        if y<mask.shape[0]:
            row=mask[y]; x=0
            while x<len(row):
                if row[x]:
                    x1=x
                    while x1+1<len(row) and row[x1+1]: x1+=1
                    runs.add((x,x1)); x=x1+1
                else: x+=1
        for k in list(active):
            if k not in runs: out.append((k[0],active[k],k[1]+1,y)); del active[k]
        for k in runs:
            if k not in active: active[k]=y
    return out
R=rects_from(solid); print('solid rects',len(R))
sol=[[x0*8,y0*2,x1*8,y1*2] for x0,y0,x1,y1 in R]
one.sort(key=lambda t:(t[1],t[0])); ow_r=[]
for x,y in one:
    if ow_r and ow_r[-1][1]==y and ow_r[-1][2]==x: ow_r[-1][2]=x+16
    else: ow_r.append([x,y,x+16,y+4,1])
print('oneway rects',len(ow_r))
json.dump(dict(solid=sol,oneway=ow_r),open('stage1_collision.json','w'))
# 確認用の図
from PIL import Image
bg=Image.open('s1_full61.png').convert('RGB') if __import__('os').path.exists('s1_full61.png') else None
