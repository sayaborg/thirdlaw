import sys; sys.path.insert(0,'/home/claude/vt'); from l2row import *
import collections
# R4：何もしない（重さを減らす）で 1500 f。艇の弾の間を、物体ごとに数える
R=Run('l2_m4_r4.st').go(1500)
by=collections.defaultdict(list)
for f,rec,par,mv,x,y in R.shots:
    if mv in (0x060A05D4,0x060A05D0,0x060A0708): by[(par,rec)].append(f)
for k,v in by.items():
    g=[b-a for a,b in zip(v,v[1:])]; print('R4 物体',k[0],'記録 %08X'%k[1],'発',len(v),'間',collections.Counter(g).most_common(5),'始め',v[:3])
mvs=collections.Counter(c[0] for fr in R.frames for c in fr.values()); print('動き',[('%08X'%k,n) for k,n in mvs.most_common(12)])
