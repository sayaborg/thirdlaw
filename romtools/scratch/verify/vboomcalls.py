# ヴァルケン：爆発を出す処理（炎 8 つの輪 $84:92FC・4 つの輪 $84:933F・その場の 1 つ $84:958A・動く 1 つ $84:95A1）を呼ぶ所を全部並べ、前後の音（COP #n）・得点（$82:A916・$A390〜）と一緒に出す（検証 518 章）
import sys; sys.path[:0]=['romtools']
import emu
r=open(emu.ROM['v'],'rb').read(); r=r[512:] if len(r)%0x8000 else r
N={0x92FC:'輪8',0x933F:'輪4',0x958A:'1つ',0x95A1:'1つ動',0xA78C:'かけら5',0x9392:'切れはし',0xD53E:'箱',0x9E43:'人',0x9BE7:'全部の物'}
for bank in (2,4):
    o=bank*0x8000; last=-99; row=[]
    for i in range(o,o+0x7ff0):
        t=None
        if r[i]==0x22 and r[i+3]==0x84: t=N.get(r[i+1]|r[i+2]<<8)
        elif bank==4 and r[i] in(0x20,0x4c): t=N.get(r[i+1]|r[i+2]<<8)
        elif r[i]==0x02 and row and i-last<12 and r[i+1]<0x80: t='音%02X'%r[i+1]
        elif bank==2 and r[i] in(0x20,0x4c) and (r[i+1]|r[i+2]<<8) in(0xA916,0xA396,0xA39A,0xA386): t='得点'
        if not t: continue
        if i-last>28 and row:
            if any(x[1] in('輪8','輪4','1つ','1つ動') for x in row): print('%02X:%04X'%(0x80+bank,row[0][0]),' '.join(x[1] for x in row))
            row=[]
        row.append((i-o+0x8000,t)); last=i
    if row and any(x[1][0] in '輪1' for x in row): print('%02X:%04X'%(0x80+bank,row[0][0]),' '.join(x[1] for x in row))
