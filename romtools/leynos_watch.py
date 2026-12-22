# レイノス（MD）：実機で物の値と動きを測る共通の道具（coverage.md の「プ」の行を「プ＋実」にするため。レイノス解析 34）。
# 状態ファイルから面を動かし、物体の枠（$A950〜$B710、80 個、1 個 0x2C）を毎フレーム読んで、物ごとの一生を記録する。
#   出たとき：フレーム、枠、処理の番地、画面の位置、画面の送り、速さ（＋$1E／＋$22）、耐久力（＋$14）、操縦（＋$15）、箱（＋$10）、威力（＋$13）、得点（＋$18）
#   一生の間：処理の番地の移りかわり、位置の動き（地図の座標＝画面の位置＋画面の送り $F096／$F098）
#   子：弾など新しく出た物の、出たときにいちばん近かった物（親）。親ごとに撃った間隔
# 使い方（モジュール）：
#   from leynos_watch import watch; R = watch('st_stage5_play.bin', frames=3000, bot=...)
#   R.objs：物の一覧（dict）。R.by(処理の番地)：その処理で出た物。R.summary(処理)：まとめの文字列
# 状態ファイルは assets/original/romdata/states/leynos/ から読む。ROM の場所は emu.py の ROM。
import os, sys, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from leynos_stages import mem, w16, Emu
import leynos_stages as stages
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets/original/romdata/states/leynos/')
_E = None
SLOTS = list(range(0xA950, 0xB710, 0x2C))
GROUP = [(0xA950, '飾り'), (0xACC0, '自機の弾'), (0xAE78, 'AE78'), (0xB030, '自機側'), (0xB1E8, 'B1E8'), (0xB3A0, '敵'), (0xB558, 'B558'), (0xB710, '')]
def group(a):
    for i in range(len(GROUP) - 1):
        if GROUP[i][0] <= a < GROUP[i + 1][0]: return GROUP[i][1]
def s16(v): return v - 65536 if v > 32767 else v
def s32(m, a): v = w16(m, a) << 16 | w16(m, a + 2); return (v - (1 << 32) if v >= 1 << 31 else v) / 65536
def sb(v): v = int(v); return v - 256 if v > 127 else v
class Obj:
    def __init__(s, f, a, m, cam):
        s.f0, s.slot, s.grp = f, a, group(a)
        s.h0 = w16(m, a); s.hs = [(f, s.h0)]
        s.sx, s.sy = s32(m, a + 0xC), s32(m, a + 8)      # 画面の位置（出たとき）
        s.cam0 = cam
        s.vx0, s.vy0 = s32(m, a + 0x1E), s32(m, a + 0x22)
        s.hp0, s.pilot, s.box, s.dmg, s.score = sb(m[a + 0x14]), int(m[a + 0x15]), int(m[a + 0x10]), int(m[a + 0x13]), w16(m, a + 0x18); s.b12 = int(m[a + 0x12])
        s.clk = w16(m, 0x804C); s.path = []; s.parent = None; s.kids = []; s.f1 = None; s.hpmin = s.hp0
    def world(s, i=-1): return s.path[i][1], s.path[i][2]
    def d(s):
        return dict(f0=s.f0, slot='%X' % s.slot, grp=s.grp, h=['%X@%d' % (h, f) for f, h in s.hs], scr=[round(s.sx, 2), round(s.sy, 2)], cam=s.cam0,
                    v0=[round(s.vx0, 4), round(s.vy0, 4)], hp=s.hp0, pilot=s.pilot, box=s.box, dmg=s.dmg, score='%X' % s.score, life=(s.f1 or 0) - s.f0)
