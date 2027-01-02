#!/usr/bin/env python3
"""遊べる HTML と、それが読む絵の束（dist/art/。src/pics.js）・音・動画を作る。
  python3 tools/build.py               -> dist/thirdlaw_dev.html（原作の絵。assets/original/art.json）
  python3 tools/build.py --placeholder -> dist/thirdlaw.html（仮の絵。assets/placeholder/art.json）
assets/original/ がなければ、仮の絵で作る。
"""
import base64, hashlib, json, os, re, shutil, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def rd(p): return open(os.path.join(root, p), encoding='utf-8').read()
local_art = os.path.join(root, 'assets', 'original', 'art.json')
placeholder = os.path.join(root, 'assets', 'placeholder', 'art.json')
use_local = os.path.exists(local_art) and '--placeholder' not in sys.argv
art_path = local_art if use_local else placeholder
name = 'thirdlaw_dev.html' if use_local else 'thirdlaw.html'
page = rd('src/page.html')
VER = 1318
assert page.count('/*VER*/') == 2; page = page.replace('/*VER*/', str(VER))
for key in ('/*ART*/', '/*SIM*/', '/*STAGE*/'):
    assert page.count(key) == 1, key
def stage_data():   # 面の中身（読み口は src/data.js）。原作の物が先、無ければこのリポジトリの物。どちらにも無い面は選べない
    out = []
    for f in ('stage1data', 'stage2data', 'stage3data', 'vscenes', 'leynos1data', 'leynosdata', 'gunhazarddata', 'gunhazardbrain'):
        for d in (('original', 'placeholder') if use_local else ('placeholder',)):
            p = os.path.join(root, 'assets', d, f + '.js')
            if os.path.exists(p): out.append(open(p, encoding='utf-8').read()); break
    return out
meta = os.path.join(root, 'assets', 'original' if use_local else 'placeholder', 'artmeta.js')   # 絵の大きさ・基準点・コマ数
lytext = os.path.join(root, 'assets', 'original', 'text', 'leynos_dialog.json')   # レイノスの通信の文（原作の文。原作の絵の版だけに入れる）
lytx = 'const LYTEXT = ' + (open(lytext, encoding='utf-8').read() if use_local and os.path.exists(lytext) else 'null') + ';'
ghtext = os.path.join(root, 'assets', 'original', 'text', 'gunhazard_dialog.json')   # ガンハザードの会話の文と話し手（原作の文。原作の絵の版だけに入れる）
ghtx = 'const GHTEXT = ' + (open(ghtext, encoding='utf-8').read() if use_local and os.path.exists(ghtext) else 'null') + ';'
l2talks = os.path.join(root, 'assets', 'original', 'text', 'leynos2_talk.json')   # レイノス2 の会話の文と話し手（原作の文。原作の絵の版だけに入れる。romtools/leynos2_faces.py）
l2tx = 'const L2TALKS = ' + (open(l2talks, encoding='utf-8').read() if use_local and os.path.exists(l2talks) else 'null') + ';'
vktext = os.path.join(root, 'assets', 'original', 'text', 'valken_dialog_85.tsv')   # ヴァルケンの会話の文（原作の文。原作の絵の版だけに入れる。解析 20・46）
def vk_pages():   # 1 行＝1 つの会話。［顔 nn］で話す人が替わるところを頁の区切りに（face：その番号）、／を改行にする
    out = {}
    for ln in open(vktext, encoding='utf-8'):
        if not ln.startswith('$85:'): continue
        a, s = ln.rstrip('\n').split('\t', 1); pg = re.split(r'［顔 ([^］]*)］', s)
        out[a[4:]] = [{'text': t, **({'face': f.lower()} if f else {})} for f, t in zip([None] + pg[1::2], (q.replace('／', ' ').strip() for q in pg[0::2])) if t]
    return out
