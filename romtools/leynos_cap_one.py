"""レイノス（MD）：1 つの処理の番地の物体だけを、20 フレーム以上あけて何枚も撮る（物体のまわり 112×96）。出力は /tmp/l51/（確かめてから assets/original/sprites/leynos/byhandler/ へ写す）。
  状態ファイルのあるフォルダ（assets/original/romdata/states/leynos）で動かす：python3 <この道具> <番地 16 進> <状態ファイル または jumpN> <フレーム数> [押すボタン,…]"""
import sys, os, json, types
here = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [here, os.path.join(here, 'scratch', 'leynos')]
import leynos_lu, leynos_stages; sys.modules['lu'] = leynos_lu; sys.modules['stages'] = leynos_stages   # scratch/leynos/lspr.py が使う古い名前
os.makedirs('/tmp/l51', exist_ok=True)
from lspr import *
import lu
from leynos_stages import MAIN, jump
import leynos_stages; leynos_stages.e=lu.e
e=lu.e
from PIL import Image
import numpy as np
def crop(x,y,W=int(os.environ.get('CW','112')),H=int(os.environ.get('CH','96'))):   # 環境変数 CW・CH で切る大きさ（大きい物）
    m2,P,sp,pal=grab(); img=np.zeros((H,W,4),np.uint8); ox,oy=x-W//2,y-H//2; n=0
    for s in reversed(sp):
        if s['x']+s['w']*8<ox or s['x']>ox+W or s['y']+s['h']*8<oy or s['y']>oy+H: continue
        draw(P,pal,s,img,ox,oy); n+=1
    return img if n else None
H=int(sys.argv[1],16); st=sys.argv[2]; N=int(sys.argv[3]); keys0=sys.argv[4].split(',') if len(sys.argv)>4 and sys.argv[4] else []
if st.startswith('jump'): jump(int(st[4:]))
else: e.load(open(st,'rb').read()); e.run(1)
got=0; lastH={}; cnt={}; PER=int(os.environ.get('PER','24'))
for f in range(N):
    m=lu.mem(); task=lu.w16(m,0x8000)<<16|lu.w16(m,0x8002)
    if task==0x12872: e.step(['START'] if f%60<3 else []); continue
    e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
    k=list(keys0)
    if f%45<2: k.append('C')
    e.step(k)
    if f%3 or task not in MAIN: continue
    for a in list(range(0xB3A0,0xB710,0x2C)):   # 敵の枠と置く物の枠
        h=lu.w16(m,a)
        if not h or (H and h!=H) or cnt.get(h,0)>=PER: continue   # 番地 0 を渡すと、出てきた物を番地ごとに PER 枚ずつ
        x=lu.s16(lu.w16(m,a+0xC)); y=lu.s16(lu.w16(m,a+8))
        if not (int(os.environ.get('XL','40'))<x<int(os.environ.get('XR','280')) and 30<y<150) or f-lastH.get(h,-99)<int(os.environ.get('GAP','20')): continue
        img=crop(x,y)
        if img is None: continue
        Image.fromarray(img).save('/tmp/l51/%04X_%03d.png'%(h,cnt.get(h,0))); got+=1; lastH[h]=f; cnt[h]=cnt.get(h,0)+1
        print('%04X'%h, f, x, y, 'face', lu.w16(m,a+6), 'hp', int(np.int8(m[a+0x14])), flush=True)
    if H and got>=24: break
print('got',got)