class Run:
    def __init__(s): s.objs = []; s.frames = 0; s.log = []; s.me = []; s.cam = []
    def by(s, h): return [o for o in s.objs if any(x == h for _, x in o.hs)]
    def vfield(s, h):   # その処理の間の ＋$1E・＋$22（速さの欄）の値
        return [(p[3], p[4]) for o in s.by(h) for p in o.path[1:] if any(x == h and a <= p[0] for a, x in o.hs)]   # 出たフレームの値（出す処理が書いた初速）は除く
    def first(s, h): return [o for o in s.objs if o.h0 == h]
    def speeds(s, o, h=None, n=None):   # その処理の間の 1 フレームの動き（地図の座標の差）
        out = []; ranges = []
        for i, (f, x) in enumerate(o.hs):
            if h is None or x == h: ranges.append((f, o.hs[i + 1][0] if i + 1 < len(o.hs) else 1 << 30))
        P = o.path
        for i in range(1, len(P)):
            f = P[i][0]
            if any(a < f <= b for a, b in ranges): out.append((f, round(P[i][1] - P[i - 1][1], 4), round(P[i][2] - P[i - 1][2], 4)))
        return out[:n] if n else out
    def kidsum(s, o):
        ks = sorted(o.kids, key=lambda k: k.f0)
        return [(k.f0 - o.f0, '%X' % k.h0, round(k.vx0, 3), round(k.vy0, 3), k.dmg) for k in ks]
def emu():
    """このプロセスの 1 つだけのエミュレータ（stable-retro は 1 つしか作れない）"""
    global _E
    if _E is None: _E = Emu('l')
    return _E
def watch(state, frames=2000, bot=None, hold=True, every=None, shot_dir=None, pre=None, hook=None):
    """hook(e, m, f)：毎フレーム、進める前に呼ぶ（物を画面の近くへ運ぶ、など）"""
    e = emu(); e.load(open(state if os.path.isabs(state) else D + state, 'rb').read()); e.run(1)
    if pre: pre(e)
    R = Run(); live = {}
    for f in range(frames):
        if hold: e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)   # 自機の耐久力を 16 に保つ（測る間に自機がやられないように）
        m = mem(e)
        if hook: hook(e, m, f)
        e.step(bot(f, m) if bot else [])
        m = mem(e); cam = (w16(m, 0xF096), w16(m, 0xF098))
        R.cam.append(cam)
        R.me.append((f, sb(m[0xB044]), s32(m, 0xB03C) + cam[0], s32(m, 0xB038) + cam[1], s32(m, 0xB04E)))   # 自機：耐久力（進めた後。進める前は 16）・位置・横の速さ
        for a in SLOTS:
            h = w16(m, a); o = live.get(a)
            if h == 0:
                if o: o.f1 = f; del live[a]
                continue
            if o is None or (o.hs[-1][1] != h and new_obj(o, m, a)):
                if o: o.f1 = f
                o = Obj(f, a, m, cam); live[a] = o; R.objs.append(o)
                if o.grp not in ('自機側',) or a != 0xB030:
                    best = None
                    for b, p in live.items():
                        if p is o or not p.path or p.grp in ('飾り', '自機の弾'): continue
                        if p.grp in ('AE78', 'B558') and o.grp not in ('AE78', 'B558', '飾り'): continue
                        x, y = p.world(); dd = math.hypot(x - (o.sx + cam[0]), y - (o.sy + cam[1]))
                        if best is None or dd < best[0]: best = (dd, p)
                    if best and best[0] < 64: o.parent = best[1]; best[1].kids.append(o)
            elif o.hs[-1][1] != h: o.hs.append((f, h))
            o.path.append((f, s32(m, a + 0xC) + cam[0], s32(m, a + 8) + cam[1], s32(m, a + 0x1E), s32(m, a + 0x22), int(m[a + 0x15])))
            o.hpmin = min(o.hpmin, sb(m[a + 0x14]))
        if every and shot_dir and f % every == 0: e.img().save('%s/f%05d.png' % (shot_dir, f))
    for o in live.values(): o.f1 = frames
    R.frames = frames; R.e = e; R.m = mem(e)
    return R
