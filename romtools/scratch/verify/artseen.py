"""検証 504：実機の画面に出た物の絵のうち、試作の絵（art.json）に無い物を拾う。3 作品で同じ見方。
 絵の 8 px の並び（透明も 1 色と数えて 3 色以上、4 px 以上が不透明）を最大 6 本とり、試作のどれかの絵に、左右どちらの向きでも、同じ色で並んでいれば「ある」とする。1 本も無い絵だけを出す。
 使い方：python3 artseen.py v|l|l2 出力.png 状態 …（出力.png は /tmp に置く。原作の絵なので残さない）"""
import sys, os, json, base64, io, gzip, glob, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify', 'tools']
import numpy as np
from PIL import Image
g, out, sts = sys.argv[1], sys.argv[2], sys.argv[3:]
def key(a): return ((a[..., 0].astype(np.uint32) >> 3) << 10 | (a[..., 1].astype(np.uint32) >> 3) << 5 | a[..., 2] >> 3).astype(np.uint16) * (a[..., 3] > 127) + (a[..., 3] > 127) * np.uint16(32768)
W8 = np.random.default_rng(1).integers(1, 1 << 62, 8, dtype=np.uint64) | np.uint64(1); H = []   # 8 px の並びを 1 つの数にする
hsh = lambda w: (w.astype(np.uint64) * W8).sum(axis=-1, dtype=np.uint64)
for v in json.load(open('assets/original/art.json')).values():
    k = key(np.asarray(Image.open(io.BytesIO(base64.b64decode(v.split(',')[-1]))).convert('RGBA')))
    if k.shape[1] >= 8: w = np.lib.stride_tricks.sliding_window_view(k, 8, axis=1).reshape(-1, 8); H.append(np.unique(hsh(w[(w >> 15).any(axis=1)])))
H = np.unique(np.concatenate(H))
def inArt(r): h = hsh(r[None])[0]; i = np.searchsorted(H, h); return i < len(H) and H[i] == h
def known(a):
    k = key(a); L = []
    for y in range(k.shape[0]):
        for x in range(0, max(1, k.shape[1] - 7), 4):
            r = k[y, x:x + 8]
            if len(r) == 8 and (r >> 15).sum() >= 4 and len(set(r.tolist())) >= 3: L.append((len(set(r.tolist())), y, x))
    if not L: return None
    L.sort(reverse=True); return any(inArt(k[y, x:x + 8]) or inArt(k[y, x:x + 8][::-1]) for _, y, x in L[:: max(1, len(L) // 6)][:6])
seen = {}; N = collections.Counter(); D = 'assets/original/romdata/states/'
if g == 'l2':
    from saturn_emu import Sat
    from leynos2_vdp1 import parse, cmds, tex
    e = Sat(); e.run(2); P = {q.split('/')[-1][:-6]: q for q in glob.glob(D + '**/*.st.gz', recursive=True)}
    def load(st): e.load(gzip.open(P[st]).read())
    def hold(): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
    def pics():
        v1, _, cr = parse(e.save())
        for c in cmds(v1):
            if c['cmd'] <= 2 and c['w'] and c['h'] and any(-20 < x < 340 and -20 < y < 244 for x, y in c['xy']): yield (c['src'], c['w'], c['h'], c['colr'], bytes(v1[c['src'] // 2:c['src'] // 2 + 32])), lambda c=c: tex(v1, cr, dict(c, flip=0)), '%X/%X' % (c['src'], c['colr'])
elif g == 'v':
    from emu import Emu
    from snesgfx import parse2, obj_list, render2
    e = Emu('v')
    def load(st): e.load(open(D + st + '.bin', 'rb').read())
    def hold(): e.data.memory.assign(0x7E14D4, '<u2', 400)
    def pics():
        Q = parse2(e.save())
        for o in obj_list(Q, 3):
            if -16 < o['x'] < 256 and 0 <= o['y'] < 224:
                def im(o=o):
                    a = render2(Q, 3, 0x4000, sel=lambda q: q is o or q == o); return a[max(0, o['y'] + 1):o['y'] + 1 + o['size'], max(0, o['x']):o['x'] + o['size']]
                yield (o['name'], o['size'], o['pal'], bytes(np.asarray(Q['vram'][0x8000 + 32 * (o['name'] & 255):][:32]))), im, '%03X/%d' % (o['name'], o['pal'])
else:
    from leynos_watch import emu, mem, D as DL
    import mdgfx
    e = emu()
    def load(st): e.load(open(DL + st + '.bin', 'rb').read())
    def hold(): e.data.memory.assign(0xFFB044, '|u1', 100)
    def pics():
        Q = mdgfx.parse(e.save()); m = mem(e); pal = [tuple((((int(m[0xF980 + 2 * i]) << 8 | int(m[0xF981 + 2 * i])) >> k) & 7) * 36 for k in (1, 5, 9)) for i in range(64)]
        for s in mdgfx.sprites(Q, True):
            def im(s=s):
                a = np.zeros((s['h'] * 8, s['w'] * 8, 4), np.uint8)
                for cx in range(s['w']):
                    for cy in range(s['h']):
                        t = mdgfx.tile(Q, s['tile'] + cx * s['h'] + cy, True)
                        for y in range(8):
                            for x in range(8):
                                if t[y][x]: a[cy * 8 + y, cx * 8 + x] = (*pal[s['pal'] * 16 + t[y][x]], 255)
                return a
            yield (s['tile'], s['w'], s['h'], s['pal'], bytes(Q['vram'][s['tile'] * 32:s['tile'] * 32 + 32])), im, '%03X/%d' % (s['tile'], s['pal'])
KEYS = {'v': ['RIGHT', 'Y'], 'l': ['RIGHT', 'A'], 'l2': ['RIGHT', 'B']}[g]
import time; t0 = time.time()
for st in sts:
    if time.time() - t0 > 480: print("時間切れ", st); break
    try: load(st)
    except Exception as x: print(st, x); continue
    for f in range(240):
        hold(); e.step(KEYS if f % 40 < 30 else [])
        if f % 8: continue
        for k, im, nm in pics():
            if k not in seen:
                a = np.asarray(im()); seen[k] = [known(a), st, f, nm, a]
            N[k] += 1
bad = sorted([k for k, v in seen.items() if v[0] is False], key=lambda k: -N[k]); print('見た絵', len(seen), '試作にある', sum(v[0] is True for v in seen.values()), '比べられない（単色など）', sum(v[0] is None for v in seen.values()), '無い', len(bad))
c = Image.new('RGB', (1600, 1200), (60, 60, 70)); x = y = h = 0
from PIL import ImageDraw
d = ImageDraw.Draw(c)
for i, k in enumerate(bad):
    v = seen[k]; print(i, v[3], v[4].shape[1::-1], '回数', N[k], v[1], 'f', v[2]); im = Image.fromarray(v[4], 'RGBA'); im = im.resize((im.width * 2, im.height * 2), 0)
    if x + im.width + 4 > 1600: x = 0; y += h + 12; h = 0
    if y < 1180: c.paste(im, (x, y + 10), im); d.text((x, y), str(i), fill=(255, 255, 0)); x += max(im.width, 20) + 4; h = max(h, im.height)
c.save(out)
