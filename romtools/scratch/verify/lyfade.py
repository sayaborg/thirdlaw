# レイノスの面の始めの明るくなる長さ：遊ぶ前の状態から START と C で進め、画面の明るさが変わった f を並べる。python3 romtools/scratch/verify/lyfade.py st_stage3（リポジトリの一番上で）
import sys; sys.path[:0]=['romtools']
from emu import Emu
from leynos_stages import mem,w16
import numpy as np
st=sys.argv[1]
e=Emu('l'); e.load(open('assets/original/romdata/states/leynos/'+st+'.bin','rb').read()); p=None; o=[]
for f in range(1500):
    e.step((['START'] if f%60<3 else ['C'] if f%60 in(30,31,32) else [])); s=float(np.asarray(e.em.get_screen()).mean()); m=mem(e)
    if p is None or abs(s-p)>0.8: o.append('%d:%.1f/%d'%(f,s,w16(m,0xF096)))
    p=s
print(st,len(o),' '.join(o[:150]))
