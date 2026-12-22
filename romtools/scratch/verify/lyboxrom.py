# レイノス：物を枠へ入れる処理（move.w #処理,(a0)+ … move.b #箱,(a0)+ …）を ROM から拾い、処理ごとの箱の番号と表 $BDA4 の行を並べる（検証 339 章）
import struct,glob
import sys; sys.path.insert(0,'romtools')
from capstone import Cs,CS_ARCH_M68K,CS_MODE_M68K_000
import emu
rom=open([v for k,v in emu.ROM.items() if k=='l'][0] if isinstance(emu.ROM,dict) else emu.ROM,'rb').read()
W=lambda a:struct.unpack('>H',rom[a:a+2])[0]
row=lambda i:struct.unpack('>4h',rom[0xBDA4+8*i:0xBDA4+8*i+8])
md=Cs(CS_ARCH_M68K,CS_MODE_M68K_000)
a=0xA000
while a<0xE800:
    if W(a)==0x30FC and 0x1000<=W(a+2)<0x9000 and W(a+2)%2==0:
        h=W(a+2); p=a+4; o=2; box=None; hp=None; s=''
        for _ in range(24):       # 枠の中の位置 o を数えながら、+$10（箱）と +$14（耐久）を拾う
            w=W(p); n=0
            i=next(md.disasm(rom[p:p+10],p),None)
            if i is None: break
            sz={'.b':1,'.w':2,'.l':4}.get(i.mnemonic[-2:],0); post=i.op_str.endswith('(a0)+')
            if post:
                src=i.op_str.split(',')[0]
                if o<=0x10<o+sz: box=src
                if o==0x14 and sz==1: hp=src
                o+=sz
            p+=i.size
            if o>0x14: break
            if i.mnemonic.startswith(('rts','bra','jmp')): break
        b=int(box[2:],16) if box and box.startswith('#$') else None
        print('%05X → $%04X 箱 %s %s 耐久 %s'%(a,h,box if b is None else b,row(b) if b is not None and b<32 else '',hp)); a=p
    else: a+=2
