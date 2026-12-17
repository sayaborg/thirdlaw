# ヴァルケンの乱数 $19E0・$19E2 の進め方を実機で確かめる（検証 87）
# 毎フレーム：$19E0 <- ASL($19E0) + $19E2 + $19C2 + $C161（桁上がりを次へ足していく ADC の連鎖。$80:998D）
# 使う所：$19E2 <- ASL($19E2) + $19E0（同じく桁上がりつき。$82:A063 ほか 169 か所）
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
def adc(a,b,c): s=a+b+c; return s&0xFFFF, s>>16
def frame(e0,e2,clk):
    a,c=(e0<<1)&0xFFFF, e0>>15
    a,c=adc(a,e2,c); a,c=adc(a,clk,c); a,c=adc(a,0xC161,c); return a
def use(e2,e0):
    a,c=(e2<<1)&0xFFFF, e2>>15
    return adc(a,e0,c)[0]
e=Emu('v')
for st in sys.argv[2:]:
    e.load(open(D+st,'rb').read())
    rd=lambda a: struct.unpack_from('<H',e.ram()[0x7e0000],a)[0]
    p=(rd(0x19E0),rd(0x19E2),rd(0x19C2)); ok=bad=0; nuse={}; unexpl=0
    for f in range(int(sys.argv[1])):
        e.step([]); q=(rd(0x19E0),rd(0x19E2),rd(0x19C2))
        if q[2]!=p[2]:   # 時計が進んだフレームだけ $19E0 が進む
            # $19E2 は $998D より前と後のどちらで使われたか分からないので、0〜40 回使った後の値すべてで試す
            e2=p[1]; hit=None
            for k in range(41):
                if frame(p[0],e2,q[2])==q[0]: hit=k; break
                e2=use(e2,p[0])
            if hit is None: bad+=1
            else: ok+=1
        # $19E2 は前の値から $19E0（新旧どちらか）で何回使えば届くか
        e2=p[1]; n=None
        for k in range(200):
            if e2==q[1]: n=k; break
            e2=use(e2,q[0])
        if n is None:
            e2=p[1]
            for k in range(200):
                if e2==q[1]: n=('old',k); break
                e2=use(e2,p[0])
        if n is None: unexpl+=1
        else: nuse[n]=nuse.get(n,0)+1
        p=q
    print(st,'frame_ok',ok,'frame_bad',bad,'uses_per_frame',sorted(nuse.items(),key=str)[:12],'unexplained',unexpl)
