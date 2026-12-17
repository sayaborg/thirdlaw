# ヴァルケン種類 1E（処理 $82:AC4F）の目標の点 ＋36・＋38 を記録する（検証 88）。目標は $84:A87D が 64 f ごとに選ぶ
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
e=Emu('v'); seen={}
for st in [x for x in __import__('os').listdir(D) if x.startswith('st_s2') or x.startswith('st_stage2')]:
    e.load(open(D+st,'rb').read())
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        e.step([]); r=e.ram()[0x7e0000]
        for b in range(0x0600,0x1A00,2):
            if rd(r,b)==0xAC4F and rd(r,b+2) in (0x8283,0x8483):
                if rd(r,b+0x12)&63==1:   # このフレームで選び直した（$84:A89B。＋12 は選んだあと 1 増える）
                    key=(st,b,f); seen[key]=(rd(r,b+0x36),rd(r,b+0x38),rd(r,b+0x2A),rd(r,b+0x28)&4)
d=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read(); T=3*0x8000+0x1F0A
ok=0
for k,v in sorted(seen.items()):
    X=v[2]+v[3]; m=rd(d,T+X); base=rd(d,T+X+2)
    good=128<=v[0]<=192 and base<=v[1]<=base+m+1; ok+=good
    print(k[0],'slot',hex(k[1]),'f',k[2],'tx',v[0],'ty',v[1],'X',X,'y=%d+(r&%d)'%(base,m),'ok' if good else 'NG')
print('ok',ok,'/',len(seen))
