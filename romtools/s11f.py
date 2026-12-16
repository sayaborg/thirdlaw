from shoot import *
for x,keys in ((240,['Y']),(240,[]),(413,['Y']),(413,['Y','RIGHT']),(413,[]),(600,['Y','LEFT'])):
    e.load(open('st_sc11_play.bin','rb').read()); y=443; died=None; hpmin=256
    for f in range(400):
        r=R(); cx,cy=rd16(r,0x1bc),s16(rd16(r,0x1be)); w16(0x14ec,(x-cx)&0xffff); w16(0x14f0,(y-cy)&0xffff); w16(0x14d4,256)
        e.step(keys); r=R(); hpmin=min(hpmin,rd16(r,0x14d4) if rd16(r,0x14d4)<32768 else rd16(r,0x14d4)-65536)
        if rd16(r,0x14ca)==0: died=f; break
    r=R(); print('x',x,keys,'消えた f',died,'耐久力の最小',hpmin,'処理 %04X'%rd16(r,0x14ca),'cam',rd16(r,0x1bc),'砲',[(('%04X'%rd16(r,s)),s16(rd16(r,s+0xa))) for s in slots(r) if rd16(r,s) in (0xF71B,0xF5F5)])
