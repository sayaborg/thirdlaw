# ヴァルケン：場面ごとに、終わりの物体（$84:A3E7・A3E2）がいるか、カメラの右の限界 $19CA はいくつかを、始めから読みこませて見る（検証 330 章）
# 使い方：python3 romtools/scratch/verify/vexit.py 場面…  （/tmp/vplace_XX.sfc は vplace0.py が作る）
import sys; sys.path[:0]=['romtools']
import emu
sc=int(sys.argv[1]); emu.ROM['v']='/tmp/vplace_%02x.sfc'%sc; e=emu.Emu('v'); e.run(1500); S=set(); L=set(); n=0
for f in range(700):
    e.step(['START'] if f%104<4 and f<400 else []); r=bytes(e.ram()[0x7E0000]); w=lambda a:r[a]|r[a+1]<<8
    if w(0x19D0)!=sc: continue
    n+=1
    if n<30: continue
    for a in range(0x200,0x1FF0,2):
        if w(a) in(0xA3E7,0xA3E2): S.add('%X:%X:%X'%(a,w(a),w(a+2)))
    L.add(w(0x19CA))
print('場面',sc,'終わりの物体',sorted(S),'右の限界',sorted(L)[:6])
