from inject import *
e.load(open('st_v2.bin','rb').read()); e.run(20); r=R()
cam=(rd16(r,0x1bc),rd16(r,0x1be)); print('cam',cam)
recs=[[rd16(r,0xdea0+i*8+j*2) for j in range(4)] for i in range(8)]; print(recs)
# 次に出る配置の記録を、ボス戦の準備（種類 16）に書き換える
for i,rc in enumerate(recs):
    if rc[1]>cam[0]+256: w16(0xdea0+i*8,0x16); print('patched',i,rc); break
out=[]; hit=None; log=[]
for f in range(2400):
    r=R(); dl=(rd16(r,0x3ce)&0xff)==1; e.step(['RIGHT'] if hit is None else (([['B'],['A'],['Y'],['START']][(f//8)%4] if f%8<4 else []) if dl else [])); w16(0x14d4,232); r=R()
    if hit is None:
        for s in range(0x1504,0x17bc,0x3a):
            if rd16(r,s)==0xa9d0: hit=f; bs=s; print('BOSS slot',hex(s),'frame',f,'cam',rd16(r,0x1bc),rd16(r,0x1be),'pos',rd16(r,s+0x22),rd16(r,s+0x26)); 
        if hit is not None:
            for s in range(0x1504,0x17bc,0x3a):
                if rd16(r,s) in (0xa9d0,0xab87): w16(s+0x22,150); w16(s+0x26,150)
    elif (f-hit)%20==0:
        log.append((f-hit,[(hex(rd16(r,s)),rd16(r,s+0x22),rd16(r,s+0x26),rd16(r,s+0xa)) for s in range(0x1504,0x17bc,0x3a) if rd16(r,s)], rd16(r,0x3ce),[hex(rd16(r,s)) for s in range(0x1008,0x112a,0x3a) if rd16(r,s)][:4],[hex(rd16(r,s)) for s in range(0x1286,0x14ca,0x3a) if rd16(r,s)][:4]))
        if (f-hit) in (200,400,500,600,700,800,900,1000,1100,1200,1400,1600): out.append((sprites_only(),e.img().convert('RGB')))
    if hit is not None and f-hit>1700: break
for l in log[::3][:45]: print(l)
if out:
    S=Image.new('RGB',(256*6,224*2),(50,30,70))
    for i,(sp,sc) in enumerate(out[:12]): S.paste(sc,((i%6)*256,(i//6)*224))
    S.save('/tmp/boss4.png'); out[5][0].save('/tmp/boss_spr.png')