def new_obj(o, m, a):   # 同じ枠で処理の番地が変わったとき、新しい物か（位置が大きく飛ぶか、耐久力が戻るなら新しい物）
    x, y = o.path[-1][1], o.path[-1][2]; cam = (w16(m, 0xF096), w16(m, 0xF098))
    nx, ny = s32(m, a + 0xC) + cam[0], s32(m, a + 8) + cam[1]
    return math.hypot(nx - x, ny - y) > 10
# ── よく使う操縦 ──
def bot_right(shoot=True, jump=True, cy=None):   # 右へ進む。撃つ・跳ぶは拍子で。cy：画面の縦をこの値に保つ（無重力の面）
    def b(f, m):
        k = ['RIGHT']
        if jump and f % 90 < 25: k.append('B')
        if shoot and f % 8 < 4: k.append('A')
        if cy is not None:
            y = w16(m, 0xB038)
            if y < cy - 3: k.append('DOWN')
            elif y > cy + 3: k.append('UP')
        return k
    return b
def bot_still(f, m): return []
if __name__ == '__main__':
    st = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 2000
    R = watch(st, n, bot_right())
    seen = {}
    for o in R.objs:
        if o.grp in ('飾り', '自機の弾'): continue
        seen.setdefault((o.grp, o.h0), []).append(o)
    for (g, h), L in sorted(seen.items()):
        o = L[0]; print('%s %X ×%d 初 f%d 画面(%.1f,%.1f) 送り%s v(%.3f,%.3f) hp%d 操縦%d 箱%d 威力%d 得点%X 移り%s' % (g, h, len(L), o.f0, o.sx, o.sy, o.cam0, o.vx0, o.vy0, o.hp0, o.pilot, o.box, o.dmg, o.score, ['%X' % x for _, x in o.hs][:6]))
