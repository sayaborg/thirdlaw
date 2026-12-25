# レイノス（MD）：出現時の値と動きを ROM とエミュレータで比較する。
# 行ごとに、(1) 出す処理が枠に書く値（プログラム。leynos_watch.prog_fields が逆アセンブルから読む）と、実機で出た物の値を比べ、
# (2) 動き・撃ち方（プログラムを読んだ値。番地は各行の注）を、実機で測った値と比べる。
# 使い方：python3 leynos_verify.py [行の番号 …]（省くと全部）。出力は標準出力。
# ROM の場所は emu.py・leynos_watch.py の ROM。状態ファイルは assets/original/romdata/states/leynos/。
import sys, os, re, math, struct, statistics
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from leynos_watch import *
from collections import Counter
_cache = {}
def run(state, frames=8000, shoot=False, cy=None, pre=None, bot=None, key=None, hook=None):
    k = key or (state, frames, shoot, cy)
    if k not in _cache: _cache[k] = watch(state, frames, bot or bot_right(shoot=shoot, cy=cy), pre=pre, hook=hook)
    return _cache[k]
def seed(addr, v):
    """乱数の種（long）を毎フレーム v に書く hook（くじの当たりを固定して、めったに出ない物を出させる）"""
    def hk(e, m, f):
        for i in range(4): e.data.memory.assign(0xFF0000 + addr + i, '|u1', (v >> (24 - 8 * i)) & 255)
    return hk
say = print
def ok(b): return '合う' if b else '【違う】'
# ── 確かめ方の部品 ──
def c_spawn(R, addr):
    r = compare(R, addr); good = all(x[3] for x in r)
    say('   出す処理 $%X：%s → %s' % (addr, show(r), ok(good))); return good
_calls = {}
def c_callers(addr, want):
    """ROM の命令の並び（$0〜$10000）で、addr へ飛ぶ・呼ぶ命令（bsr・bra・bcc・jsr・jmp・lea）の番地を拾い、want と比べる"""
    if not _calls:
        import capstone
        md = capstone.Cs(capstone.CS_ARCH_M68K, capstone.CS_MODE_BIG_ENDIAN | capstone.CS_MODE_M68K_000)
        for a in range(0, 0x10000, 2):
            for i in md.disasm(ROMB[a:a + 6], a, 1):
                for t in re.findall(r'\$([0-9a-f]+)', i.op_str): _calls.setdefault(int(t, 16), []).append(a)
    got = sorted(_calls.get(addr, [])); good = got == sorted(want)
    say('   $%X を呼ぶ所：プ %s ／ ROM %s → %s' % (addr, ['$%X' % a for a in want] or 'なし', ['$%X' % a for a in got] or 'なし', ok(good))); return good
def c_move(R, h, want, axis=0, tol=0.02, label='速さ'):
    """処理 h の 1 フレームの動き（横 axis=0／縦 1）の大きさで、いちばん多い値（画面の送りの ±1 のぶれは除く）"""
    c = Counter()
    for o in R.by(h)[:30]:
        for f, dx, dy in R.speeds(o, h):
            v = abs((dx, dy)[axis])
            if v > 20: continue
            c[round(v, 3)] += 1
    if not c: say('   %s：測れない（%X が出ない）' % (label, h)); return False
    # 画面の送りが 1 px 動くフレームは ±1 ずれるので、want と want±1 を同じ値とみなす
    top = c.most_common(6); hit = sum(n for v, n in top if min(abs(v - want), abs(abs(v - 1) - want), abs(v + 1 - want)) <= tol)
    good = hit > 0 and any(abs(v - want) <= tol or abs(abs(v - 1) - want) <= tol for v, n in top[:3])
    say('   %s（%X、%s）：プ %.4g ／ 実 %s → %s' % (label, h, '横' if axis == 0 else '縦', want, top[:4], ok(good))); return good
