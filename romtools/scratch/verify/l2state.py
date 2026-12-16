# レイノス2：自機の物（$06018968）の ＋14（動きの状態）を、押し方ごとに数える。状態 11 が何の動きかを探す。
# 使い方：python3 l2state.py 状態ファイル N   （押し方の組を順に試す。自機の耐久は毎 f 700 に戻す）
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
PAT={'止まる':[[]],'右':[['RIGHT']],'跳ぶ(A)':[['A']]*20+[[]]*40,'ダッシュ(R2)':[['RIGHT','R2']],'盾(R)':[['R']],'下':[['DOWN']],'下+A':[['DOWN','A']]*10+[[]]*30,
     '上':[['UP']],'右+A長押し':[['RIGHT','A']],'L':[['L']],'L2':[['L2']],'X':[['X']],'Y':[['Y']],'右+R2+A':[['RIGHT','R2','A']]*20+[[]]*20,'下+R2':[['DOWN','R2']],
     '右左':[['RIGHT']]*8+[['LEFT']]*8,'A連打':[['A'],[]]*3+[[]]*30,'R2連打':[['R2','RIGHT'],['RIGHT']]*4+[[]]*20}
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1); base=e.save(); N=int(sys.argv[2])
for name,p in PAT.items():
    e.load(base); C=collections.Counter(); first={}
    for f in range(N):
        e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step(p[f%len(p)]); s=e.peek8(0x06018968+14); C[s]+=1; first.setdefault(s,f)
    print(sys.argv[1],name,dict(sorted(C.items())),'初めて', {k:first[k] for k in sorted(first)})
