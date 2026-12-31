"use strict";
const assert=require("node:assert/strict");
const {hills,HillRun,hillShelf}=require("../src/progress.js");
const {pathX}=require("../src/engine.js");
const tuning=require("../src/challenge.js");
let seed=31;
const rng=()=>((seed=seed*16807%2147483647)/2147483647);
const game=(id,d=1)=>new HillRun(hills.find(l=>l.id===id),d,rng);
function catchNext(r,direction=0){
  if(r.rain)r.advance(Math.max(0,r.items[0].at-r.t-1.6));
  const candidates=r.items.filter(v=>!r.want||v.tag===r.want);
  const target=candidates[direction]||candidates[0];
  const x=r.charged&&candidates.length===2?(candidates[0].x+candidates[1].x)/2:target.x;
  r.move(x);
  r.advance(r.items[0].at-r.t);
}
function miss(r){
  const x=Array.from({length:77},(_,i)=>12+i).find(x=>r.items.every(a=>Math.abs(x-a.x)>r.radius));
  assert(x);
  r.move(x);r.advance(r.items[0].at-r.t);
}
function clear(r){
  while(!r.over&&r.t<200)catchNext(r);
  assert(r.over);return r;
}
const db=new Map([["starharbor.journey.v1",JSON.stringify({cleared:["wake"],quiet:true})]]);
const storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
let shelf=hillShelf(storage,false,false);
assert.equal(shelf.state.difficulty,1);
assert.deepEqual(shelf.state.medals.wake,[true,false,false]);
shelf.finish(clear(game("wake")));
const poor=game("wake");
miss(poor);shelf.finish(clear(poor));
shelf.state.difficulty=2;shelf.save();
shelf=hillShelf(storage,false,false);
assert.equal(shelf.state.difficulty,2);
assert.deepEqual(shelf.state.medals.wake,[true,true,true]);
assert.equal(clear(game("hedgehog")).waits,2);
assert.equal(clear(game("middle")).doubles,3);
for(let d=0;d<3;d++){
  const rain=game("fireflies",d);
  catchNext(rain);catchNext(rain);
  for(let j=0;j<tuning.modes[d].grace;j++){
    miss(rain);assert.equal(rain.combo,2);
  }
  miss(rain);assert.equal(rain.combo,0);
  const m=game("trim",d);
  m.combo=3;
  m.move(m.items[0].x);m.advance(m.items[0].at);
  assert.equal(m.wrong,1);assert.equal(m.combo,0);
  assert(m.items.some(a=>a.tag===m.want));
  const rush=new HillRun(tuning.arcade(true),d,rng);
  for(let j=0;j<5;j++)miss(rush);
  assert(rush.over&&rush.lives===0);
  const free=new HillRun(tuning.arcade(false),d,rng);
  for(let j=0;j<120;j++)catchNext(free);
  assert(!free.over&&free.round>=10&&free.misses===0);
  free.endArcade();
  shelf.finish(free);
  assert(!shelf.state.cleared.includes("free"));
  assert.equal(shelf.state.records.free[d].hits,free.hits);
  const peaks=[];
  for(const speed of ["plain","fast","mixed","slow"]){
    const model=game("overtake",d);
    let max=0;
    for(let i=0;i<100;i++){
      const wave=tuning.rain(0,speed,model);
      const ordered=wave.slice().sort((a,b)=>a.at-b.at);
      for(const [k,star] of ordered.entries()){
        assert(star.x>=12&&star.x<=88);
        if(k){
          const prev=ordered[k-1];
          assert((star.at-prev.at)*72>=Math.abs(star.x-prev.x)-1e-6);
        }
        const visible=wave.filter(a=>a.born<=star.born&&a.at>star.born);
        max=Math.max(max,visible.length);
        assert(visible.length<=d+3);
      }
    }
    peaks.push(max);
  }
  assert.equal(Math.max(...peaks),d+3);
  for(const entry of hills){
    for(let repeat=0;repeat<8;repeat++){
      const r=new HillRun(entry,d,rng);
      while(!r.over&&r.t<180){
        const active=r.items.filter(a=>!a.relay&&!r.rain);
        for(const a of active){
          assert.equal(pathX(a,1),a.x);
          for(const b of active)if(a!==b&&!r.charged)assert(Math.abs(a.x-b.x)>24);
        }
        catchNext(r);
      }
      assert(r.over&&!r.misses&&!r.wrong,entry.id);
    }
  }
  console.log(tuning.modes[d].name,"peak",peaks,"free",free.hits);
}
console.log("PASS density, movement, combos, awards, old saves, game modes");
for(const d of [0,1,2]){
  for(const entry of hills){
    if(["garden","stamps","flags"].includes(entry.id))continue;
    for(let x=12;x<=88;x+=2){
      const r=new HillRun(entry,d,rng);
      r.move(x);r.advance(150);
      assert(!r.over,entry.id+" stationary "+x);
    }
  }
}
const relay=game("bend",2);
const incoming=relay.items[1];
miss(relay);
assert.equal(relay.items[0].x,incoming.x);
assert.equal(relay.items[0].at,incoming.at);
console.log("PASS fixed positions, relay after a miss");

// Rejections are visual only, anchored to the contact even after a sudden turn.
const Motion=require("../src/motion.js");
for(const d of [0,1,2]){
  const r=game("trim",d);
  const first=r.items[0];
  const target=r.items.find(a=>a.tag===r.want);
  r.move(first.x);
  r.advance(first.at);
  const contact=r.rejection;
  assert.equal(contact.tag,first.tag);
  assert.equal(contact.x,first.x);
  assert.equal(contact.next,target.x);
  const bounce=Motion.rebound(contact,r.t+.23,false);
  assert(bounce.rise>0&&bounce.travel*(contact.x-target.x)>0);
  assert.equal(Motion.rebound(contact,r.t+.23,true).alpha,0);
  assert.equal(Motion.rebound(contact,r.t+.65,false),null);
  r.move(target.x);
  r.advance(target.at-r.t);
  assert.equal(r.hits,1);
  assert.equal(r.wrong,1);
  assert.equal(r.misses,0);
  assert.equal(r.receipts.length,1);
  assert.equal(r.receipts[0].tag,"M");
  assert.equal(r.rejection.x,first.x);
}
const missed=game("hearts");
miss(missed);
assert(!missed.rejection);
console.log("PASS rejection, reduced motion, miss and staggered recovery");
