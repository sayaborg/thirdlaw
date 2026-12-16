import numpy as np, json, heapq
from collections import deque
import os
A=np.load('scenes/scene_%02x_attr.npy'%int(os.environ.get('SCENE','3'))); H,W=A.shape
solid=np.isin(A,[0x98,0x88,0x8c,0x8a,0x8e])
S=np.kron(solid,np.ones((2,2),bool))   # 8px 格子
h,w=S.shape
def free(gx,gy):
    # 自機：x±8、y−16〜y+20（8px 格子で x−1..x、y−2..y+2）
    if gx<1 or gy<2 or gx>=w-1 or gy>=h-3: return False
    return not S[gy-1:gy+2,gx-1:gx+1].any()
def bfs(start):
    sx,sy=start[0]//8,start[1]//8; D={(sx,sy):None}; q=deque([(sx,sy)])
    while q:
        x,y=q.popleft()
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
            n=(x+dx,y+dy)
            if n not in D and free(*n): D[n]=(x,y); q.append(n)
    return D
def path(D,goal):
    g=(goal[0]//8,goal[1]//8)
    if g not in D:
        # 近い到達点
        g=min(D,key=lambda p:(p[0]-g[0])**2+(p[1]-g[1])**2)
    out=[]
    while g is not None: out.append((g[0]*8+4,g[1]*8+4)); g=D[g]
    return out[::-1]
if __name__=='__main__':
    print('start free',free(88//8,75//8))
    D=bfs((88,75)); print('到達できる格子',len(D))
    O=json.load(open('scenes/objects.json'))['3']
    for kd,ox,oy,sub in O:
        g=(ox//8,oy//8); near=min(D,key=lambda p:(p[0]-g[0])**2+(p[1]-g[1])**2); d=((near[0]-g[0])**2+(near[1]-g[1])**2)**.5*8
        if d>40: print('届かない %02X'%kd,(ox,oy),'最寄り',(near[0]*8,near[1]*8),int(d))
    from PIL import Image
    im=Image.open('/tmp/sc3_plain.png').convert('RGB'); a=np.array(im)
    for (x,y) in D: a[y*8:y*8+8,x*8:x*8+8]=a[y*8:y*8+8,x*8:x*8+8]//2+np.array([90,0,0],np.uint8)
    Image.fromarray(a).resize((1024,1520)).save('/tmp/s3reach.png')
