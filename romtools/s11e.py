from shoot import *
e.load(open('st_sc11_play.bin','rb').read()); ims=[]
tx,ty=296,408; x,y=tx-60,443
for f in range(700):
    r=R(); cx,cy=rd16(r,0x1bc),s16(rd16(r,0x1be)); w16(0x14ec,(x-cx)&0xffff); w16(0x14f0,(y-cy)&0xffff); w16(0x14d4,256)
    e.step(['Y']); r=R()
    if f%50==0: print(f,'時計',rd16(r,0x19c2),'自機',P(r),'処理 %04X'%rd16(r,0x14ca),'cam',rd16(r,0x1bc),'場面',r[0x19d0],[('%04X'%rd16(r,s),s16(rd16(r,s+0xa))) for s in slots(r)],'弾',len(slots(r,0x1286,0x14ca)))
    if f%100==50: ims.append(e.img().convert('RGB'))
sheet(ims,'/tmp/s11e.png',cols=7,scale=1)
