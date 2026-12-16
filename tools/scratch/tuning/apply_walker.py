import json, re, base64, io, math
from PIL import Image
J = json.loads('{"mech":"walker","torso":{"com":[17,16]},"leg":{"hip":[8.5,11.5],"knee":[2.5,20.5],"ank":[12.5,28],"sole":31.5,"heel":4.5,"toe":31,"footTop":22},"body":{"hip":[-8,-12]},"depth":2}')
L = J['leg']; h,k,a=L['hip'],L['knee'],L['ank']; px=0.15
def segd(p,a,b):
    vx,vy=b[0]-a[0],b[1]-a[1]; t=max(0,min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy)/((vx*vx+vy*vy) or 1)))
    return math.hypot(p[0]-a[0]-t*vx,p[1]-a[1]-t*vy)
def cut(path):
    im=Image.open(path).convert('RGBA'); out=[Image.new('RGBA',im.size,(0,0,0,0)) for _ in range(3)]
    for y in range(im.height):
        for x in range(im.width):
            p=im.getpixel((x,y))
            if not p[3]: continue
            q=(x+.5,y+.5); kk=2 if y>=L['footTop'] else (0 if segd(q,h,k)<=segd(q,k,a) else 1)
            out[kk].putpixel((x,y),p)
    return out
def b64(im):
    b=io.BytesIO(); im.save(b,'PNG'); return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
R='/home/claude/romtools/'
page=open('page_v27.html').read()
m=re.search(r'const ART = (\{.*?\});', page); ART=json.loads(m.group(1))
for sfx,f in (('n','e1a_part2.png'),('f','e1a_part4.png')):
    t,s,ft=cut(R+f); ART['e1athigh'+sfx]=b64(t); ART['e1ashin'+sfx]=b64(s); ART['e1afoot'+sfx]=b64(ft)
