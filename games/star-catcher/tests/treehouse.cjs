"use strict";
const assert=require("node:assert/strict");
const {HillRun,hills}=require("../src/progress.js");
const {layoutFor,roomAddress,homeState}=require("../src/treehouse.js");
let paths=0;
for(const e of hills.filter(e=>e.chapter===5)){
  for(let mask=0;mask<64;mask++){
    const g=new HillRun(e,2);
    const rooms=layoutFor(g.steps);
    assert.equal(new Set(rooms.map(h=>h.x+","+h.y)).size,rooms.length);
    while(!g.over){
      const options=g.items.filter(a=>!g.want||a.tag===g.want);
      const a=options[(mask>>g.hits)&1]||options[0];
      const phase=g.phase;
      g.move(a.x);g.advance(a.at-g.t);
      const r=g.receipts.at(-1);
      assert.equal(r.phase,phase);
      const [x,y]=roomAddress(g,r);
      if(r.kind==="line"){assert.equal(y,222);continue}
      const room=rooms.find(h=>h.phase===phase&&Math.abs(h.x-x)<50);
      assert(room);
      const before=homeState(g,g.receipts.slice(0,-1),room);
      const after=homeState(g,g.receipts,room);
      if(r.tag==="G"){
        assert(!before.lit&&after.lit&&!after.complete);
        assert.equal(after.tag,before.tag);
      }else if(x<room.x){
        assert(!before.tag&&after.tag===r.tag&&!after.complete);
      }else assert(before.tag===r.tag&&!before.complete&&after.complete);
    }
    assert(rooms.every(room=>homeState(g,g.receipts,room).complete));
    paths++;
  }
}
console.log("PASS",paths,"treehouse paths");