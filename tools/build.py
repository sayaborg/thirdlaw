#!/usr/bin/env python3
"""遊べる 1 個の HTML を作る。
  python3 tools/build.py               -> dist/thirdlaw_dev.html（原作の絵。assets/original/art.json）
  python3 tools/build.py --placeholder -> dist/thirdlaw.html（仮の絵。assets/placeholder/art.json）
assets/original/ がなければ、仮の絵で作る。
"""
import os, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def rd(p): return open(os.path.join(root, p), encoding='utf-8').read()
local_art = os.path.join(root, 'assets', 'original', 'art.json')
placeholder = os.path.join(root, 'assets', 'placeholder', 'art.json')
use_local = os.path.exists(local_art) and '--placeholder' not in sys.argv
art_path = local_art if use_local else placeholder
name = 'thirdlaw_dev.html' if use_local else 'thirdlaw.html'
page = rd('src/page.html')
import re as _re0
VER = max(int(n) for n in _re0.findall(r'^- \*\*試作 (\d+)', rd('docs/STATUS.md'), _re0.M))   # 試作の番号の出どころは docs/STATUS.md の記録だけ（いちばん新しい項）。〔試作 343〕前は page.html に手で書いていて、316 のまま 342 まで進んだ
assert page.count('/*VER*/') == 2; page = page.replace('/*VER*/', str(VER))
for key in ('/*ART*/', '/*SIM*/', '/*STAGE*/'):
    assert page.count(key) == 1, key
def stage_data():   # 面の中身（読み口は src/data.js）。原作の物が先、無ければこのリポジトリの物。どちらにも無い面は選べない
    out = []
    for f in ('stage1data', 'stage2data', 'stage3data', 'vscenes', 'leynos1data', 'leynosdata'):
        for d in (('original', 'placeholder') if use_local else ('placeholder',)):
            p = os.path.join(root, 'assets', d, f + '.js')
            if os.path.exists(p): out.append(open(p, encoding='utf-8').read()); break
    return out
meta = os.path.join(root, 'assets', 'original' if use_local else 'placeholder', 'artmeta.js')   # 絵の大きさ・基準点・コマ数
lytext = os.path.join(root, 'assets', 'original', 'text', 'leynos_dialog.json')   # レイノスの通信の文（原作の文。原作の絵の版だけに入れる）
lytx = 'const LYTEXT = ' + (open(lytext, encoding='utf-8').read() if use_local and os.path.exists(lytext) else 'null') + ';'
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
sdirs = [os.path.join(root, 'assets', 'original', 'sound', g) for g in ('valken', 'leynos', 'leynos2', 'se')]; bsrc = {f[:-4]: os.path.join(d, f) for d in sdirs if use_local and os.path.isdir(d) for f in os.listdir(d) if f.endswith('.mp3')}; bgm = sorted(bsrc)
bgmx = 'const BGMLIST = ' + (_json.dumps(bgm) if bgm else 'null') + ';'
lpf = os.path.join(root, 'assets', 'original', 'sound', 'loops.json')
bgmx += 'const BGMLOOP = ' + (open(lpf).read() if bgm and os.path.exists(lpf) else 'null') + ';'   # くり返しの切れ目（秒。始め・終わり）   # 音楽の名前の一覧（原作の音。dist/sound/ に写す。リポジトリの dist は入れない）
mdir = os.path.join(root, 'assets', 'original', 'movie'); films = sorted(f[:-4] for f in os.listdir(mdir) if f.endswith('.mp4')) if use_local and os.path.isdir(mdir) else []
bgmx += 'const FILMS = ' + _json.dumps(films) + ';'   # 結末の動画の名前（romtools/ending_movie.py。dist/movie/ に写す）
stage = '\n'.join([bgmx, lytx, l2tx, vktx, vkdx, vknx, *stage_data(), *(rd('src/' + f + '.js') for f in ('data', 'talk', 'note', 'cam', 'field', 'vmove', 'ship', 'stage1', 'stage2', 'stage3', 'stage1boss', 'leynos1', 'vscene', 'l2scene', 'leynos', 'game')),
                   open(meta, encoding='utf-8').read() if os.path.exists(meta) else 'const ARTMETA = {};'])
out = page.replace('/*ART*/', open(art_path, encoding='utf-8').read()).replace('/*SIM*/', rd('src/sim.js')).replace('/*STAGE*/', stage)
os.makedirs(os.path.join(root, 'dist'), exist_ok=True)
dst = os.path.join(root, 'dist', name)
open(dst, 'w', encoding='utf-8').write(out)
if bgm:
    import shutil; os.makedirs(os.path.join(root, 'dist', 'sound'), exist_ok=True)
    for b in bgm: shutil.copyfile(bsrc[b], os.path.join(root, 'dist', 'sound', b + '.mp3'))
    print('音楽', len(bgm), '曲を dist/sound/ に写した')
if films:
    import shutil; os.makedirs(os.path.join(root, 'dist', 'movie'), exist_ok=True)
    for f in films: shutil.copyfile(os.path.join(mdir, f + '.mp4'), os.path.join(root, 'dist', 'movie', f + '.mp4'))
    print('動画', len(films), '本を dist/movie/ に写した')
print('wrote', dst, len(out), 'bytes')
