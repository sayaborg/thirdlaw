# レイノス（MD）：状態から自機まわりのスプライトを 1 枚ずつ描く道具。色は RAM の $FFF980〜。
import leynos_lu as lu, mdgfx, numpy as np
from leynos_lu import e, mem
from PIL import Image
def grab():
    m=mem(); P=mdgfx.parse(e.save()); sp=mdgfx.sprites(P,True); pal=[]
    for i in range(64):
        w=int(m[0xf980+2*i])<<8|int(m[0xf981+2*i]); pal.append((((w>>1)&7)*36,((w>>5)&7)*36,((w>>9)&7)*36))
    return m,P,sp,pal
def draw(P,pal,s,img,ox=0,oy=0):
    for tx in range(s['w']):
        for ty in range(s['h']):
            t=mdgfx.tile(P,s['tile']+tx*s['h']+ty,True)
            if s['hf']: t=t[:,::-1]
            if s['vf']: t=t[::-1]
            px=s['x']+(s['w']-1-tx if s['hf'] else tx)*8-ox; py=s['y']+(s['h']-1-ty if s['vf'] else ty)*8-oy
            for y in range(8):
                for x in range(8):
                    if t[y,x] and 0<=py+y<img.shape[0] and 0<=px+x<img.shape[1]: img[py+y,px+x]=(*pal[s['pal']*16+t[y,x]],255)
