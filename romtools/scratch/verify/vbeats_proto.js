// ヴァルケンの間合いの係 5 通り（試作の src の書き方を写した物）を同じ拍で 700 f 回し、撃つ f を並べる（検証 438 章）。写しなので src が変わったら合わせる
const VM=require('../../../src/vmove.js'); const N=700;
const T={'9293':{t:[5,112,12,12],loop:1},'BC0F':{t:[5,160,12],loop:1},'C38D':{t:[16,120,12],loop:1}};
for(const k in T){const e={},o=[];for(let f=1;f<=N;f++)if(VM.tlist(e,T[k]))o.push(f);console.log('tlist',k,o.join(' '))}
{let cd=5,sq=0,o=[];for(let f=1;f<=N;f++)if(--cd<=0){cd=[112,12,12][sq++%3];o.push(f)}console.log('36 の cd',o.join(' '))}
{let g=5,i=0,o=[];for(let f=1;f<=N;f++){if(--g>0)continue;g=[112,12,12][i];i=(i+1)%3;o.push(f)}console.log('vGun',o.join(' '))}
{let o=[];for(let f=1;f<=N;f++){const c=f-165;if(c>=0&&(c%172===0||c%172===12))o.push(f)}console.log('場面 5',o.join(' '))}
{let o=[];for(let f=1;f<=N;f++)if([0,12].includes(f%172))o.push(f);console.log('場面 6 の式',o.join(' '))}
