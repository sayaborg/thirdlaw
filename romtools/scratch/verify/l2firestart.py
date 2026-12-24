# 実：レイノス2 の 8 機で、立った所から歩き出す道のりを、撃つ時と撃たない時で比べる（検証 653 章）。使い方：python3 l2firestart.py 機体の番号 …（状態 /tmp/eq8/bN.st は l2equip.py の BODY=N で作る）
import sys; sys.path.insert(0,'romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); X=lambda:((e.peek16(0x060189FC)<<16)|e.peek16(0x060189FE))/16
for n in sys.argv[1:]:
    B=open(f'/tmp/eq8/b{n}.st','rb').read(); o=[]
    for k in (['RIGHT'],['RIGHT','B']):
        e.load(B); e.run(30); x=X(); p=[]
        for f in range(60):
            e.step(k)
            if f in(9,29,59): p.append(round(X()-x))
        o.append(p)
    e.load(B); e.run(30); x=X()
    for f in range(60): e.step(['B'])
    print('機体',n,'歩き 10・30・60 f の px',o[0],'撃ちながら',o[1],'立って撃つ',round(X()-x),flush=True)
