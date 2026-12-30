"""ガンハザード：敵の動きの統計を測る：ghmind.py 1-2 1200 DF7A 4000（面か、保存した状態のファイル .st・画面の左端を止める所・敵の定義・測る f）。自機は動かず、耐久を保つ。
結果：自機との間（px）の分布、動く・速い・宙・しゃがむの割合、撃つ数（1000 f あたり）。続けて、行動の脚本の段ごとの回数・時間の中央値・横に動いた量の中央値と、画面の外にいた割合。開発版の側は romtools/scratch/verify/ghmind.js"""
import bisect, pathlib, re, statistics, sys; sys.path[:0]=[__file__.rsplit('/', 3)[0]]
import gunhazard as H
g=H.Game(); st,want,foe,N=sys.argv[1],int(sys.argv[2]),int(sys.argv[3],16),int(sys.argv[4]); e=g.e; g.e.load(open(st,'rb').read()) if st.endswith('.st') else g.start(1,st)
for _ in range(int(sys.argv[5]) if len(sys.argv)>5 else 0): e.step([])   # 始める前に待つ f：敵のくじが替わる
u=lambda w,a:int(w[a])|int(w[a+1])<<8
s16=lambda v:v-65536 if v>32767 else v
text=(pathlib.Path(__file__).resolve().parents[3]/'assets/original/gunhazardbrain.js').read_text(); text=text[text.find('scripts: {'):]; LABELS=sorted({int(x,16) for x in re.findall(r'"([0-9A-F]{4})": \[\["[a-z]',text)})   # 段の始まる番地
hold={}; steps={}; out=left=0
n=0; on=False; gap=[0]*8; go=fast=air=duck=shot=0; last={}; f=0; ids=set()
while n<N and f<9000:
    w=e.ram()[0x7E0000]; on=on or u(w,0x89)>=want   # 一度着いたら止まる（押されて画面が戻っても、歩き直さない）
    e.step([] if on else (['RIGHT','Y'] if f%40<34 else ['RIGHT','B'])); f+=1; w=e.ram()[0x7E0000]
    if on:
        for a in range(0xBC0,0xE00,0x40):   # 弾の枠：前の f に空だったか、年齢が戻った物を 1 発と数える
            t=w[a+0x1C] if u(w,a) else -1; new=t>=0 and (last.get(a,-1)<0 or t<last[a]-1); last[a]=t; shot+=new
            if new and shot<4: print('弾',hex(a),w[a:a+0x40].hex(' ',2))
        for a in range(0xE80,0x1340,0x40):
            if not u(w,a) or u(w,a+0x30)!=foe or w[a+0x1C]<2: continue
            x=s16(u(w,a+0x16)); n+=1; gap[min(7,abs(x-s16(u(w,0xE16)))//32)]+=1
            out+=not 0<=x<256; left+=x<s16(u(w,0xE16)); at='%04X'%LABELS[max(0,bisect.bisect_right(LABELS,u(w,a+0x3A))-1)]; h=hold.get(a)
            if h is None or h[0]!=at or f-h[3]>1:
                if h and f-h[3]<=1 and h[4]: steps.setdefault(h[0],[]).append((f-h[1],x-h[2]))
                hold[a]=h=(at,f,x,f,bool(h and f-h[3]<=1))
            hold[a]=(*h[:3],f,h[4])
            v=abs((s16(u(w,a+0xE))<<16|u(w,a+0xC))>>8); go+=v>40; fast+=bool(u(w,a+0x1E)&0x10); k=u(w,a+0x34)&15; air+=k==1; duck+=k==4
            e.data.memory.assign(0x7E0000+a+0x24,'<u2',max(2,u(w,a+0x24)))
    e.data.memory.assign(0x7E0E24,'<u2',200)
n=max(n,1); print(sys.argv[1:],'自機',u(w,0xE16)+u(w,0x89),u(w,0xE1A)+u(w,0x8B),'f',n,'間',[round(100*q/n) for q in gap],'動く %d%% 速い %d%% 宙 %d%% しゃがむ %d%% 撃つ %.1f'%(100*go/n,100*fast/n,100*air/n,100*duck/n,1000*shot/n))
print('画面の外 %d%% 自機の左 %d%%'%(100*out/n,100*left/n))
for k,v in sorted(steps.items()): print(k,len(v),'回',statistics.median(a for a,_ in v),'f',statistics.median(b for _,b in v),'px')