ART['e1atorso']=b64(Image.open(R+'e1a_part3.png').convert('RGBA'))
sh=Image.new('RGBA',(16,32),(0,0,0,0)); sh.paste(Image.open(R+'e1a_part0.png').convert('RGBA'),(0,0)); sh.paste(Image.open(R+'e1a_part1.png').convert('RGBA'),(0,16)); ART['e1ashield']=b64(sh)
page=page[:m.start(1)]+json.dumps(ART)+page[m.end(1):]
r1=math.atan2(k[0]-h[0],k[1]-h[1]); r2=math.atan2(a[0]-k[0],a[1]-k[1]); c=J['torso']['com']
i0=page.index("    const drawSuit = en => {"); i1=page.index("    for (const en of w.enemies) {", i0)
new = """    // 敵メカ（2種とも逆関節）：自機と同じく、物理で動く脚を逆運動学で描く。関節の位置は調整画面で決めた値
    const MECH_ART = {
      suit: { pre: 'e10', hip: [16.5, 6], knee: [5.5, 15], ank: [13.5, 21], r1: -0.8851, r2: 0.9273, com: [14, 13] },
      walker: { pre: 'e1a', hip: [%g, %g], knee: [%g, %g], ank: [%g, %g], r1: %.4f, r2: %.4f, com: [%g, %g], over: ['e1ashield', 25, 11] }, // 盾は胴体に固定、手前の脚より前
    };
    const drawSuit = en => {
      const A = MECH_ART[en.type]; useP(PSETS[en.type]); const em = en.w.m, f2 = em.facing, fr2 = frame(em), mir = f2 < 0;
      const leg = (ft, far, side) => {
        const L1 = P.thigh, L2 = P.shin, dz = side * 2 * PX * f2, hj = fr2.hip; let ax_ = ft.x, ay_ = ft.y + P.ankle, dx = ax_ - hj[0], dy = ay_ - hj[1], d = Math.hypot(dx, dy) || 1e-6;
        const dd = clamp(d, Math.abs(L2 - L1) + 0.03, L1 + L2 - 0.008); if (dd !== d) { ax_ = hj[0] + dx / d * dd; ay_ = hj[1] + dy / d * dd; }
        const beta = Math.atan2((ax_ - hj[0]) * f2, hj[1] - ay_), a1 = beta - Math.acos(clamp((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1));
        const kx = hj[0] + L1 * Math.sin(a1) * f2, ky = hj[1] - L1 * Math.cos(a1), a2 = Math.atan2((ax_ - kx) * f2, ky - ay_), k = far ? 'f' : 'n';
        spr(IMG[A.pre + 'foot' + k], ax_ + dz, ay_, 0, A.ank[0], A.ank[1], mir); spr(IMG[A.pre + 'shin' + k], kx + dz, ky, a2 - A.r2, A.knee[0], A.knee[1], mir); spr(IMG[A.pre + 'thigh' + k], hj[0] + dz, hj[1], a1 - A.r1, A.hip[0], A.hip[1], mir);
        if (showJ) { PL(ax(hj[0] + dz), ay(hj[1]), ax(kx + dz), ay(ky), far ? '#7a5fa8' : '#d7a8ff', 1); PL(ax(kx + dz), ay(ky), ax(ax_ + dz), ay(ay_), far ? '#7a5fa8' : '#d7a8ff', 1); }
      };
      const ord = f2 > 0 ? [1, 0] : [0, 1];
      leg(em.feet[ord[0]], true, 1); spr(IMG[A.pre + 'torso'], em.x, em.y, em.th * f2, A.com[0], A.com[1], mir); leg(em.feet[ord[1]], false, -1);
      if (A.over) spr(IMG[A.over[0]], em.x, em.y, em.th * f2, A.com[0] - A.over[1], A.com[1] - A.over[2], mir);
      useP(PSETS.player);
    };
""" % (h[0],h[1],k[0],k[1],a[0],a[1],r1,r2,c[0],c[1])
page=page[:i0]+new+page[i1:]
old="if (en.type === 'suit') { if (en.hp > 0 && en.w) drawSuit(en); }"; assert old in page
page=page.replace(old,"if (en.type === 'suit' || en.type === 'walker') { if (en.hp > 0 && en.w) drawSuit(en); }")
open('page_v28.html','w').write(page)
th=math.dist(h,k)*px; shn=math.dist(k,a)*px
print('thigh %.3f shin %.3f ankle %.3f toe %.3f heel %.3f hipH %.3f r1 %.4f r2 %.4f'%(th,shn,(L['sole']-a[1])*px,(L['toe']-a[0])*px,(a[0]-L['heel'])*px,(L['sole']-h[1])*px,r1,r2))
# --- sim
s=open('sim_v29.js').read()
a_="const PSETS = { player: null, suit: null };"; assert a_ in s; s=s.replace(a_,"const PSETS = { player: null, suit: null, walker: null };")
a_="let SUIT_HIPX = 0.3;"; assert a_ in s
s=s.replace(a_,"""// 盾持ち（種類 1A）：逆関節。寸法は調整画面で決めた関節から：股関節 (8.5,11.5)、膝 (2.5,20.5)、足首 (12.5,28)、足裏 31.5、かかと 4.5、つま先 31。重心→股関節 (-8,-12) px
function walkerOverrides() { return { thigh: %.3f, shin: %.3f, ankle: 0.525, legMax: 3.45, lAir: 3.935, hip: [-1.2, -1.8], hStand: 3.0, hMove: 2.8, hCrouch: 2.4, hRoll: 2.3, hMin: 2.0, hLift: 3.2,
  toe: 2.775, heel: 1.2, vWalk: 0.375 * 60 * 0.15, box: [-2.4, -2.4, 2.4, 2.4] }; }
let SUIT_HIPX = 0.3;""" % (th,shn))
a_="PSETS.suit = Object.assign(cloneP(P), suitOverrides());"; assert a_ in s; s=s.replace(a_,a_+" PSETS.walker = Object.assign(cloneP(P), walkerOverrides());")
i0=s.index("function stepSuit(w, en, dt) {"); i1=s.index("// 円盤（種類 18）")
s=s[:i0]+"""function stepSuit(w, en, dt) {
  const pm = w.m, PS = PSETS[en.type], wk = en.type === 'walker';
  if (!en.w) {
    useP(PS); const sw = newWorld(); sw.enemies = []; sw.items = []; sw.turret.on = false; sw.turret.dead = 1e9;
    const g0 = groundAt(en.x, en.y + 2), g = g0 > -1e8 ? g0 : en.y, em = sw.m;
    em.x = en.x - P.hip[0]; em.y = g + P.hStand - P.hip[1]; em.feet.forEach(f => { f.x = en.x; f.y = g; f.st = 'ST'; });
    en.w = sw; en.tAI = 1e9; en.t = 0; en.dir = 0; en.pj = false; en.off = ((en.x * 7.1) % 9.6 + 9.6) % 9.6 - 4.8; useP(PSETS.player);
  }
  const em = en.w.m, dx = pm.x - em.x;
  if (Math.abs(dx) > P.enRangeX || Math.abs(pm.y - em.y) > P.enRangeY * 1.5) return;
  en.t += dt; en.tAI += dt;
  let wantJump;
  if (wk) { // 盾持ち：盾を自機へ向けたまま、自機から離れる向きへ歩く。256 フレームごとに跳ぶ（原作の考える処理）
    en.dir = dx > 0 ? -1 : 1; wantJump = en.t >= P.wkJumpT; if (en.t >= P.wkJumpT + 0.25) en.t = 0;
  } else {
    if (en.tAI >= 64 / 60) { en.tAI = 0; en.dir = (pm.x + en.off) > em.x ? 1 : -1; }
    if (Math.abs(pm.x + en.off - em.x) < 1.0) en.dir = 0;
    wantJump = pm.y - em.y > 6.0 && en.t > 1.0 && en.t < 1.25; if (en.t >= 1.25 && wantJump === false && pm.y - em.y > 6.0) en.t = 0;
  }
  useP(PS);
  step(en.w, { mx: en.dir, jump: wantJump, jumpPressed: wantJump && !en.pj, aimX: pm.x, aimY: em.y, fire: false, cannon: false }, dt); en.pj = wantJump;
  en.x = em.x + P.hip[0]; en.y = em.dbg.sup ? Math.min(em.feet[0].y, em.feet[1].y) : em.y + P.hip[1] - P.hStand; en.face = em.facing;
  useP(PSETS.player);
  if (em.y < -400 || !isFinite(em.x)) en.hp = 0;
}
"""+s[i1:]
a_="if (en.type === 'walker') { stepWalker(w, en, dt); continue; }"; assert a_ in s; s=s.replace(a_,"if (en.type === 'walker') { stepSuit(w, en, dt); continue; }")
open('sim_v30.js','w').write(s); open('sim.js','w').write(s)
