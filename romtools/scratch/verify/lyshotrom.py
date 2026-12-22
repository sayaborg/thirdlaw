# レイノス：物を枠へ入れる処理から、弾の威力（＋$13）と側の印（＋$18）を拾う（検証 340 章）
import struct,sys; sys.path.insert(0,'romtools')
from capstone import *
import emu
rom=open(emu.ROM['l'] if isinstance(emu.ROM,dict) else emu.ROM,'rb').read()
md=Cs(CS_ARCH_M68K,CS_MODE_M68K_000)
W=lambda a:struct.unpack('>H',rom[a:a+2])[0]
a=0xA000; end=0xF400
while a<end:
    if W(a)==0x30FC and 0x1000<=W(a+2)<0x9000 and W(a+2)%2==0:
        h=W(a+2); p=a+4; o=2; f={}
        for _ in range(30):
            i=next(md.disasm(rom[p:p+10],p),None)
            if i is None: break
            sz={'.b':1,'.w':2,'.l':4}.get(i.mnemonic[-2:],0)
            if i.op_str.endswith('(a0)+') or i.op_str=='(a0)+':
                src=i.op_str.split(', ')[0] if ',' in i.op_str else '0'
                for k in range(sz): f[o+k]=src if sz==1 else src+'/%d'%k
                o+=sz
            p+=i.size
            if o>0x1a or i.mnemonic.startswith(('rts','bra','jmp')): break
        if 0x13 in f and f[0x13] not in('0','#$0'): print('%05X→$%04X 力 %s 側 %s'%(a,h,f[0x13],f.get(0x18)))
        a=p
    else: a+=2
