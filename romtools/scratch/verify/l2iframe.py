# レイノス2：自機が傷を受けたあと、次の傷までの間（無敵の長さ）を見る。耐久（$060189A8）は 200 より下がったら 700 に戻す。
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2)
for st in sys.argv[2:]:
    e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(1); hp=e.peek16(0x060189A8); last=None; G=collections.Counter()
    for f in range(int(sys.argv[1])):
        e.step(['RIGHT'] if (f//90)%2 else ['LEFT']); h=e.peek16(0x060189A8)
        if h<hp:
            if last is not None: G[f-last]+=1
            last=f
        if h<200 or h>30000: e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); h=700
        hp=h
    print(st,'傷と傷の間（f、短い順）',sorted(G.items())[:10],'回',sum(G.values()))