vknt = os.path.join(root, 'assets', 'original', 'text', 'valken_notes.json')   # ヴァルケンの計器の下を流れる文（原作の文。romtools/valken_notes.py）
vknx = 'const VKNOTE = ' + (open(vknt, encoding='utf-8').read() if use_local and os.path.exists(vknt) else 'null') + ';'
vktx = "const VKTEXT = " + (json.dumps(vk_pages(), ensure_ascii=False) if use_local and os.path.exists(vktext) else 'null') + ';'
vkdl = os.path.join(root, 'assets', 'original', 'romdata', 'valken', 'dlg_lists.json')   # ヴァルケンの場面ごとの会話の表（解析 47。ステージ1〜3 の別の作りで使う）
vkdx = 'const VKDLG = ' + (open(vkdl, encoding='utf-8').read() if use_local and os.path.exists(vkdl) else 'null') + ';'
sdirs = [os.path.join(root, 'assets', 'original', 'sound', g) for g in ('valken', 'leynos', 'leynos2', 'gunhazard', 'se')]; bsrc = {f[:-4]: os.path.join(d, f) for d in sdirs if use_local and os.path.isdir(d) for f in os.listdir(d) if f.endswith('.mp3')}; bgm = sorted(bsrc)
bgmx = 'const BGMLIST = ' + (json.dumps(bgm) if bgm else 'null') + ';'
lpf = os.path.join(root, 'assets', 'original', 'sound', 'loops.json')
bgmx += 'const BGMLOOP = ' + (open(lpf).read() if bgm and os.path.exists(lpf) else 'null') + ';'   # くり返しの切れ目（秒。始め・終わり）
mdir = os.path.join(root, 'assets', 'original', 'movie'); films = sorted(f[:-4] for f in os.listdir(mdir) if f.endswith('.mp4')) if use_local and os.path.isdir(mdir) else []
bgmx += 'const FILMS = ' + json.dumps(films) + ';'   # 結末の動画の名前（romtools/movies.py。dist/movie/ に写す）
stage = '\n'.join([bgmx, lytx, ghtx, l2tx, vktx, vkdx, vknx, *stage_data(), *(rd('src/' + f + '.js') for f in ('pics', 'data', 'talk', 'note', 'cam', 'field', 'ride', 'pilot', 'wing', 'sight', 'vmove', 'ship', 'stage1', 'stage2', 'stage3', 'stage1boss', 'leynos1', 'vscene', 'l2scene', 'tow', 'orbit', 'vnight', 'l2fall', 'ldrift', 'veye', 'lquiet', 'l2fire', 'sortie', 'lguns', 'vfuel', 'vrear', 'vbreak', 'vlamp', 'vstep', 'vheat', 'vmoon', 'lsupply', 'lexodus', 'llamp', 'lbear', 'l2plate', 'vdrift', 'lreply', 'l2call', 'vmarch', 'lcatch', 'l2bed', 'l2mortar', 'vtoss', 'l2rope', 'lscale', 'vecho', 'l2voice', 'l2smoke', 'lstack', 'lspin', 'llag', 'lshell', 'vsnow', 'l2chute', 'vspin', 'l2mast', 'lrail', 'lvent', 'vswing', 'l2lamp', 'vdecoy', 'lpower', 'vnoise', 'lstrip', 'l2crowd', 'vsun', 'lmine', 'l2last', 'lcave', 'vdig', 'l2crate', 'lseal', 'l2gate', 'vferry', 'vfuze', 'larc', 'vnet', 'lwire', 'l2salvo', 'vpass', 'lswell', 'l2snow', 'vsand', 'lglass', 'l2bomb', 'vsling', 'lsync', 'l2feet', 'vrelay', 'lcrane', 'l2trench', 'vsleep', 'lkite', 'l2count', 'vleak', 'lgas', 'l2gap', 'vbridge', 'lbolt', 'l2flash', 'vsettle', 'lnose', 'l2grass', 'vblow', 'lsmoke', 'l2drop', 'vcurtain', 'ldose', 'l2flare', 'vdive', 'lbeam', 'l2photo', 'vskip', 'lcharge', 'l2span', 'vweigh', 'lspot', 'l2lane', 'vstrobe', 'lskin', 'l2form', 'vgyro', 'lload', 'l2rock', 'vlower', 'lweld', 'l2lift', 'ventry', 'lplate', 'l2loose', 'vfence', 'lpin', 'l2freeze', 'vstage', 'lfog', 'l2hatch', 'vhop', 'lice', 'l2spall', 'vrefr', 'lgrit', 'l2march', 'veddy', 'lnotch', 'l2skim', 'vspark', 'llock', 'l2lean', 'vwake', 'lshade', 'l2cool', 'vfloat', 'lroast', 'l2pile', 'vhush', 'lburst', 'l2tread', 'vfoam', 'lunseen', 'l2pane', 'vchill', 'lstale', 'l2camp', 'vmirage', 'linert', 'l2shell', 'vcrush', 'lstride', 'l2thaw', 'vblast', 'lcrack', 'l2cais', 'vwire', 'lflock', 'l2mire', 'vfocus', 'ldark', 'l2chain', 'vknock', 'lwheel', 'l2core', 'vcurve', 'lsail', 'l2blood', 'vcipher', 'lpapi', 'l2deice', 'vcat', 'lfall', 'l2stack', 'vdawn', 'llid', 'l2alum', 'vtube', 'ltether', 'l2wells', 'vgauge', 'lparity', 'l2truss', 'vpool', 'lscan', 'l2shunt', 'vroller', 'lblob', 'l2rivet', 'vluge', 'lbilli', 'l2oar', 'vroof', 'lvault', 'l2tug', 'vjet', 'lsole', 'l2tread2', 'vchimney', 'lzip', 'l2ladder', 'vquant', 'lduct', 'l2bowl', 'vsway', 'lkick', 'l2barrel', 'vbound', 'lsweep', 'l2brace', 'l2triage', 'l2snipe', 'l2haul', 'l2back', 'leynos', 'brain', 'gunhazard', 'ghcut', 'ghbase', 'ghradar', 'ghgate', 'ghfoot', 'ghpair', 'ghlevel', 'ghtrace', 'ghfloat', 'ghfire', 'ghcheck', 'ghtide', 'ghice', 'ghlock', 'ghwire', 'ghping', 'ghload', 'ghfuel', 'ghflock', 'ghpulley', 'ghswap', 'ghwind', 'ghroad', 'ghsway', 'ghtrim', 'ghrelay', 'ghferry', 'ghkedge', 'ghbrake', 'ghcouple', 'ghsnow', 'ghballoon', 'ghberg', 'ghlevee', 'ghvalve', 'ghoil', 'ghsiphon', 'ghsalt', 'ghsoar', 'ghslip', 'ghgrid', 'ghgrain', 'ghshock', 'ghspill', 'ghword', 'ghwrap', 'ghash', 'ghdeco', 'ghmagnet', 'ghwell', 'ghboil', 'ghbend', 'ghclay', 'ghchart', 'ghtyre', 'ghford', 'ghswing', 'ghherd', 'ghrotor', 'ghlogs', 'ghsearch', 'ghlines', 'ghball', 'ghplank', 'ghfloe', 'ghpipe', 'ghunder', 'ghhike', 'ghstilt', 'game', 'story', 'order')),
                   open(meta, encoding='utf-8').read() if os.path.exists(meta) else 'const ARTMETA = {};'])
