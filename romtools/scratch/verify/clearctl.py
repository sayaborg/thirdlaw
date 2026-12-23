# 3 作品：クリアが決まったあとも自機を動かせるか（検証 413 章）。右を押しつづけ・何も押さない・途中から押すの 3 通りで、自機の世界の横の位置を比べる
# 使い方：python3 romtools/scratch/verify/clearctl.py v|l|l2 状態 [クリアの f] [f の数]
import sys,runpy; g,st=sys.argv[1:3]; C=int(sys.argv[3]) if len(sys.argv)>3 else 60; N=int(sys.argv[4]) if len(sys.argv)>4 else 160
sys.argv=['x',g,st,'9999999:-']; import io,contextlib
M=None
src=open('romtools/scratch/verify/clearordead.py').read().split('for c,d in T:')[0]; exec(src)
import struct
if g=='v': X=lambda:(lambda m:struct.unpack_from('<h',m,0x14EC)[0]+struct.unpack_from('<H',m,0x19CC)[0])(bytes(e.ram()[0x7E0000]))
elif g=='l': X=lambda:(lambda b:w16(b,0xB03C)+w16(b,0xF098))(mem(e))
else: X=lambda:(e.peek16(0x060189FC)<<16|e.peek16(0x060189FE))/16
R={}
for nm in ('右','なし','クリア後だけ右','左'):
    e.load(raw); e.run(5); xs=[]
    for f in range(N):
        if f==C: clear()
        hold(); k=['RIGHT'] if nm=='右' or (nm=='クリア後だけ右' and f>=C) else ['LEFT'] if nm=='左' else []
        e.step(k)
        if f%20==0: xs.append(X())
    R[nm]=xs
for k,v in R.items(): print(st,'クリア',C,k,v)
