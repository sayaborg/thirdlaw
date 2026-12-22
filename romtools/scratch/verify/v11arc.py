# ヴァルケン：$19DC（ステージ3 のエンジンを壊した印）で分かれる物 $84:C43D が、どの場面に出て、何をするか（検証 330 章）
# 使い方：python3 romtools/scratch/verify/v11arc.py 場面 印   （始めの場面を書きかえた ROM で始めから。/tmp/vplace_XX.sfc は vplace0.py が作る）
import sys; sys.path[:0]=['romtools']
import emu
sc,flag=int(sys.argv[1]),int(sys.argv[2]); emu.ROM['v']='/tmp/vplace_%02x.sfc'%sc; e=emu.Emu('v'); e.run(1500); seen=None; n=0; k=set()
for f in range(1500):
    e.data.memory.assign(0x7E19DC,'|u1',flag); e.step(['START'] if f%104<4 and f<400 else []); r=bytes(e.ram()[0x7E0000]); w=lambda a:r[a]|r[a+1]<<8
    if w(0x19D0)!=sc: continue
    for a in range(0x400,0x1B00,2):
        if w(a) in (0xD591,0xD5D9,0xD602) and w(a+2)&0xFF==0x83 and (a,w(a)) not in k: k.add((a,w(a))); print('f',f,'枠 %X 処理 %X 画面 (%d,%d)'%(a,w(a),w(a+0x22),w(a+0x26)))
    if f in (450,700,1000) and len(sys.argv)>3: __import__('PIL.Image').Image.fromarray(e.em.get_screen()).save('/tmp/arc%d_%d.png'%(flag,f))
print('場面',sc,'印',flag,'物',len(k))