# 絵の束（読み口は src/pics.js）：景色の絵は、1 つの景色の仲間（手前の層 pri_・窓 pane_・灯 lamp_・コマ run_・色違い skin_・区域 z・升目 t）ごとに 1 束、ほかは全部 common
SCENERY = re.compile(r'(?:bg1|s2bg|s3(?:in|out)Bg1|vs\d\d|lyfg_|ghfg_|far_)')
def art_packs(art):
    packs = {}
    for k in art:
        base = re.sub(r'^(?:skin_[a-z0-9]+_|pri_|pane_|lamp\d+_|run_)+', '', k)
        scene = re.match(r'vs\d\d', base)   # vs22t3_0・vs25z1・vs10_2 は、地図 vs22・vs25・vs10 の仲間
        packs.setdefault((scene[0] if scene else base) if SCENERY.match(base) else 'common', []).append(k)
    return packs
def pack_bytes(art, names):
    head, body = {}, b''
    for k in names:
        kind, data = art[k].split(',', 1); assert kind == 'data:image/png;base64', k
        b = base64.b64decode(data); head[k] = [len(body), len(b)]; body += b
    h = json.dumps(head, separators=(',', ':')).encode(); return len(h).to_bytes(4, 'little') + h + body
art = json.load(open(art_path, encoding='utf-8')); art_dir = 'art' if use_local else 'art_placeholder'
packs = art_packs(art); files = {k: pack_bytes(art, v) for k, v in packs.items()}
art_list = json.dumps({'dir': art_dir, 'packs': {k: {'v': hashlib.sha256(files[k]).hexdigest()[:10], 'pics': v} for k, v in packs.items()}}, separators=(',', ':'))
out = page.replace('/*ART*/', art_list).replace('/*SIM*/', rd('src/sim.js')).replace('/*STAGE*/', stage)
os.makedirs(os.path.join(root, 'dist'), exist_ok=True)
dst = os.path.join(root, 'dist', name)
open(dst, 'w', encoding='utf-8').write(out)
def fresh(sub): d = os.path.join(root, 'dist', sub); shutil.rmtree(d, ignore_errors=True); os.makedirs(d); return d
def mirror(sub, src):   # dist/sub の中身を src（ファイル名 → 元の道）とちょうど同じにする。前の build が置いた、もう使わない名前のファイルは消す（dist は作り直せる物だけ）
    d = fresh(sub)
    for f, p in src.items(): shutil.copyfile(p, os.path.join(d, f))
    print(len(src), '個を dist/' + sub + '/ に写した')
d = fresh(art_dir)
for k, b in files.items(): open(os.path.join(d, k + '.bin'), 'wb').write(b)
print(len(files), '束の絵を dist/' + art_dir + '/ に書いた')
if use_local:   # 仮の絵の版は音も動画も持たない
    shutil.copyfile(os.path.join(root, "pages", "index.html"), os.path.join(root, "dist", "index.html"))
    mirror('sound', {b + '.mp3': bsrc[b] for b in bgm})
    mirror('movie', {f + '.mp4': os.path.join(mdir, f + '.mp4') for f in films})
print('wrote', dst, len(out), 'bytes')
