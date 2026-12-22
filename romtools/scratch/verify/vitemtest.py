import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
from PIL import Image
def run(st,ST,c0):
    e=Emu('v'); e.load(open('assets/original/romdata/states/'+st+'.bin','rb').read()); U=lambda a:struct.unpack_from('<H',e.ram()[0x7E0000],a)[0]; S=lambda a:struct.unpack_from('<h',e.ram()[0x7E0000],a)[0]
    def put(a,v):
        for i in(0,1): e.data.memory.assign(0x7E0000+a+i,'|u1',v>>8*i&255)
    t=None; it=None
    for f in range(900):
        put(0x14D4,0x100); e.step([])
        if t is None:
            for s in range(0x1578,0x17F6,0x3A):
                if U(s) and U(s+0x2A)==ST and 20<S(s+0x22)<240:
                    if c0 is not None: put(0x19F0,c0)
                    print(st,'倒す f',f,'位置',S(s+0x22),S(s+0x26),'残り',S(0x19F0),'表 %04X'%U(0x19EE)); put(s+10,0); t=f; break
        else:
            its=[(hex(s),'%04X'%U(s),S(s+0x22),S(s+0x26),'中身',S(s+0x2C),'数え',U(s+0x12)) for s in range(0x600,0x1A00,2) if U(s+0x2A) in(0xCDDF,0xCDE7) and U(s+2) in(0x8283,0x8483) and U(s) and U(s)!=0xE0BE]
            if f-t in(1,2,10,30,60,120,200,300,319,321,330): print('  ＋',f-t,'残り',S(0x19F0),'表 %04X'%U(0x19EE),its)
            if f-t==60: Image.fromarray(e.em.get_screen()).save('/tmp/item_%s.png'%st)
        if t is not None and f-t>330: break
run('st_bot_4800',0x93D1,None); run('st_bot_4800',0x93D1,0); run('st_sc12_play',0xC1E9,0)
