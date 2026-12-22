# レイノス：物の耐久（＋$14）と自機の耐久 $B044 を減らす命令を全部拾う（検証 340 章）
import struct,sys; sys.path.insert(0,'romtools')
import emu
from capstone import *
rom=open(emu.ROM['l'] if isinstance(emu.ROM,dict) else emu.ROM,'rb').read(); md=Cs(CS_ARCH_M68K,CS_MODE_M68K_000)
for a in range(0x200,0x20000,2):
    i=next(md.disasm(rom[a:a+10],a),None)
    if i and (i.mnemonic.startswith(('sub','clr','move','add')) and ('$b044' in i.op_str.split(',')[-1] or (i.mnemonic.startswith('sub') and i.op_str.replace(' ','').split(',')[-1].startswith('$14(a')))):
        q=a-8; ctx=[]
        for j in md.disasm(rom[a-12:a],a-12): ctx.append(j.mnemonic+' '+j.op_str)
        print('%05X %s %s   | %s'%(a,i.mnemonic,i.op_str,' ; '.join(ctx[-3:])))
