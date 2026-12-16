"""レイノス（MD）：置く物の枠を、原作の置く処理（$CC92 など）と同じ並びで空いた物の枠に書きこみ、数フレーム動かして絵を撮る（解析 23）。
  使い方：python3 leynos_inject.py <状態ファイル> <処理の番地,…> <画面の横> <画面の縦>（状態ファイルのフォルダで。CW＝切る幅、FR＝フレーム数）。出力 /tmp/l51/inj_*.png と書きこむ前の inj_base.png"""
import sys, os
here = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [here, os.path.join(here, 'scratch', 'leynos')]
import leynos_lu as lu, leynos_stages; sys.modules['lu']=lu; sys.modules['stages']=leynos_stages
from lspr import grab, draw
import numpy as np
from PIL import Image
e=lu.e
os.chdir(os.path.join(here, '..', 'assets', 'original', 'romdata', 'states', 'leynos')); os.makedirs('/tmp/l51', exist_ok=True)
st=sys.argv[1]; codes=sys.argv[2].split(','); sx,sy=int(sys.argv[3]),int(sys.argv[4])
def W(a,v): e.data.memory.assign(0xFF0000+a,'|u1',(v>>8)&255); e.data.memory.assign(0xFF0000+a+1,'|u1',v&255)
def crop(x,y,Wd=int(os.environ.get('CW','128')),H=112):
    m2,P,sp,pal=grab(); img=np.zeros((H,Wd,4),np.uint8); ox,oy=x-Wd//2,y-H//2; n=0
    for s in reversed(sp):
        if s['x']+s['w']*8<ox or s['x']>ox+Wd or s['y']+s['h']*8<oy or s['y']>oy+H: continue
        draw(P,pal,s,img,ox,oy); n+=1
    return img,n
Z=('w',0)
LAY={'6626':[('w',0x6626),Z,Z,Z,('y',0),('x',0),('b',0x10),('b',0),('b',0),('b',0),('rb',0xF0E6),('b',0),('b',0),('b',0),('w',0x500),Z,Z,Z,Z,Z],
 '69DA':[('w',0x69DA),Z,Z,Z,('y',0),('x',0),('b',0x16),('b',0),('b',0),('b',0),('b',7),('b',0),Z,('w',0x670),Z],
 '69C6':[('w',0x69C6),Z,Z,Z,('y',0),('x',0),('b',0x16),('b',0),('b',0),('b',0),('b',7),('b',0),Z,('w',0x670),Z],
 '2C64':[('w',0x2C64),('w',0x87),Z,('w',1),('y',0),('x',0),('b',0xD),('b',0),('b',0),('b',0),('rb',0xF0D3),('b',1),('b',0),('b',0),('w',0x350),Z,Z,Z,Z,Z],
 '3D7E':[('w',0x3D7E),('w',0x191),('w',0x8230),Z,('y',0),('x',0),('b',0x1E),('b',0),('b',0),('b',0),('b',0x40),('b',1),('b',0),('b',0),('w',0x350),Z,Z,Z,Z,Z,Z,Z,Z],
 '3DE6':[('w',0x3DE6),('w',0x192),('w',0x8208),Z,('y',0),('x',0),('b',0xB),('b',0),('b',0),('b',0),('b',0x10),('b',1),('b',0),('b',0),('w',0x9550),Z,Z,Z,Z,Z,Z,Z,Z]}
for code in codes:
    e.load(open(st,'rb').read()); e.run(1)
    if os.environ.get('CAM'):   # 環境変数 CAM＝横,縦：画面の位置（$F096・$F098）を書いて 60 フレーム待つ（その辺りの絵を読みこませる）
        cx, cy = map(int, os.environ['CAM'].split(','))
        for f in range(60): W(0xF096, cx); W(0xF098, cy); e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step([])
    m=lu.mem()
    # 空いた枠をさがす
    slot=None
    for a in range(0xB3A0,0xB710,0x2C):
        if lu.w16(m,a)==0: slot=a; break
    for k in range(0x2C): e.data.memory.assign(0xFF0000+slot+k,'|u1',0)
    L=LAY[code]; bs=[]
    for k,v in L:
        if k=='w': bs+= [(v>>8)&255, v&255]
        elif k=='b': bs+=[v&255]
        elif k=='y': bs+=[(sy>>8)&255, sy&255, 0, 0]
        elif k=='x': bs+=[(sx>>8)&255, sx&255, 0, 0]
        elif k=='rb': bs+=[m[v]]
    for k,v in enumerate(bs): e.data.memory.assign(0xFF0000+slot+k,'|u1',v)
    base,_=crop(sx,sy); Image.fromarray(base).save('/tmp/l51/inj_base.png')
    for f in range(int(os.environ.get('FR','40'))):
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step([])
    m=lu.mem(); h=lu.w16(m,slot); x=lu.s16(lu.w16(m,slot+0xC)); y=lu.s16(lu.w16(m,slot+8))
    img,n=crop(x,y); Image.fromarray(img).save('/tmp/l51/inj_%s.png'%code)
    print(code,'slot %X'%slot,'handler now %04X'%h,'pos',x,y,'sprites',n)