# ── プログラムの側：出す処理が枠に書く値を、逆アセンブルから読む ──
# 出す処理は「空きの枠を取る（$BB66 など）→ a0 に順に値を書く（move.? #値,(a0)+ ／ clr.? (a0)+）→ $BD7E（地形の中なら 32 px ずつ上へ）」の形。
# 書く値を枠の位置ごとに返す。即値は数、RAM から写す物は ('RAM', 番地, 大きさ)、レジスタは ('reg', 名前)。
import capstone, re
ROMB = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read()
_md = capstone.Cs(capstone.CS_ARCH_M68K, capstone.CS_MODE_M68K_000)
SZ = {'b': 1, 'w': 2, 'l': 4}
def prog_spawn(addr, limit=80):
    out = {}; off = None; a = addr; n = 0; pushup = False; regs = {}; alloc = False; Z = None
    while n < limit:
        ins = next(_md.disasm(ROMB[a:a + 12], a), None)
        if ins is None: break
        n += 1; mn, op = ins.mnemonic, ins.op_str; a = ins.address + ins.size
        if mn == 'rts': break
        if mn.startswith('bne') and alloc and off is None:   # 空きの枠が取れたら先へ（取れなければ rts）
            a = int(op.lstrip('$'), 16); continue
        if mn.startswith('bsr') and op in ('$bb66', '$bafe', '$bb18', '$bb80', '$bb9a', '$bb4c', '$bb32'): alloc = True; continue
        rm = re.match(r'#\$?([0-9a-f]+), (d[0-7])$', op)
        if (mn.startswith('move') or mn == 'moveq') and rm: Z = None; regs[rm.group(2)] = int(rm.group(1), 16) if '$' in op.split(',')[0] else int(rm.group(1)); continue
        if mn == 'swap' and op in regs and isinstance(regs[op], int): v = regs[op] & 0xFFFFFFFF; regs[op] = ((v & 0xFFFF) << 16) | (v >> 16); continue
        if mn.startswith('bsr') and op == '$cee6':   # 地図の座標 → 画面の座標（d1 縦、d2 横。画面の送りを引いて上の語へ）
            for r in ('d1', 'd2'):
                if isinstance(regs.get(r), int): regs[r] = ('map', regs[r] & 0xFFFF)
            continue
        if mn.startswith('bsr'): regs.pop('d0', None); regs.pop('d1', None)
        if mn.startswith('clr') and re.match(r'd[0-7]$', op): regs[op] = 0; continue
        dm = re.search(r', (d[0-7])$', op)
        if dm and not op.endswith('(a0)+') and not mn.startswith(('btst', 'tst', 'cmp')): regs[dm.group(1)] = None
        if mn.startswith('bra'):
            a = int(op.lstrip('$'), 16); continue
        if mn.startswith(('beq', 'bne')) and Z is not None and off is not None:   # 分かれ：値の分かっているレジスタで決まる時だけ辿る
            if (Z and mn.startswith('beq')) or (not Z and mn.startswith('bne')): a = int(op.lstrip('$'), 16)
            Z = None; continue
        bm = re.match(r'#\$?([0-9a-f]+), (d[0-7])$', op)
        if mn.startswith('btst') and bm and isinstance(regs.get(bm.group(2)), int): Z = not (regs[bm.group(2)] >> int(bm.group(1), 16) & 1); continue
        mv = re.match(r'(d[0-7]), (d[0-7])$', op)
        if mn.startswith('move') and mv:
            regs[mv.group(2)] = regs.get(mv.group(1)); v = regs[mv.group(2)]
            Z = (v == 0) if isinstance(v, int) else None; continue
        if mn.startswith('bsr') and op == '$bd7e': pushup = True; break
        if mn.startswith('bsr') and op == '$bd58': pushup = 'down'; break   # 下の地形まで 32 px ずつ下げてから、地形の中なら上へ（$BD58 → $BD7E）
        if mn.startswith('move') and op.endswith(', (a0)') and off is not None:   # move.? 値,(a0) のあと addq.? #n,(a0)+ で足す形
            src = op.split(',')[0].strip(); pend = ('RAM', int(src[1:-2], 16) | 0xFF0000, 1) if re.match(r'\$[0-9a-f]+\.w', src) else None; continue
        am = re.match(r'#\$?([0-9a-f]+), \(a0\)\+$', op)
        if mn.startswith('addq') and am and off is not None:
            sz = SZ[mn[-1]]; out[off] = (sz, pend + (int(am.group(1), 16),) if pend else ('reg', '?')); off += sz; continue
        mm = re.match(r'(move|clr)\.([bwl])$', mn)
        if mm and op.endswith('(a0)+'):
            sz = SZ[mm.group(2)]
            if off is None: off = 0
            if mm.group(1) == 'clr': v = 0
            else:
                src = op.split(',')[0].strip()
                if src.startswith('#$'): v = int(src[2:], 16)
                elif src.startswith('#'): v = int(src[1:])
                elif re.match(r'\$[0-9a-f]+\.w', src): v = ('RAM', int(src[1:-2], 16) | 0xFF0000 if int(src[1:-2], 16) >= 0x8000 else int(src[1:-2], 16), sz)
                elif src in regs and isinstance(regs[src], tuple): v = regs[src]
                elif src in regs and regs[src] is not None:
                    v = regs[src] & ((1 << (8 * sz)) - 1)
                else: v = ('reg', src)
            out[off] = (sz, v); off += sz
        elif off is not None and '(a0)' in op and mn.startswith(('move', 'clr')): break   # 順でない書き方は読まない
    return out, pushup
def prog_fields(addr):   # 枠の主な項目に直す（物体の枠の形：解析 01 の 2 章）
    raw, pushup = prog_spawn(addr); f = {}
    def get(o, sz):
        if o in raw and raw[o][0] == sz: return raw[o][1]
        if sz == 4 and o in raw and raw[o][0] == 2 and o + 2 in raw:   # 長を語 2 つで書く
            hi, lo = raw[o][1], raw[o + 2][1]
            if isinstance(hi, int) and isinstance(lo, int): return hi << 16 | lo
            return ('pair', hi, lo)
        return None
    for name, o, sz in (('h', 0, 2), ('y', 8, 4), ('x', 0xC, 4), ('box', 0x10, 1), ('dmg', 0x13, 1), ('hp', 0x14, 1), ('pilot', 0x15, 1), ('fl17', 0x17, 1), ('score', 0x18, 2), ('vx', 0x1E, 4), ('vy', 0x22, 4)):
        f[name] = get(o, sz)
    f['pushup'] = pushup
    return f
