"use strict";
const assert=require("node:assert/strict");
const {hills,HillRun,hillShelf,sceneAt}=require("../src/progress.js");
const {pathX}=require("../src/engine.js");
const level=id=>new HillRun(hills.find(l=>l.id===id));
function resolve(r,x){
  r.move(x);
  const due=r.items[0].at;
  r.advance(due-r.t);
}
assert.equal(hills.length,48);
assert.equal(new Set(hills.map(v=>v.id)).size,48);
const rows=require("node:fs").readFileSync(require("node:path").join(__dirname,"../../../docs/games/star-catcher/10.小兔接星星关卡清单.md"),"utf8");
assert.deepEqual([...rows.matchAll(/^\|(\d-\d) `(\w+)`\|([^|]+)/gm)].map(m=>m.slice(1)),hills.map(l=>[l.code,l.id,l.title]));
const outcomes={};
let tests=0;
function solve(entry,mask,fail=false,difficulty=1){
  let seed=entry.number*151+mask+1;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const r=new HillRun(entry,difficulty,random);
  if(fail){
    while(!r.misses&&r.t<20){
      const gap=Array.from({length:77},(_,i)=>i+12).find(x=>r.items.every(a=>Math.abs(a.x-x)>12));
      resolve(r,gap);
    }
    assert(r.misses);
  }
  let bit=0;
  while(!r.over&&r.t<180){
    assert(r.items.length);
    assert(r.items.filter(a=>a.born<=r.t).length<=r.profile.limit);
    for(const a of r.items)assert.equal(pathX(a,1),a.x);
    const valid=r.items.filter(a=>!r.want||a.tag===r.want);
    let x=valid[0].x;
    if(r.charged&&r.items.length===2)x=mask%2?x:(valid[0].x+valid[1].x)/2;
    else if(!r.rain&&valid.length===2&&!valid[1].relay)x=valid[(mask>>bit++)&1].x;
    if(r.rain){
      r.advance(Math.max(0,r.items[0].at-r.t-1.6));
      if(!r.over)x=r.items[0].x;
    }
    if(!r.over)resolve(r,x);
  }
  assert(r.over,entry.id+" timeout");
  assert.equal(r.wrong,0);
  if(!fail)assert.equal(r.misses,0,entry.id);
  assert.equal(r.receipts.length,r.hits);
  assert.equal(r.trips,r.steps.filter(s=>s.bus).length);
  assert(!sceneAt(r,.3,false).ready&&sceneAt(r,2,false).ready);
  for(const [phase,s] of r.steps.entries()){
    const collected=r.receipts.filter(v=>v.phase===phase);
    assert.equal(collected.reduce((a,b)=>a+b.gain,0),s.n);
    if(s.bus)assert.equal(collected.map(v=>v.tag).join(""),collected.at(-1).sequence);
    if(s.kind==="pair")assert.equal(collected[0].tag,collected.at(-1).tag);
    if(s.kind==="rooms")assert.deepEqual(collected.slice(0,2).map(v=>v.tag).sort(),collected.slice(2).map(v=>v.tag).sort());
    if(s.kind==="motors")assert.equal(collected.filter(v=>v.tag==="G").length,s.n/2);
  }
  tests++;
  return r;
}
for(let difficulty=0;difficulty<3;difficulty++)for(const v of hills){
  const paths=outcomes[v.id]=new Set();
  for(let m=0;m<64;m++){
    const r=solve(v,m,false,difficulty);
    if(r.choices.length)assert(require("../src/progress.js").validWork(v,r.choices),v.id);
    const tags=v.id==="festival"?r.receipts.filter(a=>a.route).map(a=>a.tag):r.choices;
    paths.add(tags.join(""));
  }
  solve(v,0,true,difficulty);
}
for(const [id,n] of Object.entries({garden:16,stamps:16,clouds:4,panorama:8,flags:64,captain:4,moontrip:2,tide:4,visitor:8,neighbors:16,wheels:4,arrival:4,festival:8}))assert.equal(outcomes[id].size,n,id);
for(const id of ["motors","trial","dress"])for(const difficulty of [0,1,2])for(const full of ["G","M"]){
  const r=new HillRun(hills.find(l=>l.id===id),difficulty,()=>.5);
  while(r.task.kind!=="motors")resolve(r,r.items.find(a=>!r.want||a.tag===r.want).x);
  const capacity=r.task.n/2;
  const target=full==="G"?"M":"G";
  for(let i=0;i<capacity;i++){
    assert.deepEqual(r.labels,["G","M"]);
    resolve(r,r.items.find(a=>a.tag===full).x);
  }
  let targetSide;
  for(let i=0;i<capacity;i++){
    const mixed=difficulty===2||difficulty===1&&i===0;
    assert.deepEqual(r.labels,[target]);
    assert.equal(r.items.length,mixed?2:1, id);
    if(mixed){
      const x=r.items.find(a=>a.tag===target).x;
      if(targetSide!==undefined)assert.notEqual(x>50,targetSide);
      targetSide=x>50;
      const wrong=r.wrong;
      resolve(r,r.items.find(a=>a.tag===full).x);
      assert.equal(r.wrong,wrong+1);
      assert.deepEqual(r.energy,{[full]:capacity,[target]:i});
      if(i===0){
        for(let attempt=1;attempt<2+difficulty;attempt++){
          resolve(r,r.items.find(a=>a.tag===full).x);
        }
        assert.deepEqual(r.items.map(a=>a.tag),[target]);
      }
    }
    resolve(r,r.items.find(a=>a.tag===target).x);
    assert.equal(r.energy[target],i+1);
  }
  assert(r.over);
}
for(const id of ["swap","hearts"]){
 const r=level(id);resolve(r,22);resolve(r,78);
 assert.equal(r.items[0].tag,"M");assert.equal(r.want,id==="swap"?"M":"H");
}
const late=level("trim");
resolve(late,late.items[0].x);assert.equal(late.wrong,1);assert(late.items.some(a=>a.tag==="M"));
while(!late.hits)resolve(late,late.items.find(a=>a.tag==="M").x);assert.equal(late.hits,1);
const decoy=late.items[1];resolve(late,late.items[0].x);assert(!late.items.includes(decoy));
late.advance(1.7);assert.equal(late.wrong,1);
const mix=level("overtake");
mix.advance(1.5);
assert(mix.items[0].born>mix.items[1].born&&mix.items[0].at<mix.items[1].at);
for(const [x,count] of [[26,2],[25.99,1],[46,2],[46.01,1],[78,0]]){
 const r=level("middle");resolve(r,22);assert.equal(r.radius,24);resolve(r,x);
 assert.equal(r.cursor,count);assert.equal(r.radius,12);
}
const oldKey="pocket-stars.star-catcher.progress.v2",newKey="starharbor.journey.v1";
const db=new Map([[oldKey,JSON.stringify({completed:["puzzle-house","puzzle-rover","unknown"]})],[newKey,JSON.stringify({cleared:["wake"],reduce:true})]]);
const storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
const initial=db.get(oldKey);
for(let i=0;i<2;i++){
 const a=hillShelf(storage,false,false);
 assert.deepEqual(a.state.cleared,["wake","cabin","rover"]);assert.equal(a.state.reduce,false);
}
assert.equal(initial,db.get(oldKey));
console.log("PASS",tests,"runs, 48 IDs and titles, choices, switches, seats, pairs, magnets, rain, migration");
