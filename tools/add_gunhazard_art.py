#!/usr/bin/env python3
"""ガンハザードの自機 5 機と弾の絵（romtools/gunhazard_art.py が作った部品）を、画面で動かす部品に分けて assets/original/art.json に足す。
脚は大腿・すね・足に、腕は肩から肘（armA）と肘から先・武器（armB）に分ける。関節は src/sim.js の表 GHBODY（物理の寸法・画面の置き方と同じ元）。
面の絵（romtools/gunhazard_map.py・gunhazard_stage.py が作った物）は、地図 ghfg_<面>・奥の景色 far_gh<面>。色の組の替わる面は、替わった後の絵を skin_gh<組>_<名前> で入れる（page.html の skinOf）。
  名前：gh<番号> ＋ torso・thighn・shinn・footn・thighf・shinf・footf・armA・armB、弾 vx_shot_gh…
使い方: python3 tools/add_gunhazard_art.py"""
import glob, json, os, subprocess
from PIL import Image
from pics import cut_leg, uri
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); D = os.path.join(ROOT, 'assets/original/sprites/gunhazard/')
<<<<<<< HEAD
NAMES = {'ghvul': '_rot', 'ghsg': '', 'ghla': '_in', 'ghnap': '', 'ghmis': '_rot', 'ghbaz': '_rot', 'ghlob': '', 'ghup': '', 'ghpuff': '', 'ghbnc': '', 'ghbnt': '', 'ghmina': '', 'ghminb': '', 'ghflam': '', 'ghseek': '_car', 'ghfire': '', 'ghhit': '', 'ghmuz': '', 'ghcase': '', 'ghvan': '', 'ghleros': '', 'gharc': '', 'ghfoe': '', 'ghcar': '', 'ghshd': '', 'ghman': '', 'ghal': '', 'ghbren': '', 'ghdoor': '', 'ghlie': '', 'ghpres': '', 'ghgi': '', 'ghcap': '', 'ghgun': '_dir', 'ghbig': '', 'ghhop': '', 'ghlow': '', 'ghkeg': '', 'ghcrate': '', 'ghbox': '', 'ghcan': '', 'ghitem': '', 'ghray': '', 'ghshell': '', 'ghnade': '', 'ghship': '', 'ghraid': '', 'ghrand': '', 'ghvil': '', 'ghpod': '', 'ghgas': '', 'ghgru': '', 'ghgru2': '', 'ghldr': '', 'ghpor': '', 'ghrain': '', 'ghbike': '', 'ghmort': '', 'ghmine': '', 'ghcard': '', 'ghcsh': '', 'ghbit': '_rot', 'ghtad': '', 'ghquad': '', 'ghgren': '', 'ghtank': '', 'ghdisc': '', 'ghtmin': '', 'ghcore': '', 'ghroot': '', 'ghhov': '', 'ghhov2': '', 'ghgen': '', 'ghsnow': '', 'ghbomb': '_rot'}   # 絵の名前の終わり（page.html の shotPic・beamPut）：_rot は進む向きへ回す、_in は光の線
=======
NAMES = {'ghvul': '_rot', 'ghsg': '', 'ghla': '_in', 'ghnap': '', 'ghmis': '_rot', 'ghbaz': '_rot', 'ghring': '', 'ghlob': '', 'ghup': '', 'ghpuff': '', 'ghbnc': '', 'ghbnt': '', 'ghmina': '', 'ghminb': '', 'ghflam': '', 'ghseek': '_car', 'ghfire': '', 'ghglow': '', 'ghgrit': '', 'ghflash': '', 'ghspark': '', 'ghmuz': '', 'ghcase': '', 'ghvan': '', 'ghleros': '', 'gharc': '', 'ghfoe': '', 'ghcar': '', 'ghshd': '', 'ghman': '', 'ghfell': '', 'ghpop': '', 'ghspk': '', 'ghal': '', 'ghbren': '', 'ghdoor': '', 'ghlie': '', 'ghpres': '', 'ghgi': '', 'ghcap': '', 'ghgun': '_dir', 'ghbig': '', 'ghhop': '', 'ghlow': '', 'ghkeg': '', 'ghcrate': '', 'ghbox': '', 'ghcan': '', 'ghitem': '', 'ghray': '', 'ghshell': '', 'ghnade': '', 'ghship': '', 'ghraid': '', 'ghrand': '', 'ghvil': '', 'ghpod': '', 'ghgas': '', 'ghgru': '', 'ghgru2': '', 'ghldr': '', 'ghpor': '', 'ghrain': '', 'ghbike': '', 'ghmort': '', 'ghmine': '', 'ghcard': '', 'ghcsh': '', 'ghbit': '_rot', 'ghtad': '', 'ghquad': '', 'ghgren': '', 'ghtank': '', 'ghdisc': '', 'ghtmin': '', 'ghcore': '', 'ghhov': '', 'ghhov2': '', 'ghgen': '', 'ghsnow': '', 'ghbomb': '_rot'}   # 絵の名前の終わり（page.html の shotPic・beamPut）：_rot は進む向きへ回す、_in は光の線
>>>>>>> origin/stage2-zero-g
if __name__ == '__main__':
    body = json.loads(subprocess.check_output(['node', '-p', 'JSON.stringify(require("./src/sim.js").GHBODY)'], cwd=ROOT))
    path = os.path.join(ROOT, 'assets/original/art.json'); art = {k: v for k, v in json.load(open(path)).items() if not k.startswith(('gh', 'vx_shot_gh', 'far_gh', 'skin_gh'))}; n0 = len(art)
    op = lambda name: Image.open(D + name + '.png').convert('RGBA')
    for n, Q in body.items():
        hip, knee, ank, top = Q['leg'][:4]; elb, cut = Q['arm'][1], Q['arm'][3]; art['gh%storso' % n] = uri(op('g%s_torso' % n))
        for s in 'nf':
            for k, im in zip(('thigh', 'shin', 'foot'), cut_leg(op('g%s_leg%s' % (n, s)), {'hip': hip, 'knee': knee, 'ank': ank, 'footTop': top})): art['gh%s%s%s' % (n, k, s)] = uri(im)
        for size in 'sl': art['gh%sguard%s' % (n, size)] = uri(op('g%s_guard%s' % (n, size)))
        art['gh%spunch' % n] = uri(op('g%s_punch' % n))
        arm = op('g%s_arm' % n); A, B = (Image.new('RGBA', arm.size) for _ in range(2))
        for y in range(arm.height):
            for x in range(arm.width): (B if y >= elb[1] - 2 or x >= cut and y >= elb[1] - 5 else A).putpixel((x, y), arm.getpixel((x, y)))
        art['gh%sarmA' % n], art['gh%sarmB' % n] = uri(A), uri(B)
    for f in sorted(glob.glob(D + 'gh*.png')):
        name = os.path.basename(f)[:-4]; end = NAMES[name.rstrip('12345')]
        for e in ('_in', '_loop') if end == '_in' else (end,): art['vx_shot_' + name + e] = uri(op(name))
    for f in sorted(glob.glob(os.path.join(ROOT, 'assets/original/bg/gh_*.png'))):
        stage, *way = os.path.basename(f)[3:-4].split('_'); far = 'far' in way; skin = [q for q in way if q != 'far']
        art[('skin_gh%s_' % skin[0] if skin else '') + ('far_gh' if far else 'ghfg_') + stage] = uri(Image.open(f).convert('RGBA'))
    json.dump(art, open(path, 'w')); print('入れた絵', len(art) - n0)