def fx(v):   # 16.16 の長を数に
    if not isinstance(v, int): return v
    if v >= 1 << 31: v -= 1 << 32
    return v / 65536

def resolve(v, m):   # RAM から写す値を、測った時の RAM で数にする
    if isinstance(v, tuple) and v[0] == 'RAM' and v[1] < 0x8000: return ROMB[v[1]] if v[2] == 1 else int.from_bytes(ROMB[v[1]:v[1] + 2], 'big')   # 絶対番地の語が ROM の先頭を指す（原作がそのまま ROM の値を読む所）
    if isinstance(v, tuple) and v[0] == 'RAM': return (int(m[v[1] & 0xFFFF]) if v[2] == 1 else w16(m, v[1] & 0xFFFF)) + (v[3] if len(v) > 3 else 0)
    return v
def compare(R, addr, objs=None, tol=2):
    """出す処理 addr の値（プ）と、実機で出た物（実）を比べる。返り値：[(項目, プ, 実, 合う)]。objs を省くと、その処理の番地で出た物の最初の 1 つ"""
    f = prog_fields(addr); h = f['h']
    if not isinstance(h, int): return [('読めない', '%X' % addr, '—', False)]
    objs = objs or [o for o in R.objs if o.h0 == h or (len(o.hs) > 1 and o.hs[0][1] == h)]
    if not objs: return [('出た物', '%X' % h, '無し', False)]
    best = None
    for o in objs[:60]:
        r = cmp1(f, h, o, R.m, tol)
        sc = sum(1 for x in r if x[3])
        if best is None or sc > best[0]: best = (sc, r, o)
    R.last = best[2]
    return best[1]
def cmp1(f, h, o, m, tol):
    res = [('処理', '%X' % h, '%X' % o.h0, o.h0 == h)]
    for k, real in (('box', o.box), ('dmg', o.dmg), ('pilot', o.pilot), ('score', o.score)):
        pv = resolve(f[k], m)
        if isinstance(pv, int): res.append((k, pv, real, pv == real))
    pv = resolve(f['hp'], m)
    if isinstance(pv, int): pv = pv - 256 if pv > 127 else pv; res.append(('hp', pv, o.hp0, pv == o.hp0))
    vx, vy = fx(f['vx']), fx(f['vy'])
    if isinstance(vx, float): res.append(('vx', vx, round(o.vx0, 4), abs(vx - o.vx0) < 0.1))
    if isinstance(vy, float): res.append(('vy', vy, round(o.vy0, 4), abs(vy - o.vy0) < 0.1))
    for k, real, v in (('x', o.sx, vx), ('y', o.sy, vy)):
        pv = f[k]
        if o.f0 == 0: continue   # 状態ファイルの始めからいた物は、出たときの画面の送りが分からないので位置は比べない
        if isinstance(pv, tuple) and pv[0] == 'map':   # 地図の座標で置く物：実は画面の位置＋画面の送り
            p = pv[1]; real = real + (o.cam0[0] if k == 'x' else o.cam0[1]); d = real - p; sl = (abs(v) if isinstance(v, float) else 0) + tol
            res.append((k + '(地図)', p, round(real, 2), abs(d) <= sl or (k == 'y' and f['pushup'] and (d < 0 or f['pushup'] == 'down') and abs(d - 32 * round(d / 32)) <= sl))); continue
        if isinstance(pv, int):
            p = fx(pv); d = real - p; sl = 2 * abs(v) + tol if isinstance(v, float) else tol + 4   # 出たフレームのうちに 1〜2 回動いていることがある
            ok = abs(d) <= sl or (k == 'y' and f['pushup'] and (d < 0 or f['pushup'] == 'down') and abs(d - 32 * round(d / 32)) <= sl)
            res.append((k, p, round(real, 2), ok))
    return res
