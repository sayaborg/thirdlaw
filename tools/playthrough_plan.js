// 通しの確認（計画 2026-12-04 の 1 番）：全部の面を、自動の操縦で最初から動かし、どこまで進むかを記録する
// 使い方：TL_CANVAS=<…/node_modules/canvas> node tools/render_shots.js dist/thirdlaw_dev.html /tmp/shots tools/playthrough_plan.js [面の番号,…]
//   結果は表で出す。/tmp/playthrough.json にも書く。
// 操縦：耐久力を満たしつづける（無敵 G は使わない）、撃ちつづける、右へ進む。進まなくなったら、跳ぶ → 上下 → 左 の順に試す。
//   面が「次へ進んだ」「クリア」「失敗」になるか、上限のフレームで止める。
// これは原作の遊び方ではない。止まった所は「面が壊れている」とは限らない（操縦が下手なだけのこともある）
const fs = require('fs');
module.exports = ({ T, frames, sel, els, key }) => {
  const all = [...els.selStage ? [] : []];
  const LIST = (process.argv[5] || '1,2,3,4,104,105,106,107,108,109,110,111,112,113,114,115,116,117,7,201,202,203,204,205,206,207,208,209,210,211,212,213,214,121,122,123,124,125,126,127').split(',').map(Number);
  const MAXF = +(process.env.PT_MAXF || 12000), out = [];
  for (const v of LIST) {
    const r = { stage: v, end: '上限', frames: 0, err: null, path: [] };
    try {
      sel(v); T.god(false); T.fire(true);   // 無敵（G）は無重力で地形をすり抜けるので使わない。かわりに 10 フレームごとに耐久力を満たす
      const w0 = T.w(), x0 = w0.m.x, y0 = w0.m.y; let best = 0, bestF = 0, mode = 0, f = 0;
      const K = T.keys, set = (k, on) => { if (!!K[k] !== on) key(k, on); };   // キーは押す・離すの出来事で送る（跳ぶのは押した瞬間の出来事で決まるため）
      while (f < MAXF) {
        // 操縦の型：0 右＋時々跳ぶ、1 右＋跳びつづけ（上）、2 右＋下、3 左＋跳ぶ
        const right = mode !== 3;
        set('ArrowRight', right); set('ArrowLeft', !right);
        const jumpOn = mode === 1 ? (f % 90) < 60 : (f % 90) < 40;   // 型 1 は長く押す（噴射で高く上がる）
        set('Space', jumpOn); set('ArrowUp', mode === 1 || (mode === 0 && (f % 240) < 60)); set('ArrowDown', mode === 2);
        frames(10); f += 10; { const mm = T.w().m; if (!isFinite(mm.hp) || !isFinite(mm.hpMax)) r.nan = 1; r.hpMax = mm.hpMax; if (mm.hp < mm.hpMax) r.dmg = (r.dmg || 0) + (mm.hpMax - Math.max(0, mm.hp)); if (mm.hp <= 0) r.dead10 = (r.dead10 || 0) + 1; else mm.hp = mm.hpMax; }   /* 試作 189：受けた傷の合計と、10 フレームのあいだに耐久力が尽きた回数を数える（尽きたら面の決まりどおり始めからになる） */
        if (f % 30) continue;
        if (process.env.PT_KILL) { const ww = T.w(); const foe = e => e.hp > 0 && !e.ally && !e.inv && !/escort|ally|convoy|deck/i.test(e.type || ''); for (const e of (ww.enemies || [])) if (foe(e)) e.hp = 0; if (ww.vs && ww.vs.act) for (const e of ww.vs.act) if (foe(e)) e.hp = 0; }   // 味方・壊れない物は倒さない   // PT_KILL=1：敵を全部倒しながら進める（面の進行の決まりが動くかだけを見る）
        const w = T.w(), st = T.stage();
        if (st !== v) { r.end = '次へ（' + st + '）'; break; }
        if (w.ls && r.ls0 == null) r.ls0 = w.ls.name; if (w.ls && w.ls.name !== r.ls0) { r.end = '次へ（レイノスの ' + w.ls.name + '）'; break; }   // レイノスは面の中で次の場面へ移る（番号は変わらない）
        const m = w.m, d = Math.hypot(m.x - x0, m.y - y0);
        if (d > best + 2 * 0.14 * 11 / 11) { best = d; bestF = f; }
        if (f % 600 === 0) r.path.push([f, Math.round(m.x / 0.14), Math.round(m.y / 0.14)]);
        const clr = (w.s1 && w.s1.clear) || (w.s2 && w.s2.clear) || (w.s3 && w.s3.clear) || (w.l1 && w.l1.clear) || (w.ls && w.ls.clear) || (w.vs && w.vs.result === 'win');
        const lost = (w.s1 && w.s1.lost) || (w.l1 && w.l1.lost) || (w.ls && w.ls.lost) || (w.vs && w.vs.result === 'fail');
        if (clr) { r.end = 'クリア'; break; }
        if (lost) { r.end = '失敗'; break; }
        if (f - bestF >= 900) { mode = (mode + 1) % 4; bestF = f; r.stuck = (r.stuck || 0) + 1; }   // 進まなくなったら操縦の型を変える（止めずに上限まで動かす。場面によっては、敵を倒すまで進めない・時間で進むものがあるため）
        if (!isFinite(m.x) || !isFinite(m.y)) { r.end = '位置が数でない'; break; }
      }
      const w = T.w(); r.frames = f; r.best = Math.round(best / 0.14); r.at = [Math.round(w.m.x / 0.14), Math.round(w.m.y / 0.14)];
      r.status = w.vs && w.vs.status ? '' : '';
      r.msg = (w.vs && w.vs.msg) || (w.ls && w.ls.msg) || ''; r.hud = String((els.hMode && els.hMode.textContent) || '').slice(0, 80);
    } catch (e) { r.end = '例外'; r.err = String(e && e.stack || e).split('\n').slice(0, 3).join(' / '); }
    for (const k of ['ArrowRight', 'ArrowLeft', 'Space', 'ArrowUp', 'ArrowDown']) if (T.keys[k]) key(k, false);
    out.push(r);
    console.log([r.stage, r.end, 'f=' + r.frames, '最も遠く ' + r.best + ' px', '今 ' + JSON.stringify(r.at), '行きづまり ' + (r.stuck || 0), '傷 ' + Math.round(r.dmg || 0) + '／耐久 ' + Math.round(r.hpMax || 0) + (r.dead10 ? '（尽きた ' + r.dead10 + ' 回）' : '') + (r.nan ? '（耐久力が数でない）' : ''), r.hud, r.err || ''].join('  '));
  }
  fs.writeFileSync('/tmp/playthrough.json', JSON.stringify(out, null, 1));
};
