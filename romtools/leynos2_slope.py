"""レイノス2 の自機が坂を歩く速さ（実機）。python3 romtools/leynos2_slope.py 状態:向き:f …   例 l2_try_m2:RIGHT:900
出力：((上りの傾き, 横の速さ px／f), その 8 f の区切りの数) の多い順（設計の見直し 129）"""
import os, sys, gzip; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from saturn_emu import Sat
from collections import Counter
P = 0x06018960; D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets/original/romdata/states/leynos2/')
e=Sat(); e.run(2)
def rd(o):
    v=e.peek16(P+o); return v-65536 if v>=32768 else v
def x(): 
    v=e.peek16(P+0x9C)<<16|e.peek16(P+0x9E); return (v-(1<<32) if v>=1<<31 else v)/16
for st,key,n in [a.split(':') for a in sys.argv[1:]]:
    try: e.load(gzip.open(D+st+'.st.gz','rb').read())
    except Exception as ex: print(st,'無い',ex); continue
    e.run(1); px,py=x(),rd(0xA2)/16; R=[]
    for f in range(int(n)):
        e.step([key]); a,b=x(),rd(0xA2)/16; R.append((a-px,b-py,rd(0x3C)/256,e.peek8(P+0x14+8) )); px,py=a,b
    # 8 f ごとの平均の横・縦
    C=Counter()
    for i in range(24,len(R)-8,8):
        dx=sum(r[0] for r in R[i:i+8])/8; dy=sum(r[1] for r in R[i:i+8])/8
        if abs(dx)>.05: C[(round(-dy/abs(dx),2),round(abs(dx),2))]+=1
    print(st,key,sorted(C.items(),key=lambda q:-q[1])[:16],flush=True)
