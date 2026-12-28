"""ガンハザードの面を右へ進み、画面を並べた絵を出す：ghsee.py 面 フレーム数 間隔 [始めのフレーム] → /tmp/ghsee.png"""
import sys; import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
import numpy as np
from PIL import Image, ImageDraw
from gunhazard import WRAM, Game
from gunhazard_map import right, tap, cam, guard
stage,n,every=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
g=Game(); g.start(0,stage,30); full=[0]; S=[]
for f in range(n):
    guard(g.e,full); k=right(f); 
    if f%60>=40: k=k+['X']
    r=g.e.step(k)
    if f%every==0 and f>=int(sys.argv[4] if len(sys.argv)>4 else 0):
        w=g.e.ram()[WRAM]; im=g.e.img(); S.append((f,cam(w),im))
Q=Image.new('RGB',(8*200,-(-len(S)//8)*190)); d=ImageDraw.Draw(Q)
for i,(f,c,im) in enumerate(S): Q.paste(im.resize((196,172)),(i%8*200,i//8*190+14)); d.text((i%8*200,i//8*190),f'{f} {c}',fill=(255,255,0))
Q.save('/tmp/ghsee.png')
