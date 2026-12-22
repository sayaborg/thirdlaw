# ヴァルケン場面 14 の相手（処理 $84:C933 を持つ物）：突進 $DA2D に入る数え（＋12 が $68）と、印 $007A の立ち下がり（検証 366 章）
# 使い方：python3 romtools/scratch/verify/v14dash.py 状態 [f の数] [move]   （move：自機を左右に歩かせ、跳ばせる）
import sys,struct; sys.path.insert(0,'romtools')
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/'+sys.argv[1],'rb').read()); N=int(sys.argv[2]) if len(sys.argv)>2 else 1500
rd=lambda r,a:struct.unpack_from('<H',r,a)[0]; S=None; p=None; t0=0; out=[]; q=None
for f in range(N):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    mv=(['LEFT'] if f%360<180 else ['RIGHT'])+(['B'] if f%90<30 else [])
    e.step(['A'] if f%16<4 and f<200 else mv if 'move' in sys.argv and f>=200 else []); r=e.ram()[0x7E0000]
    if S is None:
        S=next((s for s in range(0x600,0x1A00,2) if rd(r,s+2) in(0x8283,0x8483) and rd(r,s) in(0xD9EA,0xDA2D)),None)
        if S is None: continue
    k=(rd(r,S),rd(r,0x7A)!=0)
    if k!=p: out.append('%d:%04X 印%d 数え%d（前の段 %d f）'%(f,k[0],k[1],rd(r,S+0x12),f-t0)); p=k; t0=f
print(sys.argv[1],'枠',hex(S or 0),'耐久',rd(r,S+0x36) if S else None); print('  '+' | '.join(out[:26]))
