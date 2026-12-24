// 試作：場面 14・15 の壁の炎と破片（検証 605 章）。使い方：node romtools/scratch/verify/vwallfire_proto.js
const {play,frame}=require('../../../tests/world.js');
for(const id of ['v:14','v:15']){const w=play(id),s=w.st,on=new Map();for(let f=0;f<120;f++){frame(w,{});const L=w.loose.filter(o=>/vnaptail|v15frag/.test(o.pic));for(const o of L){if(!on.has(o))on.set(o,[f,s.f??s.clock,o.pic,s.mx(o.x)|0,s.my(o.y)|0]);on.get(o)[5]=[s.mx(o.x)|0,s.my(o.y)|0]}for(const [o,q] of on)if(!L.includes(o)){console.log(id,q.join(' '),'長さ',f-q[0]);on.delete(o)}}}