def show(res): return '  '.join('%s プ%s 実%s%s' % (k, (('%.4g' % p) if isinstance(p, float) else p), (('%.4g' % r) if isinstance(r, float) else r), '' if ok else '【違う】') for k, p, r, ok in res)
def kids_of(R, h, grp=('AE78', 'B558', '自機の弾')):
    """処理 h の物が出した子（弾など）：[(子の処理, 速さの大きさ, 縦横の速さ, 威力, 全体の時計 $804C, 親が出てからのフレーム)]"""
    out = []
    for o in R.objs:
        if not any(x == h for _, x in o.hs): continue
        for k in o.kids:
            if k.grp in grp: out.append(('%X' % k.h0, round(math.hypot(*mean_v(k)), 2), mean_v(k), k.dmg, k.clk, k.f0 - o.f0, round(math.hypot(k.vx0, k.vy0), 3), k))
    return out
def gaps(R, h, grp=('AE78', 'B558')):   # 同じ親が続けて撃った間隔
    g = []
    for o in R.objs:
        if not any(x == h for _, x in o.hs): continue
        fs = sorted(k.f0 for k in o.kids if k.grp in grp)
        g += [b - a for a, b in zip(fs, fs[1:])]
    return g
def motion(R, h, n=400):
    """処理 h の物の動き：1 フレームの横・縦の動き（地図の座標）の多い順と、横・縦の最大の速さ"""
    from collections import Counter
    c = Counter(); mx = my = 0
    for o in R.by(h)[:20]:
        for f, dx, dy in R.speeds(o, h)[:n]:
            if abs(dx) > 40 or abs(dy) > 40: continue   # 画面の送りの飛びは除く
            c[(round(dx, 3), round(dy, 3))] += 1; mx = max(mx, abs(dx)); my = max(my, abs(dy))
    return c.most_common(4), round(mx, 3), round(my, 3)
def report(R, h):
    from collections import Counter
    L = R.by(h)
    if not L: return '%X 出ない' % h
    K = kids_of(R, h)
    return '%X ×%d 動き%s 子%s 時計の位相(256)%s 間隔%s' % (h, len(L), motion(R, h), Counter((k[0], k[1], k[3]) for k in K).most_common(4), sorted(set(k[4] & 255 for k in K))[:24], Counter(gaps(R, h)).most_common(5))

def mean_v(o, n=12):   # 出てから n フレームの平均の速さ（地図の座標。画面の送りの ±1 のぶれをならす）
    P = o.path[:n + 1]
    if len(P) < 2: return (0.0, 0.0)
    return (round((P[-1][1] - P[0][1]) / (P[-1][0] - P[0][0]), 3), round((P[-1][2] - P[0][2]) / (P[-1][0] - P[0][0]), 3))
def spawners(h):
    """処理 h を枠に書く命令（move.w #h,(a0)+ ＝ 30FC h）の番地。その前の空きの枠を取る呼び出しまでさかのぼった番地を、出す処理の入口として返す"""
    pat = bytes([0x30, 0xFC, h >> 8, h & 255]); out = []; i = ROMB.find(pat)
    while i >= 0:
        if i % 2 == 0:
            st = None
            for back in range(2, 64, 2):   # bsr.w $BB?? (6100 xxxx) をさかのぼって探す
                a = i - back
                if ROMB[a:a + 2] == b'\x61\x00':
                    t = a + 2 + int.from_bytes(ROMB[a + 2:a + 4], 'big', signed=True)
                    if t in (0xBB66, 0xBAFE, 0xBB18, 0xBB80, 0xBB9A, 0xBB4C, 0xBB32): st = a; break
            out.append((i, st))
        i = ROMB.find(pat, i + 1)
    return out
