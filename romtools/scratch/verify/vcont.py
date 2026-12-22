# ヴァルケン：やられた時・任務の失敗のあとのコンティニューで、何が戻り何が残るか（検証 337 章）
# 使い方：python3 romtools/scratch/verify/vcont.py 状態 die|wait|arc    die＝耐久を 0、wait＝何もしない（ステージ1 の最後の敵が昇りきるのを待つ）、arc＝母艦の傷 $020A を 26300 に進める
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
st,how=sys.argv[1:3]; e=Emu('v'); e.load(open('assets/original/romdata/states/'+st+'.bin','rb').read()); e.run(5)
def m(): return bytes(e.ram()[0x7E0000])
g=lambda r,a: struct.unpack_from('<H',r,a)[0]
W=lambda a,v: e.data.memory.assign(0x7E0000+a,'<u2',v)
def show(t,f):
    r=m(); print(t,'f',f,'場面',g(r,0x19D0),'耐久',g(r,0x14D4),'得点 %04X%04X'%(g(r,0x1F4),g(r,0x1F2)),'最高点 %04X%04X'%(g(r,0xC6),g(r,0xC4)),'武器の段 $66〜',r[0x66:0x72].hex(),'残り P $78',g(r,0x78),'時計',g(r,0x19C2),'目標 $19DC/DE',g(r,0x19DC),g(r,0x19DE),'自機 %04X'%g(r,0x14CA),'場所',g(r,0x14EC)+g(r,0x19CC),g(r,0x14F0)+g(r,0x19CE))
W(0x01F2,0x1230)                                   # 得点に見分けのつく値
for a,v in ((0x66,3),(0x68,2)): W(a,v)            # 武器の段に見分けのつく値
W(0x78,3); W(0x19DC,1); e.run(3)
show('前',0)
if how=='die': W(0x14D4,0)
if how=='arc': W(0x020A,26300)
s0=g(m(),0x19D0); gone=None; t0=None
for f in range(9000):
    if how!='die' and gone is None: W(0x14D4,256)
    e.step(['START'] if gone and f-gone>450 and f%60<4 else ['B'] if how!='die' and gone is None and f%20<2 else []); r=m()
    if gone is None and (how=='die' or g(r,0x0202)): gone=f; show('終わりの印',f)
    if gone and g(r,0x14CA)==0 or gone and g(r,0x19C2)<g(m(),0x19C2): pass
    if gone and f-gone>300 and g(r,0x14D4)==256 and 0<g(r,0x19C2)<20 and g(r,0x14CA): show('戻った',f); break
    if gone and (f-gone) in (300,600): show('途中',f)
else: show('戻らない',f)