def c_kids(R, h, kid, speed=None, dmg=None, mask=None, vals=None, tol=0.15, label='弾', n=12, v0=False):
    K = [k for k in kids_of(R, h) if k[0] == '%X' % kid]
    if v0: K = [(k[0], k[6]) + k[2:] for k in K]   # 速さは出たときの ＋$1E・＋$22（重力で変わる弾）
    if not K: say('   %s（%X が出す %X）：測れない（出ない）' % (label, h, kid)); return False
    good = True; parts = []
    if speed is not None:
        sp = statistics.median(k[1] for k in K); g = abs(sp - speed) <= tol; good &= g; parts.append('速さ プ%.4g 実%.4g（中央値、%d 発）%s' % (speed, sp, len(K), '' if g else '【違う】'))
    if dmg is not None:
        ds = Counter(k[3] for k in K); g = ds.most_common(1)[0][0] == dmg; good &= g; parts.append('威力 プ%d 実%s%s' % (dmg, dict(ds), '' if g else '【違う】'))
    if mask is not None:
        ph = Counter(k[4] & mask for k in K); main = {p for p, n in ph.items() if n >= max(2, len(K) // 20)}
        g = main <= set(vals); good &= g; parts.append('時計 $804C＆$%X プ%s 実%s%s' % (mask, sorted(vals), sorted(main), '' if g else '【違う】'))
    say('   %s（%X が出す %X）：%s → %s' % (label, h, kid, '、'.join(parts), ok(good))); return good
def c_vfield(R, h, label, want_x=None, want_y=None, tol=0.002):
    V = R.vfield(h)
    if not V: say('   %s：測れない（%X が出ない）' % (label, h)); return False
    mx = max(abs(v[0]) for v in V); my = max(abs(v[1]) for v in V); good = True; parts = []
    if want_x is not None: g = abs(mx - want_x) <= tol; good &= g; parts.append('横の最大 プ%.5g 実%.5g%s' % (want_x, mx, '' if g else '【違う】'))
    if want_y is not None: g = abs(my - want_y) <= tol; good &= g; parts.append('縦の最大 プ%.5g 実%.5g%s' % (want_y, my, '' if g else '【違う】'))
    say('   %s（%X の ＋$1E・＋$22、%d フレーム）：%s → %s' % (label, h, len(V), '、'.join(parts), ok(good))); return good
def c_gap(R, h, kid, want, label):
    g = []
    for o in R.by(h):
        fs = sorted(k.f0 for k in o.kids if k.h0 == kid); g += [b - a for a, b in zip(fs, fs[1:])]
    c = Counter(g).most_common(4); C = Counter(g); R3 = [v for v, n in C.items() if n >= 3]; good = bool(R3) and min(R3) == want and all(v % want == 0 for v in R3)   # 3 回以上出た間隔のいちばん短いのが want で、どれも want の倍（撃たない拍子がある物。親の見分けの誤り［近くの同じ種類の弾が混じる］で、1・2 回だけの半端な間隔は出る）
    say('   %s（%X が出す %X の間隔）：プ %d ／ 実 %s → %s' % (label, h, kid, want, c, ok(good))); return good
def c_phase(R, h, kid, mask, vals, label):
    K = [k for k in kids_of(R, h) if k[0] == '%X' % kid]
    ph = Counter(k[4] & mask for k in K); main = sorted(p for p, n in ph.items() if n >= max(2, len(K) // 20)); good = bool(K) and set(main) <= set(vals)
    say('   %s（%X が出す %X、%d 発）：時計 $804C＆$%X プ%s 実%s → %s' % (label, h, kid, len(K), mask, vals, main, ok(good))); return good
def c_val(label, prog, real, good=None):
    good = (prog == real) if good is None else good
    say('   %s：プ %s ／ 実 %s → %s' % (label, prog, real, ok(good))); return good
def c_touch(R, label, amt, every=None, vx=None, n=3, h=None):
    """自機の耐久力の減り（進める前は 16 に保つので、進めた後の 16 との差がそのフレームの傷）。amt：1 回の傷、every：間隔、vx：傷のあとの自機の横の速さ、h：その処理の物が出ている間だけを見る"""
    F = {p[0] for o in R.by(h) for p in o.path} if h else None
    H = [(x[0], 16 - x[1], round(x[4], 4)) for x in R.me if x[1] < 16 and (F is None or x[0] in F)]
    if not H: say('   %s：測れない（傷が無い）' % label); return False
    A = Counter(h[1] for h in H); good = A.most_common(1)[0][0] == amt and A[amt] >= n; parts = ['傷 プ%d 実%s' % (amt, dict(A.most_common(4)))]
    if every:
        G = Counter(b[0] - a[0] for a, b in zip(H, H[1:]) if a[1] == b[1] == amt); g = bool(G) and G.most_common(1)[0][0] == every; good &= g; parts.append('間隔 プ%d 実%s' % (every, G.most_common(3)))
    if vx is not None:
        V = Counter(h[2] for h in H if h[1] == amt); g = vx in V; good &= g; parts.append('横の速さ プ%g 実%s' % (vx, dict(V.most_common(3))))
    say('   %s：%s → %s' % (label, '、'.join(parts), ok(good))); return good
def flag(addr, v):
    """主記憶の 1 語を毎フレーム v に書く hook"""
    def hk(e, m, f): e.data.memory.assign(0xFF0000 + addr, '|u1', v >> 8); e.data.memory.assign(0xFF0000 + addr + 1, '|u1', v & 255)
    return hk
def hp_log(*hs):
    """処理 hs の物の耐久力（＋$14）を毎フレーム記録する hook。hk.log に (フレーム, {処理: 耐久力})"""
    def hk(e, m, f): hk.log.append((f, {w16(m, a): sb(m[a + 0x14]) for a in SLOTS if w16(m, a) in hs}))
    hk.log = []
    return hk
ROWS = {}
from leynos_nav import route
def nav(scene, pts, gravity=True, margin=(8, 8)):
    out = [pts[0]]
    for a, b in zip(pts, pts[1:]): out += (route(scene, a, b, margin=margin) or [b])[1:]
    return bot_path(out, gravity=gravity)
def row(n, title):
    def deco(fn): ROWS[n] = (title, fn); return fn
    return deco
# ── 1・2 面目 ──
@row('L1', '敵の機体（くじ。$C1CA → $4E46、値の組 $D02A）')
def _():
    R = run('st_stage1.bin', shoot=True); R2 = run('st_scene6b.bin')
    return all([c_spawn(R, 0xC1CA), c_move(R2, 0x4E52, 0.8125, label='歩きの最高速（値の組 $D02A ＋$0A）'),
                c_kids(R2, 0x4E52, 0x6ED4, speed=2.0, dmg=1, tol=0.06, label='弾（$D1B2：横 2、縦は表 $D1F8 の 8 通り、威力 1）')])
@row('L2', '飛ぶ敵（くじ。$C69A → $576A）')
def _():
    R = run('st_stage1.bin', shoot=True)
    return all([c_spawn(R, 0xC69A), c_move(R, 0x576A, 2.0, label='横の動き（$577C：毎フレーム −2）'),
                c_kids(R, 0x576A, 0x6FE4, speed=1.0, dmg=2, mask=0x2F, vals=[0], v0=True, tol=0.01, label='爆弾（$578C：時計＆$2F＝0 で $E300。$E300 が威力を 2 に書き直し、処理 $6FE4＝重力で落ちる。横の速さ ±1）')])
@row('L3', '脚で歩く敵（くじ。$C646 → $544E）')
def _():
    R = run('st_stage2_play.bin')
    return all([c_spawn(R, 0xC646), c_move(R, 0x544E, 0.8125, label='歩きの最高速'),
                c_kids(R, 0x544E, 0x567E, speed=2.0, dmg=3, tol=0.2, label='砲弾（$55F4：前 54 px、$567E が毎フレーム 2 px、威力 3）'),
                c_kids(R, 0x544E, 0x6ED4, speed=4.0, dmg=1, mask=0x2F, vals=[0], tol=0.1, label='上の砲（表 $5758：時計＆$2F＝0、速さ 4）')])
@row('L4', '運ぶ機体（くじ。$C4F6 → $5368）')
def _():
    R = run('st_stage5_play.bin', frames=9000)
    g = [b - a for o in R.by(0x5368) for a, b in zip(sorted(k.f0 for k in o.kids if k.h0 == 0x4EA6), sorted(k.f0 for k in o.kids if k.h0 == 0x4EA6)[1:])]
    return all([c_spawn(R, 0xC4F6), c_move(R, 0x5368, 1.0, label='横の動き（毎フレーム 1 px で左）'),
                c_val('機体を落とす間隔（$5368：64 フレームごと）', 64, Counter(g).most_common(3), bool(g) and Counter(g).most_common(1)[0][0] == 64)])
@row('L5', '落とす機体（$C552・$C5EC → $4EA6、値の組 $D08E）')
def _():
    R = run('st_stage5_play.bin', frames=9000); R2 = run('st_scene6b.bin')
    return all([c_spawn(R, 0xC552), c_spawn(R2, 0xC5EC), c_kids(R2, 0x4EA6, 0x6ED4, speed=2.0, dmg=1, tol=0.06, label='弾（$D1B2）')])
@row('L7', 'ふつうの味方（$AC04 → $4058・$AC56 → $408C、値の組 $B01E・$B03A）')
def _():
    R = run('st_stage1.bin', shoot=True); R2 = run('st_stage2_play.bin')
    return all([c_spawn(R, 0xAC04), c_spawn(R2, 0xAC56), c_vfield(R, 0x407E, '歩きの最高速（値の組 $B01E ＋$0A）', want_x=0.6875)])
@row('L8', '降りてくる味方（$AD42 → $40EC・$ADE4 → $412E、値の組 $B05E・$B082）')
def _():
    R = run('st_stage1.bin', shoot=True); R2 = run('st_stage2_play.bin'); R3 = run('st_scene6b.bin')
    return all([c_spawn(R3, 0xAD42), c_spawn(R2, 0xADE4), c_vfield(R2, 0x4102, '歩きの最高速（値の組 $B05E ＋$0A）', want_x=0.9453),
                c_vfield(R2, 0x4144, '歩きの最高速（値の組 $B082 ＋$0A）', want_x=0.6953),
                c_kids(R, 0x40EC, 0x6ED4, speed=2.0, dmg=1, tol=0.06, label='弾（$B30E：前 12 px から横 2）')])
@row('L9', '体当たりの機体（$C312 → $4F08、値の組 $D120）')
def _():
    R = run('st_stage2_play.bin')
    return all([c_spawn(R, 0xC312), c_vfield(R, 0x4F08, '最高速（値の組 $D120 ＋$0A）', want_x=1.625, tol=0.03)])
@row('L10', '山なりの弾の機体（$C700 → $4ED8・$C758 → $4EF0、値の組 $D0AA・$D0C6）')
def _():
    R = run('st_stage2_play.bin'); R2 = run('st_scene6b.bin', shoot=True)
    return all([c_spawn(R, 0xC700), c_spawn(R2, 0xC758),
                c_kids(R, 0x4ED8, 0x6FE4, speed=math.hypot(2, 2.5), dmg=2, v0=True, tol=0.02, label='山なりの弾（$D0E2 → $E300：横 ±2・上 2.5、重力で落ちる $6FE4、威力 2）')])
@row('L11', '味方の艦（$AFD6 → $4AB6）')
def _():
    R = run('st_stage2_play.bin')
    return all([c_spawn(R, 0xAFD6), c_val('耐久力（実機の枠 ＋$14）', 65, R.by(0x4AB6)[0].hp0 if R.by(0x4AB6) else None),
                c_kids(R, 0x4AB6, 0x6ED4, speed=6.0, dmg=1, mask=0x2F, vals=[0], tol=0.1, label='砲（表 $4C26：時計＆$2F＝0、速さ 6）')])
# ── 4a・4b・5 面目 ──
@row('L13', '跳ねて飛ぶ敵（$A99A → $3060・$3148）')
def _():
    R = run('st_stage5_play.bin', frames=9000); R2 = run('st_scene6b.bin')
    return all([c_spawn(R, 0xA99A), c_spawn(R2, 0xA99A),
                c_kids(R2, 0x3060, 0x6ED4, speed=4.0, dmg=1, mask=0x4F, vals=[0], tol=0.1, label='砲（表 $31E4：時計＆$4F＝0、速さ 4、威力は面の値 $B76A）'),
                c_vfield(R2, 0x3060, '飛ぶ状態の横の最高速（$3060）', want_x=1.5)])
@row('L14', '飛ぶ味方（$A65C → $2B1C）')
def _():
    R = run('st_stage5_play.bin', frames=9000)
    return all([c_spawn(R, 0xA65C), c_vfield(R, 0x2B1C, '横の最高速（$2B1C）', want_x=1.5)])
@row('L15', '機体・別の種類（$C27A → $4E8E、値の組 $D072）')
def _():
    R = run('st_stage5_play.bin', frames=9000)
    V = R.vfield(0x4E9A) + R.vfield(0x4E8E)
    return all([c_spawn(R, 0xC27A), c_vfield(R, 0x4E8E, '歩きの最高速（値の組 $D072 ＋$0A）', want_x=0.8125),
                c_val('跳ぶ速さ（値の組 $D072 ＋$14）', -3.75, min(v[1] for v in V) if V else None, bool(V) and abs(min(v[1] for v in V) + 3.75) < 0.002),
                c_kids(R, 0x4E8E, 0x6ED4, speed=2.0, dmg=1, tol=0.06, label='弾（$D1B2）')])
@row('L18', '浮いて撃つ敵（$A93C → $2EEA）')
def _():
    R = run('st_stage4_play.bin', frames=9000); R2 = run('st_stage6_play.bin')
    K = [k for k in kids_of(R, 0x2EEA) + kids_of(R2, 0x2EEA) if k[0] == '6ED4']
    sp = Counter(round(k[6], 2) for k in K); sp = Counter({v: n for v, n in sp.items() if n >= 2})   # 親の見分けの誤り（近くの別の物の弾）を除く
    return all([c_spawn(R, 0xA93C), c_vfield(R, 0x2EEA, '横の最高速', want_x=1.5),
                c_phase(R, 0x2EEA, 0x6ED4, 0x5F, [0], '砲（$304A：時計＆$5F＝0）'),
                c_val('弾の速さ（$2FDA：自機が近い高さなら横 2.5、ほかは横 2・上 0.75）', [2.5, 2.14], dict(sp), set(sp) <= {2.5, 2.14, 2.13})])
@row('L19', '機体を降ろす物（$A9FC・$AA14 → $31F6）')
def _():
    R = run('st_stage4_play.bin', frames=9000)
    return all([c_spawn(R, 0xA9FC), c_spawn(R, 0xAA14), c_vfield(R, 0x31F6, '横の最高速（$31F6）', want_x=1.5),
                c_kids(R, 0x31F6, 0x6ED4, speed=2.5, mask=0x2F, vals=[0], tol=0.1, label='砲（表 $333C：時計＆$2F＝0、速さ 2.5）')])
@row('L26', '落ちる物（4a。$A58E → $2AB8）')
def _():
    R = run('st_stage4_play.bin', frames=9000)
    return all([c_spawn(R, 0xA58E), c_move(R, 0x2AB8, 2.5, label='横の動き')])
@row('L27', '撃つ敵（4a。$A3A4・$A3C2・$A3E2・$A402 → $2A12）')
def _():
    R = run('st_stage4_play.bin', frames=9000)
    import struct
    tabs = {0xA4BC: (-2, -2), 0xA4DC: (2, -2), 0xA4FC: (-2, 2), 0xA51C: (2, 2)}
    pos = {v: [tuple(struct.unpack('>hh', ROMB[t + i:t + i + 4])) for i in range(0, 32, 4)] for t, v in tabs.items()}
    good = True; n = 0
    for o in R.by(0x2A12):
        v = (round(o.vx0), round(o.vy0)); p = (round(o.sx - o.vx0), round(o.sy - o.vy0))
        g = v in pos and any(abs(p[0] - q[0]) <= 2 and abs(p[1] - q[1]) <= 2 for q in pos[v]); good &= g; n += 1
    say('   出る位置（$A420：時計＆7 で表 $A4BC・$A4DC・$A4FC・$A51C の 8 か所から。速さは表ごとに ±2）：実機の %d 機 → %s' % (n, ok(good and n > 0)))
    K = [k for k in kids_of(R, 0x2A12) if k[0] == '2A6C']
    return all([good and n > 0, c_spawn(R, 0xA3A4),
                c_val('弾（$A53C → $2A6C）の威力（＋$13）・最初の速さ', (5, 1.0), Counter((k[3], k[6]) for k in K).most_common(2), bool(K) and all(k[3] == 5 and abs(k[6] - 1) < 0.01 for k in K))])
# ── 3 面目・8 面目（無重力） ──
Z3 = dict(cy=104)
@row('L30', '浮いている砲台（3 面目のくじ。$C8AA → $5A6C）')
def _():
    R = run('st_stage3_play.bin', **Z3)
    return all([c_spawn(R, 0xC8AA), c_kids(R, 0x5A6C, 0x6ED4, speed=4.0, dmg=1, tol=0.1, label='弾（16 フレームごとに向きを 1 段回し、向きが合うと速さ 4）')])
@row('L31', '護衛の味方（3 面目のくじ。$A30E → $2916）')
def _():
    R = run('st_stage3_play.bin', **Z3)
    # $A322（右から出る方）は、ROM のどこからも呼ばれない（c_callers）。くじ $BF3A が呼ぶのは $A30E（左から）だけ
    return all([c_spawn(R, 0xA30E), c_callers(0xA322, []), c_callers(0xA30E, [0xBF60]), c_vfield(R, 0x2916, '速さ（$2916：横 1.5。縦は ±$5000＝0.3125 ずつ変え、$29A2・$297C で 1 未満の部分だけ残す → 縦の最大 $F000＝0.9375）', want_x=1.5, want_y=0.9375),
                c_kids(R, 0x2916, 0x7290, speed=6.0, dmg=1, tol=0.1, label='弾（$AA7A：自機の E-AS と同じ横の光 $7290）')])
@row('L32', '無重力の敵の機体（$C1B6 → $4E46 → $4E5E、値の組 $D02A）')
def _():
    R = run('st_stage3_play.bin', **Z3)
    return all([c_spawn(R, 0xC1B6), c_vfield(R, 0x4E5E, '無重力の最高速（$CFE4：±$1D000）', want_x=0x1D000 / 65536, tol=0.01),
                c_kids(R, 0x4E5E, 0x6ED4, speed=2.0, dmg=1, tol=0.06, label='弾（$D1B2）')])
@row('L33', 'ねらう機体（$C224 → $4E6A、値の組 $D04E）')
def _():
    R = run('st_auto8_EB2A.bin', cy=104)
    return all([c_spawn(R, 0xC224), c_kids(R, 0x4E82, 0x6ED4, speed=2.5, dmg=2, tol=0.06, label='ねらう弾（$D218：速さ 2.5。威力は 8 面目の $B76A＝2）'),
                c_gap(R, 0x4E82, 0x6ED4, 32, 'ねらう弾の間隔')])
@row('L34', '無重力でも動く機体（$C44A → $50B8・$51A0、値の組 $D174）')
def _():
    R = run('st_auto8_EB2A.bin', cy=104)
    return all([c_spawn(R, 0xC44A), c_kids(R, 0x51A0, 0x6ED4, speed=2.5, dmg=2, tol=0.06, label='ねらう弾（$D218）'), c_gap(R, 0x51A0, 0x6ED4, 32, 'ねらう弾の間隔')])
@row('L35', '前へ 2 発の機体（$C7B2 → $599C）')
def _():
    R = run('st_stage3_play.bin', **Z3)
    K = [k for k in kids_of(R, 0x599C) if k[0] == '6ED4']; sp = Counter(round(k[6], 2) for k in K)
    return all([c_spawn(R, 0xC7B2), c_val('弾（$D2A8：前 14 px・上 9 px から（±2, −1）、その 2 px 下から（±2, 0）の 2 発）の速さ', {2.24, 2.0}, dict(sp), {v for v, n in sp.items() if n >= 3} == {2.24, 2.0})])
@row('L36', '降りてくる味方（無重力。$AD42 → $40EC → $4118、操縦の種類 14）')
def _():
    R = run('st_stage3_play.bin', **Z3); R2 = run('st_stage8_play.bin', cy=104)
    P = Counter(p[5] for RR in (R, R2) for o in RR.by(0x4118) for p in o.path if any(x == 0x4118 and a <= p[0] for a, x in o.hs))
    return all([c_spawn(R2, 0xAD42) if R2.first(0x40EC) else c_spawn(R, 0xAD42), c_val('無重力の状態 $4118 の操縦の種類（＋$15。値の組 $B05E ＋$1F）', 14, dict(P), bool(P) and P.most_common(1)[0][0] == 14)])
@row('L37', '横切る艦（8a。$C802 味方・$C856 敵 → $582A）')
def _():
    R = run('st_stage8_play.bin', cy=104); R2 = run('st_auto8_EB2A.bin', shoot=True, cy=104)
    return all([c_spawn(R, 0xC802), c_spawn(R2, 0xC856),
                c_kids(R2, 0x582A, 0x592A, dmg=3, label='爆弾（$592A、威力 3）'), c_gap(R2, 0x582A, 0x592A, 64, '爆弾の間隔')])
@row('L38', '走る光（8a。$A8C2・$A89C → $2E3A）')
def _():
    R = run('st_auto8_EB2A.bin', cy=104)
    # $A89C はくじ（$8872 の下 6 ビットが 011111）でしか出ない（1/64）。乱数の種 $805E を毎フレーム 7 にして、くじの値を $011F に固定して出させる
    R2 = run('st_auto8_EB2A.bin', cy=104, key='L38seed', bot=bot_right(cy=104), hook=seed(0x805E, 7))
    return all([c_spawn(R, 0xA8C2), c_spawn(R2, 0xA89C), c_move(R, 0x2E3A, 8.0, label='横の動き（毎フレーム 8）')])
@row('L39', '一騎打ちの相手（8b。$C3F8 → $51AC）')
def _():
    R = run('st_auto8_EB2A.bin', cy=104)
    return all([c_spawn(R, 0xC3F8), c_kids(R, 0x51AC, 0x6ED4, speed=2.5, dmg=2, tol=0.06, label='ねらう弾（$D218）'), c_gap(R, 0x51AC, 0x6ED4, 32, 'ねらう弾の間隔')])
# ── 6 面目・7a・8 面目の置かれる物 ──
@row('L20', '脚で歩く敵・別の種類（$AA90 → $33F0）')
def _():
    R = run('st_scene6b.bin'); R2 = run('st_scene6c.bin')
    return all([c_spawn(R, 0xAA90), c_kids(R2, 0x33F0, 0x6ED4, speed=2.5, mask=0x1F, vals=[9], tol=0.1, v0=True, label='砲（表 $35DC：時計＆$1F＝9、速さ 2.5）')])
@row('L25', '6c の最後の番人（$AB06 → $3620）')
def _():
    R = run('st_scene6c.bin')
    # 部屋（$8086 が立つ所）へは自動で行けないので、$8086 を立て、番人を自機の近くの画面へ運んで測る。自機は左右へ歩く
    R2 = run('st_scene6c.bin', frames=3000, key='6c_boss', bot=lambda f, m: ['RIGHT'] if f % 400 < 200 else ['LEFT'], hook=chain(flag(0x8086, 1), bring(0x3620, 250, 96)))
    o = R2.by(0x3620); hs = {'%X' % h for x in o for _, h in x.hs}; vy = min((p[4] for x in o for p in x.path), default=0)
    return all([c_spawn(R, 0xAB06), c_vfield(R2, 0x3620, '歩きの最高速（$3620 → $D3A2：最高 $16000）', want_x=1.375),
                c_val('跳ぶ速さ（$37DA：上へ 2.875）', -2.875, round(vy, 4)), c_val('近づいたときの状態 $3976 へ入る', True, '3976' in hs),
                c_kids(R2, 0x3620, 0x6E80, dmg=3, mask=0x3F, vals=[0], tol=0.01, v0=True, speed=math.hypot(3, 0x2DF00 / 65536), label='弾（$E908：時計＆$3F＝0 で $6E80、（±3, −2.871）、重力で落ちる、威力 3）'),
                c_val('近づいたときの打撃（$3AFA：自機の耐久力 −4）の回数（ほかの傷は弾の 1〜3）', '1 回以上', Counter(16 - x[1] for x in R2.me)[4], Counter(16 - x[1] for x in R2.me)[4] > 0)])
@row('L44', '砲台（256 f に 4 回。$CB1A → $63DC）')
def _():
    R = run('st_scene6c.bin')
    return all([c_spawn(R, 0xCB1A), c_kids(R, 0x63DC, 0x6ED4, speed=4.0, tol=0.1, label='ねらう弾（表 $25F6：速さ 4）'),
                c_val('撃つ間隔（$6420：物の数え ＋$1A＆$5F＝0 → 32 と 96 の交互）', [32, 96], Counter(gaps(R, 0x63DC)).most_common(3), {v for v, n in Counter(gaps(R, 0x63DC)).most_common(2)} == {32, 96})])
@row('L45', '砲台（32 f ごと。$CB44・$CB56 → $644E）')
def _():
    R = run('st_scene4b.bin'); R2 = run('st_scene8c.bin', cy=104)
    return all([c_spawn(R, 0xCB44), c_spawn(R2, 0xCB56), c_kids(R2, 0x644E, 0x6ED4, speed=2.5, dmg=2, tol=0.1, label='ねらう弾（表 $2556：速さ 2.5。威力は 8 面目の $B76A＝2）'),
                c_gap(R2, 0x644E, 0x6ED4, 32, '撃つ間隔（$6498：物の数え ＋$1A＆$1F＝0）')])
@row('L46', '砲台（4b・6b。$CB9E・$CBAA → $64C6）')
def _():
    R = run('st_scene6b.bin'); R2 = run('st_scene4b.bin')
    return all([c_spawn(R, 0xCB9E), c_spawn(R2, 0xCBAA), c_kids(R, 0x64C6, 0x6ED4, speed=2.5, mask=0x2F, vals=[0], tol=0.1, label='ねらう弾（$5EBE・表 $64D2：時計＆$2F＝0、速さ 2.5、8 方位）')])
@row('L47', '回る砲台（$CC46 → $65AA）')
def _():
    R = run('st_scene6b.bin')
    return all([c_spawn(R, 0xCC46), c_kids(R, 0x65AA, 0x6ED4, speed=2.5, tol=0.1, label='弾（速さ 2.5）'),
                c_val('撃つ間隔（物の数え ＋$1A＆$17＝0 → 8 と 24 の交互）', [8, 24], Counter(gaps(R, 0x65AA)).most_common(3), {8, 24} <= {v for v, n in Counter(gaps(R, 0x65AA)).items() if n >= 3})])
@row('L48', '砲（4b。$CBFC → $659A）')
def _():
    R = run('st_scene4b.bin')
    return all([c_spawn(R, 0xCBFC), c_kids(R, 0x659A, 0x6ED4, speed=4.0, mask=0x2F, vals=[0], tol=0.1, label='ねらう弾（表 $5758 の形：時計＆$2F＝0、速さ 4）')])
@row('L49', '光の柵（$CC92 → $6626）')
def _():
    R = run('st_scene6c.bin')
    # 自機を柵の位置へ置き続ける（柵は地図に固定される物なので、自機の方を運ぶ）
    R2 = run('st_scene6c.bin', frames=300, key='6c_fence', bot=bot_still, hook=visit(0x6626))
    return all([c_spawn(R, 0xCC92), c_touch(R2, '箱 $13 の中の自機を削る（$6626：時計＆3＝0 のフレームに −1）', 1, every=4)])
@row('L50', '機雷（7a。$CD5E → $68A8）')
def _():
    R = run('st_stage7_play.bin', cy=104)
    R2 = run('st_stage7_play.bin', frames=600, key='7a_mine', bot=nav('7a', [(160, 336), (640, 384)]), hook=visit(0x68A8))
    o = R2.by(0x68A8)
    return all([c_spawn(R, 0xCD5E), c_touch(R2, '触れた自機を −5 して爆発（$68A8）', 5),
                c_val('触れた機雷は消える（出てから消えるまで 30 フレームより短い物の数）', len(o), sum(1 for x in o if x.f1 - x.f0 < 30), bool(o) and all(x.f1 - x.f0 < 30 for x in o))])
@row('L51', '的（7a。$CD24 → $6896）')
def _():
    R = run('st_stage7_play.bin', frames=25000, bot=nav('7a', [(160, 296), (1400, 368), (1920, 496), (2184, 608), (2700, 670)]), key='7a_nav')
    t = track(0xB738); R2 = run('st_stage7_play.bin', frames=2000, key='7a_target', bot=bot_at(0x6896, bot_fire('LEFT'), nav('7a', [(160, 296), (1400, 368), (1920, 496)])), hook=chain(t, visit(0x6896, 40, 0)))
    up = [v for (f, v), (g, u) in zip(t.log[1:], t.log) if v != u]; o = R2.by(0x6896)
    return all([c_val('壊すたびに $B738 が 1 ずつ増える（1 発で壊れる：出てから消えるまで 40 フレームより短い）', [1, 2, 3], up[:3], up[:3] == [1, 2, 3] and all(x.f1 - x.f0 < 40 for x in o[:3])), c_spawn(R, 0xCD24), c_val('的を壊すと数える（$6896：耐久力が負になると $B738 ＋1）', '耐久力 0（$CD24 は ROM の $0005 の値＝0 を写す）', R.by(0x6896)[0].hp0 if R.by(0x6896) else None, bool(R.by(0x6896)) and R.by(0x6896)[0].hp0 == 0)])
@row('L52', '破片を出す物（7a。$CD98・$CD9E・$CDA2 → $68DC）')
def _():
    R = run('st_stage7_play.bin', cy=104)
    # 自機を物の右 40 px に置いて、左を向いて撃つ
    R2 = run('st_stage7_play.bin', frames=1200, key='7a_frag', bot=bot_at(0x68DC, bot_fire('LEFT'), nav('7a', [(160, 336), (1400, 384), (1430, 384)])), hook=visit(0x68DC, 40, 0))
    K = [o for o in R2.objs if o.hs[0][1] == 0x6992]; T = [struct.unpack('>ii', ROMB[0x6952 + 8 * i:0x695A + 8 * i]) for i in range(8)]   # 横・縦の速さ（16.16）
    want = sorted((round(-x / 65536, 2), round(y / 65536, 2)) for x, y in T); got = sorted((round(o.path[0][3], 2), round(o.path[0][4], 2)) for o in K)
    return all([c_spawn(R, 0xCD98), c_spawn(R, 0xCD9E), c_spawn(R, 0xCDA2),
                c_val('壊れると破片 $6992 を 8 個（速さは表 $6952、CD98 は左へ）', want, got, want == got)])
@row('L53', '光の砲（右へ。8a。$CDDA → $69DA）')
def _():
    R = run('st_stage8_play.bin', cy=104)
    return all([c_spawn(R, 0xCDDA), c_kids(R, 0x69DA, 0x2E3A, speed=8.0, dmg=2, mask=0x2F, vals=[0], tol=0.01, v0=True, label='光（$A80A：時計＆$2F＝0、横 8、威力 2）')])
@row('L54', '光の砲（左へ。8b。$CDEE → $69C6）')
def _():
    R = run('st_auto8_EB2A.bin', cy=104)
    return all([c_spawn(R, 0xCDEE), c_kids(R, 0x69C6, 0x2E3A, speed=8.0, dmg=2, mask=0x2F, vals=[0], tol=0.01, v0=True, label='光（$A83E：時計＆$2F＝0、横 8、威力 2）')])
@row('L55', '出てくる砲（6c。$A616 → $2C64）')
def _():
    R = run('st_scene6c.bin', frames=15000, bot=nav('6c', [(53, 384), (1400, 480), (1760, 470)]), key='6c_nav')
    return all([c_spawn(R, 0xA616), c_kids(R, 0x2C64, 0x6ED4, speed=6.0, mask=7, vals=[0], tol=0.1, v0=True, label='弾（$A79E：撃つ間、時計＆7＝0 で前へ 6 px／f）')])
@row('L58', '敵の弾の当たり（弾は点。受ける側の箱：表 $BDA4 の ＋$10 の行。自機は 1 番）')
def _():
    """敵の弾（＋$18 が 0 でない $6ED4）を 1 つ止め、自機からのずれ (dx, dy) に置いて 1 フレーム進め、自機の耐久力が減るかを見る。ずれごとに同じ状態から始める"""
    e = emu(); e.load(open(D + 'st_stage2_play.bin', 'rb').read()); e.run(1)
    def put(a, o, v): v &= 0xFFFF; e.data.memory.assign(0xFF0000 + a + o, '|u1', v >> 8); e.data.memory.assign(0xFF0000 + a + o + 1, '|u1', v & 255)
    S = slot = None
    for f in range(4000):   # 敵の弾が出るまで、止まる 40 f・右へ 20 f をくり返す
        e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); e.step([] if f % 60 < 40 else ['RIGHT']); m = mem(e)
        sl = [a for a in SLOTS if w16(m, a) == 0x6ED4 and m[a + 0x18]]
        if sl and f > 200: S = e.save(); slot = sl[0]; break
    if S is None: say('   測れない（敵の弾が出ない）'); return False
    x0, w, y0, h = struct.unpack('>4h', ROMB[0xBDA4 + 8:0xBDA4 + 16]); hit = set()
    for dy in range(y0 - 3, y0 + h + 4):
        for dx in range(x0 - 3, x0 + w + 4):
            e.load(S); m = mem(e); e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
            put(slot, 0xC, w16(m, 0xB03C) + dx); put(slot, 8, w16(m, 0xB038) + dy)
            for o in (0xA, 0xE, 0x1E, 0x20, 0x22, 0x24): put(slot, o, 0)
            e.step([])
            if mem(e)[0xB044] < 16: hit.add((dx, dy))
    xs = sorted({d[0] for d in hit}); ys = sorted({d[1] for d in hit})
    want = (x0, x0 + w, y0, y0 + h); got = (xs[0], xs[-1], ys[0], ys[-1]) if hit else None
    full = bool(hit) and len(hit) == (w + 1) * (h + 1)
    return c_val('当たるずれの範囲（横の始め・終わり・縦の始め・終わり。$4D1C は両端を含む）と、範囲の中が全部当たるか', (want, True), (got, full), got == want and full)
@row('L41', '障壁（8c。$AB5E → $3D7E）')
def _():
    R = run('st_scene8c.bin', frames=20000, bot=nav('8c', [(73, 128), (1250, 1430), (2400, 1390)], gravity=False, margin=(10, 14)), key='8c_nav')
    # 障壁は地形の中にあり、ふつうは自機が箱に入れない。自機を箱の中（横 −2〜＋14、縦 ±24）へ置くと、地形に押し出されるまでの 1 フレームで効く
    R2 = run('st_scene8c.bin', frames=6800, key='8c_barrier', bot=nav('8c', [(73, 128), (1250, 1430), (2470, 1390)], gravity=False, margin=(10, 14)), hook=visit(0x3D7E, 6, 0))
    return all([c_spawn(R, 0xAB5E), c_touch(R2, '箱の中の自機（$3D7E：耐久力 −1、横の速さを −2 に置きかえ）', 1, vx=-2.0, n=1, h=0x3D7E)])
@row('L42', '最後の相手（8c。$AB9E → $3DE6）')
def _():
    R = run('st_scene8c.bin', frames=20000, bot=nav('8c', [(73, 128), (1250, 1430), (2400, 1390)], gravity=False, margin=(10, 14)), key='8c_nav')
    # 自機を相手の左 60 px（障壁の左 40 px）に置いて右へ撃ち続ける。弾は先に障壁に当たる
    L = hp_log(0x3D7E, 0x3DE6); t = track(0xB72E)
    R2 = run('st_scene8c.bin', frames=9000, key='8c_final', bot=bot_at(0x3DE6, bot_fire('RIGHT'), nav('8c', [(73, 128), (1250, 1430), (2400, 1390)], gravity=False, margin=(10, 14))), hook=chain(L, t, visit(0x3DE6, -60, 0)))
    alive = [d[0x3DE6] for f, d in L.log if 0x3DE6 in d and 0x3D7E in d]; after = [d[0x3DE6] for f, d in L.log if 0x3DE6 in d and 0x3D7E not in d]; fl = max(v for f, v in t.log)
    return all([c_spawn(R, 0xAB9E), c_val('障壁がある間は相手の耐久力が減らない', {16}, set(alive), set(alive) == {16}),
                c_val('障壁が壊れると印 $B72E＝1、そのあと相手の耐久力が減り、負になる（やられる）', (1, '負'), (fl, R2.by(0x3DE6)[0].hpmin if R2.by(0x3DE6) else None), fl == 1 and bool(after) and R2.by(0x3DE6)[0].hpmin < 0)])

@row('L21', '追う弾（4c の番人が出す。$6220 → $6846）')
def _():
    R = run('st_scene4c.bin', frames=6000, bot=bot_still, key='4c_bring', pre=None) if False else _4c()
    K = [k for k in kids_of(R, 0x6148) if k[0] == '6846']
    return all([c_spawn(R, 0x6220), c_val('出す間隔（$6216：時計＆$3F＝0）', 0, Counter(k[4] & 0x3F for k in K).most_common(2), bool(K) and all(k[4] & 0x3F == 0 for k in K)),
                c_val('威力（＋$13）・最初の縦の速さ（±$F000）', (3, 0.9375), Counter((k[3], k[6]) for k in K).most_common(2), bool(K) and all(k[3] == 3 and abs(k[6] - 0.9375) < 0.001 for k in K)),
                c_val('追う加速（$6852 → $D3F6：1 フレームに縦横とも ±$800）', 0x800 / 65536, round(max(abs(b[3] - a[3]) for o in R.by(0x6846) for a, b in zip(o.path, o.path[1:])), 5), abs(max(abs(b[3] - a[3]) for o in R.by(0x6846) for a, b in zip(o.path, o.path[1:])) - 0x800 / 65536) < 1e-4)])
def _4c():
    k = '4c_bring'
    if k not in _cache: _cache[k] = watch('st_scene4c.bin', 6000, bot_still, hook=bring(0x6148, 240, 120))   # 番人を自機の近くの画面へ運んで測る（4c の底へは自動では行けない）
    return _cache[k]
@row('L23', '4c の番人（$CA08 → $6148）')
def _():
    R = _4c(); R0 = run('st_scene4c.bin', frames=600)
    return all([c_spawn(R0, 0xCA08), c_kids(R, 0x6148, 0x6ED4, speed=4.0, dmg=2, mask=0x2F, vals=[0], tol=0.1, label='上の砲（表 $5758：時計＆$2F＝0、速さ 4。威力は 4c の $B76A＝2）')])
@row('L16', '強い機体（5 面目の時刻表。$C36C → $4FCE、値の組 $D13C）')
def _():
    R = run('st_stage5_play.bin', frames=9500, bot=nav('5', [(160, 680), (808, 672)], margin=(8, 14)), key='5_ace')
    return all([c_spawn(R, 0xC36C), c_vfield(R, 0x4FCE, '歩きの最高速（値の組 $D13C ＋$0A）', want_x=1.4375)])
@row('L59', '第5面の合流（$4298 → $4332、判定 $4DDA）')
def verify_meeting():
    e = emu()
    with open(D + 'st_stage5_play.bin', 'rb') as state:
        e.load(state.read())
    e.run(12)
    m = mem(e)
    ally = next(a for a in SLOTS if w16(m, a) == 0x4298)
    base = e.save()
    left, width, top, height = struct.unpack_from('>4h', ROMB, 0xBDA4 + 21 * 8)
    right, bottom = left + width, top + height
    inside = [(0, 0), (left, 0), (right, 0), (0, top), (0, bottom)]
    outside = [(left - 1, 0), (right + 1, 0), (0, top - 1), (0, bottom + 1)]
    hits = []
    for dx, dy in inside + outside:
        e.load(base)
        # 自機から見た相対位置を保ちながら、味方の処理が切り替わるかを見る。
        for _ in range(10):
            m = mem(e)
            stages.poke16(e, ally + 12, w16(m, 0xB03C) - dx)
            stages.poke16(e, ally + 8, w16(m, 0xB038) - dy)
            e.step()
            handler = w16(mem(e), ally)
            if handler != 0x4298:
                break
        if handler == 0x4332:
            hits.append((dx, dy))
        elif handler != 0x4298:
            raise RuntimeError(f'想定外の処理 ${handler:04X}')
    return c_val('合流する自機の相対位置 (px)', inside, hits)

if __name__ == '__main__':
    names = sys.argv[1:] or sorted(ROWS, key=lambda k: int(k[1:]))
    res = {}
    for n in names:
        say('== %s %s' % (n, ROWS[n][0])); res[n] = ROWS[n][1]()
    say(''); say('まとめ：合う %d 行／%d 行。違う行：%s' % (sum(res.values()), len(res), ' '.join(n for n in names if not res[n]) or 'なし'))
    sys.exit(0 if all(res.values()) else 1)