def bot_path(points, shoot=True, gravity=False, reach=12):
    """地図の点を順に目ざす操縦（無重力の面は上下左右、重力のある面は左右と跳ぶ・噴射）。points：[(横, 縦), …]（地図の px）"""
    st = {'i': 0}
    def b(f, m):
        px, py = w16(m, 0xF096) + s16(w16(m, 0xB03C)), w16(m, 0xF098) + s16(w16(m, 0xB038))
        i = st['i']
        while i < len(points) - 1 and abs(points[i][0] - px) <= reach and (abs(points[i][1] - py) <= reach * 2 or (gravity and points[i + 1][1] >= points[i][1] and py > points[i][1])): i += 1   # 重力のある所では、次が下なら落ちて通り過ぎてもよい
        st['i'] = i; tx, ty = points[i]; k = []
        if tx > px + 3: k.append('RIGHT')
        elif tx < px - 3: k.append('LEFT')
        if gravity:   # 重力のある所：上へは跳ぶ・噴射（B を押し続ける。地上では 1 拍おいて押し直す）
            if ty < py - 8 and f % 40 < 34: k += ['B', 'UP']
            if ty > py + 3: k.append('DOWN')
        else:
            if ty > py + 3: k.append('DOWN')
            elif ty < py - 3: k.append('UP')
        if shoot and f % 8 < 4: k.append('A')
        return k
    b.st = st
    return b

def visit(h, dx=0, dy=0, then=None):
    """自機を処理 h の物の位置＋(dx, dy)（画面の座標）へ毎フレーム置く hook。物が無いフレームは then（別の hook）に任せる。
    地図に固定される物（$BC54）は毎フレーム地図の位置から置き直されるので、物を運ぶ（bring）代わりに自機を運ぶ"""
    def hk(e, m, f):
        for a in SLOTS:
            if w16(m, a) == h and a != 0xB030:
                for o, d in ((0xC, dx), (8, dy)):
                    v = (w16(m, a + o) + d) & 0xffff
                    e.data.memory.assign(0xFF0000 + 0xB030 + o, '|u1', v >> 8); e.data.memory.assign(0xFF0000 + 0xB030 + o + 1, '|u1', v & 255)
                return
        if then: then(e, m, f)
    return hk
def track(addr):
    """主記憶の 1 語を毎フレーム（進める前）記録する hook。記録は hk.log に (フレーム, 値)"""
    def hk(e, m, f): hk.log.append((f, w16(m, addr)))
    hk.log = []
    return hk
def bot_fire(face):
    """向き face（'LEFT'／'RIGHT'）を押しながら撃ち続ける操縦（visit と組んで、物を撃って壊すのに使う）"""
    return lambda f, m: [face] + (['A'] if f % 8 < 4 else [])
def bot_at(h, near, far):
    """処理 h の物が出ていれば操縦 near、いなければ far（道を進む操縦）"""
    return lambda f, m: near(f, m) if any(w16(m, a) == h for a in SLOTS if a != 0xB030) else far(f, m)
def chain(*hs):
    """hook を順に呼ぶ"""
    def hk(e, m, f):
        for h in hs: h(e, m, f)
    return hk
def bring(h, sx, sy, once=True):
    """処理 h の物を画面の (sx, sy) へ運ぶ hook（自機の近くで動きを測るため。物の位置は画面の座標で持たれる：解析 01 の 2 章）"""
    done = set()
    def hk(e, m, f):
        for a in range(0xB3A0, 0xB558, 0x2C):
            if w16(m, a) == h and (not once or a not in done):
                for o, v in ((0xC, sx), (8, sy)):
                    e.data.memory.assign(0xFF0000 + a + o, '|u1', (v >> 8) & 255); e.data.memory.assign(0xFF0000 + a + o + 1, '|u1', v & 255)
                done.add(a)
    return hk
