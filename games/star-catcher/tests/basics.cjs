const assert=require("node:assert/strict");
const {sceneAt,hills,HillRun,hillShelf}=require("../src/progress.js");
const gardens=new Set();
let total=0;
function play(entry,mask,miss){
  const r=new HillRun(entry);
  let tail;
  while(!r.over&&r.t<90){
    const s=r.items[(mask>>r.hits)&1]||r.items[0];
    const fail=r.misses<miss;
    r.move(fail?(r.task.kind==="pick"?50:s.x<50?88:12):s.x);
    if(entry.id==="dusk"&&r.phase===1)tail=r.items.slice();
    const phase=r.phase;
    r.advance(s.at-r.t);
    if(entry.id==="dusk"&&phase===1&&r.phase===2){
      assert.equal(r.items.length,1);assert(!tail.includes(r.items[0]));
      assert.equal(r.items[0].x,78);
    }
  }
  assert(r.over,entry.id);
  assert.equal(r.hits,entry.total);
  assert.equal(r.misses,miss);
  if(r.flowers.length)gardens.add(r.flowers.join());
  total++;
  return r;
}
for(const entry of hills.slice(0,6)){
  for(const miss of [0,2])for(let i=0;i<(entry.id==="garden"?16:1);i++)play(entry,i,miss);
  for(const hz of [30,60,120]){
    const r=new HillRun(entry);
    for(let i=0;i<60*hz&&!r.over;i++){
      r.move(r.items[0].x);r.advance(1/hz);
    }
    assert(r.over&&r.misses===0);
  }
  if(entry.id!=="garden")for(let x=12;x<=88;x++){
    const r=new HillRun(entry);r.move(x);r.advance(150);assert(!r.over,entry.id+" "+x);
  }
}
assert.equal(gardens.size,16);
for(const x of [37.99,38,62,62.01]){
  const r=new HillRun(hills[1]);r.move(x);r.advance(3.2);
  assert.equal(r.hits,Number(x>=38&&x<=62));
}
const db=new Map();
const storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
const key="starharbor.journey.v1";
assert.deepEqual(hillShelf(storage,false,false).state.cleared,[]);
db.delete(key);db.set("rabbit.moon.v1",'{"done":[0,1]}');
assert.deepEqual(hillShelf(storage,false,false).state.cleared,["wake"]);
db.delete(key);db.set("rabbit.moon.v2",'{"done":["1-1","1-1","2-2"]}');
const s=hillShelf(storage,false,false);
const a=play(hills[4],0,0),b=play(hills[4],15,0);
s.finish(a);s.finish(b);
assert.deepEqual(hillShelf(storage,false,false).state.garden,a.flowers);
s.finish(b,true);
assert.deepEqual(hillShelf(storage,false,false).state.garden,b.flowers);
const before=db.get(key);
hillShelf(storage,true,false).finish(play(hills[2],0,0));
assert.equal(db.get(key),before);
const ephemeral=hillShelf(null,false,false);ephemeral.finish(a);
assert(ephemeral.temporary&&ephemeral.state.cleared.includes("garden"));
console.log("PASS",total,"runs, 16 gardens, 30/60/120 fps, rain handover, bounds, storage");

// Test every contact, not just the final progress counter.
for(const level of hills.slice(0,6)){
  const game=new HillRun(level);
  while(!game.over){
    const target=game.items[0];
    game.move(target.x);
    game.advance(target.at-game.t);
    const when=delay=>sceneAt(game,delay,false);
    for(const delay of [0,.3,.61]){
      assert.equal(when(delay).landed,game.hits-1);
      assert.equal(when(delay).flights.length,1);
      assert.equal(when(delay).ready,false);
    }
    assert.equal(when(.63).landed,game.hits);
    assert.equal(when(.63).flights.length,0);
    assert(when(.8).reaction<1);
    assert.equal(when(1.3).reaction,1);
    assert.equal(when(1.3).ready,false);
    assert.equal(when(1.8).ready,game.over);
    const reduced=sceneAt(game,0,true);
    assert.equal(reduced.landed,game.hits);
    assert.equal(reduced.flights.length,0);
    assert.equal(reduced.ready,false);
  }
  assert.equal(sceneAt(game,.9,true).ready,true);
}
console.log("PASS all 32 deliveries, last reaction, reduced motion");

const RabbitMotion=require("../src/motion.js");
for(const hz of [30,60,120]){
  const rabbit=new RabbitMotion();
  const walk=(x,frames)=>{
    for(let i=0;i<frames;i++)rabbit.update(x,1/hz);
  };
  walk(78,Math.round(hz*.09));
  const right=rabbit.pose(.09,10,false,false,false);
  assert(right.lean>0&&right.ear<0);
  walk(22,Math.round(hz*.09));
  const left=rabbit.pose(.18,10,false,false,false);
  assert(left.lean<0);
  walk(22,hz);
  assert(Math.abs(rabbit.speed)<.001&&Math.abs(rabbit.ear)<.001);
  assert(rabbit.pose(2.28,10,false,false,false).blink);
  assert(rabbit.pose(3,.21,true,true,false).lift>13);
  assert(!rabbit.pose(3,.21,true,true,true).lift);
  walk(22,hz*4);
  assert(rabbit.pose(5.2,2,false,false,false).wave>.3);
}
console.log("PASS rabbit motion, reversal, settling, blink, jump, wave and still mode");
