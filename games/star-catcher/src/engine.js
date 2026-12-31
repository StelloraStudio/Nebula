"use strict";
const branchTasks=typeof module!=="undefined"?require("./catalog.js").branches:branches;
const halfBasin=12;
const seconds={plain:3.2,fast:2.65,slow:4.4};
function pathX(star,u){
  const remaining=1-u;
  if(u>=1||!star.path)return star.x;
  if(star.path==="curve")return star.from+(star.x-star.from)*(.5-.5*Math.cos(Math.PI*u));
  return star.x+(50-star.x)*remaining*.47+7*Math.sin(2*Math.PI*u);
}
const tuning=typeof module!=="undefined"?require("./challenge.js"):challenge;
class HillRun {
  constructor(level,difficulty=1,random=Math.random){
    Object.assign(this,{profile:tuning.profile(level,difficulty),random,combo:0,bestCombo:0,clean:true,
      errors:new Set(),rainSkips:0,doubles:0,waits:0,moved:false,switchError:false,round:0});
    Object.assign(this,{level,x:50,t:0,hits:0,wrong:0,misses:0,failures:0,flowers:[],receipts:[],
      choices:[],trips:0,phase:0,over:false,steps:level.steps.slice(),charged:false});
    this.beginStep();
  }
  get task(){return this.steps[this.phase]}
  get rain(){return this.task?.kind==="rain"}
  get radius(){return this.charged?24:halfBasin}
  get guide(){
    return this.failures>=[1,2,3][this.profile.difficulty]||(!this.hits&&!this.misses&&["wake","bend","hearts","seats","magnet","middle"].includes(this.level.id));
  }
  move(x){
    this.x=Math.max(halfBasin,Math.min(100-halfBasin,x));
    if(this.receipts.length&&Math.abs(this.x-this.receipts.at(-1).place)>halfBasin)this.moved=true;
  }
  get awards(){return tuning.awards(this)}
  get lives(){return Math.max(0,5-this.misses-this.wrong)}
  endArcade(){
    this.items=[];
    this.over=true;
  }
  beginStep(){
    this.items=[];
    this.cursor=0;
    this.retryExit=null;
    this.retryActive=false;
    this.room=[];
    this.matched=[];
    this.energy={G:0,M:0};
    this.sequence=this.task.pattern||"";
    this.charged=false;
    this.same=0;
    this.lastPlace=null;
    this.batch();
  }
  batch(){
    const s=this.task,i=this.cursor;
    this.items=[];
    this.want="";
    this.error=false;
    const add=(x,tag="G",path="",speed="plain",delay=0,from=50)=>{
      const fall=seconds[speed]*this.profile.rate,born=this.t+delay;
      this.items.push({x,tag,at:born+fall,born,fall,style:speed,from,path:["curve","drift"].includes(path)?path:""});
    };
    const two=(left,right,curve=false)=>{
      add(22,left,curve?"curve":"","plain",0,36);
      add(78,right,curve?"curve":"","plain",0,64);
    };
    const fixed=(tag,other,right)=>{
      this.want=tag;
      if(s.path==="delay"){
        const late=[true,false,false,true][i%4];
        add(right?78:22,tag,"","plain",late?1.65:0);
        add(right?22:78,other,"","plain",late?0:1.65);
      }else two(right?other:tag,right?tag:other,s.path==="curve");
    };
    switch(s.kind){
      case "line":
        add({L:22,C:50,R:78}[s.lanes[i]],s.tags[i]||"G",s.path,s.speed);
        break;
      case "rain":
        this.weather=s.speed;
        this.queue=tuning.rain(this.t,s.speed,this);
        this.refill();
        break;
      case "pick":{
        const flip=!s.route&&s.options!=="XY"&&i%2;
        two(s.options[flip?1:0],s.options[flip?0:1],s.path==="curve");
        break;
      }
      case "order":{
        if(s.captain&&!i){two("H","M");break}
        const tag=this.sequence[i];
        const other=[...s.pool].filter(t=>t!==tag);
        const right=this.level.id==="stay"?[true,false,false,true][i]:
          ["hearts","swap"].includes(this.level.id)?([false,true,true,false][i]===(tag==="H")):
          [true,false,true,true,false][(i+this.phase)%5];
        fixed(tag,other[(i+this.phase)%other.length],right);
        break;
      }
      case "pair":
        if(!i)two(...s.pool);
        else if(s.lamp&&i===1)add(50);
        else fixed(this.room[0],s.visitor||[...s.pool].find(t=>t!==this.room[0]),this.room[0]===s.pool[0]);
        break;
      case "rooms":
        if(!i)two("H","M");
        if(i===1)two(this.room[0]==="M"?"H":"M","L");
        if(i===2)two(...this.room);
        if(i===3)fixed(this.room.find(v=>!this.matched.includes(v)),this.matched[0],this.matched[0]===this.room[0]);
        break;
      case "magnet":
        if(!this.charged)add(this.x<50?78:22,"A");
        else if(s.double){add(50);add(this.x<50?22:78)}
        else add(this.x<50?42:58);
        break;
      case "power":
        if(!i)add(78,"D");
        else if(this.hits%2)two("D","G");
        else two("G","D");
        break;
      case "motors":{
        const open=["G","M"].filter(t=>this.energy[t]<s.n/2);
        if(open.length===2)two(...open);
        else{
          const target=open[0];
          const full=target==="G"?"M":"G";
          const difficulty=this.profile.difficulty;
          const justFilled=this.receipts.at(-1)?.tag===full;
          if(difficulty===2||difficulty===1&&justFilled)fixed(target,full,i%2===0);
          else add(this.x<=50?78:22,target);
        }
        break;
      }
    }
    if(!this.rain)tuning.tune(this);
    // Consecutive single-star steps can show the next flight while the current one lands.
    if(s.kind==="line"&&this.level.number>=6&&!s.tags&&i+1<s.n&&this.profile.difficulty>0){
      const target=this.items[0];
      const gap=target.fall*(this.profile.difficulty===1?.69:.55);
      const x={L:22,C:50,R:78}[s.lanes[i+1]];
      const offset=(this.random()*2-1)*this.profile.range;
      const exit=Math.min(86,Math.max(14,x+offset));
      const at=target.at+Math.max(gap,.32+Math.abs(exit-target.x)/72);
      this.items.push({...target,x:exit,at,born:at-target.fall,relay:true});
    }
    if(this.want&&this.failures>=2+this.profile.difficulty){
      const target=this.items.find(a=>a.tag===this.want);
      target.born=this.t;
      target.at=this.t+target.fall;
      this.items=[target];
    }
    this.items.sort((a,b)=>a.at-b.at);
    this.labels=this.want?[this.want]:[...new Set(this.items.map(a=>a.tag))];
  }
  refill(){
    while(this.queue.length&&(!this.items.length||this.queue[0].born<=this.t+.000001)){
      const a=this.queue.shift();
      if(this.same>=2&&Math.abs(a.x-this.lastPlace)<=halfBasin){
        const alternate=this.lastPlace<50?this.lastPlace+25:this.lastPlace-25;
        a.x=alternate;
      }
      this.items.push(a);
      this.items.sort((a,b)=>a.at-b.at);
    }
    if(this.queue.length===0){
      const end=this.items.at(-1).at;
      const upcoming=tuning.rain(0,this.weather,this);
      const shift=end;
      for(const a of upcoming){a.born+=shift;a.at+=shift}
      this.queue=upcoming;
    }
  }
  advance(dt,axis=0){
    const end=this.t+dt;
    while(!this.over){
      const at=this.items[0].at;
      const next=Math.min(end,at,this.rain?this.queue[0].born:Infinity);
      this.move(this.x+axis*72*(next-this.t));
      this.t=next;
      if(this.rain)this.refill();
      if(at<=next)this.collect(at);
      if(next>=end)break;
    }
  }
  collect(at){
    const group=this.items.filter(a=>a.at===at);
    this.items=this.items.filter(a=>a.at!==at);
    const near=group.filter(a=>Math.abs(a.x-this.x)<=this.radius&&(!this.charged||a.tag==="G"&&!a.path));
    const valid=near.filter(a=>!this.want||a.tag===this.want);
    const star=valid[0];
    this.event={time:at,star,phase:this.phase,wrong:!star&&near.length>0,double:valid.length>1};
    if(!star){
      if(near.length){
        // Keep the contact independent of the live batch and the player's next move.
        this.rejection={time:at,x:near[0].x,tag:near[0].tag,center:this.x,
          next:this.items.find(a=>a.tag===this.want)?.x};
        this.error=true;this.wrong++;
        tuning.record(this,false);
        if(this.level.limited&&!this.lives)return this.endArcade();
      }
      if(!this.rain&&this.items.some(a=>a.tag===this.want))return;
      this.missedExit=group[0].x;
      if(!this.error){this.misses++;tuning.record(this,false)}
      if(this.task.lamp&&this.cursor===2)this.afterLampError=true;
      if(this.level.id==="swap"&&this.cursor===2)this.switchError=true;
      if(this.level.limited&&!this.lives)return this.endArcade();
      this.failures++;
      this.charged=false;
      if(this.rain)this.refill();else this.nextBatch();
      return;
    }
    const s=this.task,tag=star.tag,i=this.cursor;
    tuning.record(this,true);
    if(this.level.id==="hedgehog"&&(i===1||i===4)&&!this.moved&&!this.failures)this.waits++;
    this.moved=false;
    this.failures=0;
    if(this.rain){
      this.same=Math.abs(this.lastPlace-this.x)<.1?this.same+1:1;
      this.lastPlace=this.x;
    }
    if(s.kind==="pick"||s.captain&&!i||s.kind==="pair"&&!i||s.kind==="rooms"&&i<2)this.choices.push(tag);
    if(s.route)this.steps.splice(this.phase+1,0,...[branchTasks[tag]].flat());
    if(s.options==="XY")this.flowers.push(tag==="X"?"bell":"sun");
    if(s.captain&&!i){
      const alt=tag==="H"?"M":"H";
      this.sequence=s.n===4?tag+alt+alt+tag:tag+alt+tag;
    }
    if(s.kind==="pair"&&!i||s.kind==="rooms"&&i<2)this.room.push(tag);
    if(s.kind==="rooms"&&i>=2)this.matched.push(tag);
    if(s.kind==="motors")this.energy[tag]++;
    this.charged=s.kind==="magnet"&&tag==="A";
    for(const a of valid){
      const value=this.charged?0:a.tag==="D"&&!s.route?2:1;
      const gain=Math.min(value,s.n-this.cursor);
      this.receipts.push({time:at,place:a.x,center:this.x,phase:this.phase,tag:a.tag,slot:this.cursor,gain,kind:s.kind,bus:s.bus,sequence:this.sequence,route:s.route});
      this.cursor+=gain;
      this.hits++;
    }
    if(this.cursor===s.n){
      if(s.bus)this.trips++;
      this.items=[];
      this.phase++;
      if(this.level.arcade){
        this.round++;
        this.profile.rate=Math.max(.72,this.profile.rate*.97);
        this.steps=[tuning.wave(this.round)];
        this.phase=0;
        this.receipts=this.receipts.slice(-8);
        this.errors.clear();
      }else if(this.phase===this.steps.length){this.over=true;return}
      this.beginStep();
    }else if(this.rain)this.refill();
    else this.nextBatch();
  }
  nextBatch(){
    const relay=this.items[0]?.relay?this.items[0]:null;
    this.batch();
    if(!relay){
      if(this.retryActive&&!this.failures){
        this.retryActive=false;
        this.retryExit=null;
      }
      if(this.retryExit!==null){
        this.items[0].x=this.retryExit;
        this.items.length=1;
        this.retryActive=true;
      }
      return;
    }
    // Even after a miss the incoming star stays on its original path.
    this.items[0]={...relay,relay:false};
    if(this.failures){
      this.items.length=1;
      this.retryExit=this.missedExit;
      return;
    }
    const next=this.items[1];
    if(next){
      const spacing=next.fall*(this.profile.difficulty===1?.69:.55);
      if(Math.abs(next.x-relay.x)<15)next.x=relay.x>50?22:78;
      next.at=relay.at+Math.max(spacing,.32+Math.abs(next.x-relay.x)/72);
      next.born=next.at-next.fall;
    }
  }
}
if(typeof module!=="undefined")module.exports={HillRun,pathX,halfBasin};
