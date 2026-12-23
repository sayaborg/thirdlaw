# ヴァルケン場面 7 の終わり（発射場）の時間の並びを実機で見る（検証 449 章）。「動いた f」は会話で止まっている間を数えない。枠 $107C・$1504・$14CA（自機）の処理と、場面の移る数え $01FE
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); W=lambda m,a:struct.unpack_from('<h',m,a)[0]; U=lambda m,a:struct.unpack_from('<H',m,a)[0]; e.load(open('assets/original/romdata/states/st_sc07_silo.bin','rb').read()); L=None; pt=0; g=0
for f in range(1700):
    m=bytes(e.ram()[0x7E0000]); talk=W(m,0x1B7A); e.data.memory.assign(0x7E14D4,'<u2',400); e.step((['A'] if f%16<3 else []) if talk else ['RIGHT']); m=bytes(e.ram()[0x7E0000]); g+=not W(m,0x1B7A)
    H=[('%04X'%s,'%04X'%U(m,s)) for s in (0x107C,0x1504,0x14CA)]; k=(H,W(m,0x1B7A),W(m,0x1FE)>0, W(m,0x14D8))
    if k!=L or (f%60==0 and not talk): print('f',f,'動いた f',g,'カメラ',W(m,0x19CC),W(m,0x19CE),'自機',W(m,0x14EC),W(m,0x14F0),'向',W(m,0x14D8),H,'シャトル',W(m,0x1526),W(m,0x152A),'縦の速さ',W(m,0x1522),W(m,0x1520),'会話','%04X'%U(m,0x6E8) if W(m,0x1B7A) else '-','次',W(m,0x1FE)); L=k
    if U(m,0x1504)==0xE4A7: break
