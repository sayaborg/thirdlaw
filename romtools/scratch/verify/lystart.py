# レイノス：面の始めの自機の動き（処理・位置・速さ・映る時）を、面の始まる前の状態から START と A だけで見る（検証 335 章）
# 使い方：python3 romtools/scratch/verify/lystart.py 状態 [f の数]
import sys; sys.path[:0]=['romtools']
from leynos_watch import emu,mem,w16,s16,s32,D
e=emu(); e.load(open(D+sys.argv[1]+'.bin','rb').read()); N=int(sys.argv[2]) if len(sys.argv)>2 else 1200
KEY=sys.argv[3] if len(sys.argv)>3 else 'A'
pv=None; n=0; st=None
for f in range(N):
    e.step([KEY] if f%30<6 else []); b=mem(e); h=w16(b,0xB030); k=(h,w16(b,0x8074))
    if h and st is None: st=f
    if k!=pv or (h and f%40==0): print('  ',f,'処理 %04X'%h,'画面',s16(w16(b,0xB03C)),s16(w16(b,0xB038)),'カメラ',w16(b,0xF098),w16(b,0xF09C),'速さ',round(s32(b,0xB04E),2),round(s32(b,0xB052),2),'経過',w16(b,0x8076)); n+=1
    pv=k
    if n>36: break
