#!/usr/bin/env python3
"""遊べる 1 個の HTML を作る。
  python3 tools/build.py               -> dist/thirdlaw_dev.html（原作の絵。assets/original/art.json）
  python3 tools/build.py --placeholder -> dist/thirdlaw.html（仮の絵。assets/placeholder/art.json）
assets/original/ がなければ、仮の絵で作る。
"""
import os, shutil, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def rd(p): return open(os.path.join(root, p), encoding='utf-8').read()
local_art = os.path.join(root, 'assets', 'original', 'art.json')
placeholder = os.path.join(root, 'assets', 'placeholder', 'art.json')
use_local = os.path.exists(local_art) and '--placeholder' not in sys.argv
art_path = local_art if use_local else placeholder
name = 'thirdlaw_dev.html' if use_local else 'thirdlaw.html'
page = rd('src/page.html')
VER = 1035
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
    import re as _re; out = {}
    for ln in open(vktext, encoding='utf-8'):
        if not ln.startswith('$85:'): continue
        a, s = ln.rstrip('\n').split('\t', 1); pg = _re.split(r'［顔 ([^］]*)］', s)
        out[a[4:]] = [{'text': t, **({'face': f.lower()} if f else {})} for f, t in zip([None] + pg[1::2], (q.replace('／', ' ').strip() for q in pg[0::2])) if t]
    return out
import json as _json
vknt = os.path.join(root, 'assets', 'original', 'text', 'valken_notes.json')   # ヴァルケンの計器の下を流れる文（原作の文。romtools/valken_notes.py）
vknx = 'const VKNOTE = ' + (open(vknt, encoding='utf-8').read() if use_local and os.path.exists(vknt) else 'null') + ';'
vktx = "const VKTEXT = " + (_json.dumps(vk_pages(), ensure_ascii=False) if use_local and os.path.exists(vktext) else 'null') + ';'
vkdl = os.path.join(root, 'assets', 'original', 'romdata', 'valken', 'dlg_lists.json')   # ヴァルケンの場面ごとの会話の表（解析 47。ステージ1〜3 の別の作りで使う）
vkdx = 'const VKDLG = ' + (open(vkdl, encoding='utf-8').read() if use_local and os.path.exists(vkdl) else 'null') + ';'
sdirs = [os.path.join(root, 'assets', 'original', 'sound', g) for g in ('valken', 'leynos', 'leynos2', 'gunhazard', 'se')]; bsrc = {f[:-4]: os.path.join(d, f) for d in sdirs if use_local and os.path.isdir(d) for f in os.listdir(d) if f.endswith('.mp3')}; bgm = sorted(bsrc)
bgmx = 'const BGMLIST = ' + (_json.dumps(bgm) if bgm else 'null') + ';'
lpf = os.path.join(root, 'assets', 'original', 'sound', 'loops.json')
bgmx += 'const BGMLOOP = ' + (open(lpf).read() if bgm and os.path.exists(lpf) else 'null') + ';'   # くり返しの切れ目（秒。始め・終わり）
mdir = os.path.join(root, 'assets', 'original', 'movie'); films = sorted(f[:-4] for f in os.listdir(mdir) if f.endswith('.mp4')) if use_local and os.path.isdir(mdir) else []
bgmx += 'const FILMS = ' + _json.dumps(films) + ';'   # 結末の動画の名前（romtools/movies.py。dist/movie/ に写す）
stage = '\n'.join([bgmx, lytx, ghtx, l2tx, vktx, vkdx, vknx, *stage_data(), *(rd('src/' + f + '.js') for f in ('data', 'talk', 'note', 'cam', 'field', 'ride', 'pilot', 'wing', 'sight', 'vmove', 'ship', 'stage1', 'stage2', 'stage3', 'stage1boss', 'leynos1', 'vscene', 'l2scene', 'tow', 'orbit', 'vnight', 'l2fall', 'ldrift', 'veye', 'lquiet', 'l2fire', 'leynos', 'brain', 'gunhazard', 'ghcut', 'game', 'story', 'order')),
                   open(meta, encoding='utf-8').read() if os.path.exists(meta) else 'const ARTMETA = {};'])
out = page.replace('/*ART*/', open(art_path, encoding='utf-8').read()).replace('/*SIM*/', rd('src/sim.js')).replace('/*STAGE*/', stage)
os.makedirs(os.path.join(root, 'dist'), exist_ok=True)
dst = os.path.join(root, 'dist', name)
open(dst, 'w', encoding='utf-8').write(out)
def mirror(sub, src):   # dist/sub の中身を src（ファイル名 → 元の道）とちょうど同じにする。前の build が置いた、もう使わない名前のファイルは消す（dist は作り直せる物だけ）
    d = os.path.join(root, 'dist', sub); shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d)
    for f, p in src.items(): shutil.copyfile(p, os.path.join(d, f))
    print(len(src), '個を dist/' + sub + '/ に写した')
if use_local:   # 仮の絵の版は音も動画も持たない
    shutil.copyfile(os.path.join(root, "pages", "index.html"), os.path.join(root, "dist", "index.html"))
    mirror('sound', {b + '.mp3': bsrc[b] for b in bgm})
    mirror('movie', {f + '.mp4': os.path.join(mdir, f + '.mp4') for f in films})
print('wrote', dst, len(out), 'bytes')
