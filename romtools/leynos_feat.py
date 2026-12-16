# 物体の処理ごとの「特徴」を機械的に拾う：速さの定数、時間の比べ、呼んでいる共通の処理、旗、通信の文、次の状態
import re, struct, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import leynos_spawners as spawners
R=spawners.R
def disr(a,b):
    import capstone
    md=capstone.Cs(capstone.CS_ARCH_M68K,capstone.CS_MODE_M68K_000); out=[]
    while a<b:
        got=False
        for i in md.disasm(R[a:a+12],a):
            out.append('%06X  %-8s %s'%(i.address,i.mnemonic,i.op_str)); a+=i.size; got=True; break
        if not got: out.append('%06X  dc.w'%a); a+=2
    return out
KNOWN={0xbbbc:'撃破の判定',0xbbc4:'画面外で消える',0x1ada:'絵を出す',0x1ad0:'絵を足す',0x185e:'地形',0x19c8:'地形(点)',0x19ae:'地形(点)',0x243a:'重力',0xd46e:'操縦',0xd3a2:'歩きの加速',0xd36c:'空中の加速',0xd3f6:'無重力の加速',
 0xcefc:'機体(空中/無重力)',0xcf04:'機体(空中)',0xcf5e:'機体(地上)',0xcfe4:'機体(無重力)',0x5db2:'砲の表で撃つ',0x5ebe:'砲の表で撃つ(2)',0x6cd2:'大きい物(背景の面)',0x6d50:'大きい物の当たり',0x8872:'乱数',0x88a0:'乱数',0x7834:'爆発',0x76fc:'煙',0x76ec:'爆発(小)',0x225e:'自機を撃破',
 0x4d7e:'自機側との当たり',0x4d1c:'自機側との当たり(弾)',0xd8de:'16方位',0xe7f8:'ふつうの弾',0xe804:'弾(味方)',0xbb66:'敵の枠を取る',0xbb32:'自機側の枠を取る',0xbb18:'弾の枠を取る',0xbb9a:'枠を取る',0xbd7e:'枠に登録',0x39da2:'画面の送りを止める',0xc552:'機体を落とす'}
FL={0xb750:'成功の旗',0x807a:'守る物の残り',0x8078:'$8078',0x8086:'$8086',0x8084:'$8084',0xb760:'$B760',0xb764:'$B764',0xb75e:'$B75E',0xf0bc:'出やすさ',0xb736:'数え$B736',0xb738:'数え$B738',0xb74c:'失敗の旗$B74C',0x807c:'$807C',0xb030:'自機の枠',0x809e:'秒の数え'}
def region(a,b):
    return disr(a,b)
def feats(a,b):
    ls=region(a,b); calls=[]; vel=[]; cmp=[]; flags=[]; states=[]; dial=[]; spawn=[]
    for l in ls:
        m=re.match(r'(\w+)\s+(\S+)\s+(.*)',l)
        if not m: continue
        ad,op,ar=m.groups()
        t=re.search(r'\$([0-9a-f]+)(\.l)?$',ar)
        if op in('bsr.w','bsr.b','jsr','jmp','bra.w') and t:
            v=int(t.group(1),16)
            if v in KNOWN: calls.append(KNOWN[v])
            else:
                f=spawners.rec(v) if 0xA000<=v<0xD000 else None
                if f and 0 in f: spawn.append('%s(耐久%s)'%(f[0],f.get(0x14,'-')))
        m2=re.match(r'#\$([0-9a-f]+), \$(1e|22)\(a6\)',ar)
        if m2 and op.startswith(('move','addi','subi')):
            v=int(m2.group(1),16); v=v-(1<<32) if v>=1<<31 else v
            vel.append(('%s%s %+.3f'%({'1e':'横','22':'縦'}[m2.group(2)], {'m':'＝','a':'＋＝','s':'−＝'}[op[0]], v/65536)))
        m3=re.match(r'#\$([0-9a-f]+), \$(1a|2a|26|28)\(a6\)',ar)
        if m3 and op.startswith('cmpi'): cmp.append('+%s:%d'%(m3.group(2).upper(),int(m3.group(1),16)))
        for k,n in FL.items():
            if ('$%x.w'%k) in ar and (ar.endswith('$%x.w'%k)) and not op.startswith(('tst','cmp','btst')): flags.append(n+('←'+ar.split(',')[0] if ',' in ar else ''))
            elif ('$%x.w'%k) in ar and op.startswith('tst'): flags.append(n+'?')
        m4=re.match(r'#\$([0-9a-f]{4}), \(a6\)',ar)
        if m4 and op=='move.w': states.append('$'+m4.group(1).upper())
        m5=re.match(r'#\$(1[de][0-9a-f]{3}), \$da1a',ar)
        if m5: dial.append('$'+m5.group(1).upper())
    u=lambda x:list(dict.fromkeys(x))
    return dict(calls=u(calls),vel=u(vel),cmp=u(cmp),flags=u(flags),states=u(states),dial=u(dial),spawn=u(spawn),n=len(ls))
if __name__=='__main__':
    hs=sorted(int(x,16) for x in sys.argv[1].split(','))
    allh=sorted(set(hs)|set(int(x,16) for x in (sys.argv[2].split(',') if len(sys.argv)>2 else [])))
    for h in hs:
        nxt=[x for x in allh if x>h]; b=min(nxt[0] if nxt else h+0x200, h+0x260)
        f=feats(h,b)
        j=lambda x:'、'.join(x) or '—'
        print('| $%04X | %d | %s | %s | %s | %s | %s | %s | %s |'%(h,f['n'],j(f['calls']),j(f['vel']),j(f['cmp']),j(f['flags']),j(f['states']),j(f['dial']),j(f['spawn'])))
