# レイノス2：自機の状態（$06018968 の ＋14）を、任務ごとの状態ファイルで 3 通りの押し方で数える。使い方：python3 l2state2.py N 状態…
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2)
for st in sys.argv[2:]:
  for keep in (1,0):
    for name,p in {'右':[['RIGHT','B']],'跳ぶ':[['RIGHT','A','B']]*30+[['B']]*30,'ダッシュ':[['RIGHT','R2','B']]}.items():
        e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(1); C=collections.Counter(); first={}
        for f in range(int(sys.argv[1])):
            if keep: e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
            e.step(p[f%len(p)]); s=e.peek8(0x06018968+14); C[s]+=1; first.setdefault(s,f)
        print(st,'耐久戻す' if keep else 'そのまま',name,dict(sorted(C.items())))
