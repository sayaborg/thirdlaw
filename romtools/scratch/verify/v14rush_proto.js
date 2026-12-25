// node romtools/scratch/verify/v14rush_proto.js [比較するリポジトリ] [--jump]
// v14rush.py と同じく突進中の 15 f ごとの変位を出す。--jump で自機が跳び続ける場合も調べる。
const path = require('node:path');
const args = process.argv.slice(2);
const root = path.resolve(args.find(a => a !== '--jump') || path.join(__dirname, '../../..'));
const { play, frame } = require(path.join(root, 'tests/world.js'));
const S = require(path.join(root, 'src/sim.js')), px = S.gameUnits('v').px;

function run(mode, frames) {
  const w = play('v:14', { enter: false }), ace = w.st.ace;
  w.ghost = true;
  const runs = [];
  let dash, down = false, falls = 0, downFrames = 0;
  for (let f = 0; f < frames; f++) {
    w.m.hp = w.m.hpMax;
    const jump = mode === '跳ぶ' && f % 97 < 40;
    frame(w, { mx: mode === '動く' ? (f % 360 < 180 ? -1 : 1) : 0, jump, jumpPressed: jump && f % 97 === 0 });
    if (ace.hp <= 0) break;
    const body = ace.w?.m;
    if (!body) continue;
    const fallen = !!(body.fallen || body.getup);
    if (fallen && !down) falls++;
    if (fallen) downFrames++;
    down = fallen;
    if (ace.dashT > 0) {
      dash ??= { x: ace.x, start: f, max: 0, distance: [] };
      dash.last = ace.x;
      dash.max = Math.max(dash.max, Math.abs(body.vx) / (px * 60));
      if ((f - dash.start) % 15 === 14) dash.distance.push(Math.round(Math.abs(ace.x - dash.x) / px));
    } else if (dash) {
      runs.push((f - dash.start) + 'f ' + Math.round((dash.last - dash.x) / px) + 'px 最高' +
        dash.max.toFixed(2) + ' [' + dash.distance.slice(0, 4) + ']');
      dash = null;
    }
  }
  console.log(path.basename(root), mode, '転倒', falls, '回', downFrames, 'f', runs.join(' | '));
}

run('止まる', 3600);
run('動く', 3600);
if (args.includes('--jump')) run('跳ぶ', 3200);
