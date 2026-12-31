"use strict";
const directory=typeof module!=="undefined"?require("./catalog.js").hills:hills;
function validWork(entry,tags){
  if(!Array.isArray(tags)||tags.some(tag=>typeof tag!=="string"||tag.length!==1))return false;
  let i=0;
  for(const s of entry.steps){
    if(s.kind==="pick"){
      for(let j=0;j<s.n;j++){
        const tag=tags[i++];
        if(!tag||!s.options.includes(tag))return false;
        if(s.route&&tag==="P"){
          if(!/^[HM]{2}$/.test(tags.slice(i,i+2).join("")))return false;
          i+=2;
        }
      }
    }else if(s.captain||s.kind==="pair"){
      if(!s.pool.includes(tags[i++]))return false;
    }else if(s.kind==="rooms"){
      const a=tags[i++],b=tags[i++];
      if(!"HM".includes(a)||!"HML".includes(b)||a===b)return false;
    }
  }
  return i>0&&i===tags.length;
}
function hillShelf(storage,preview,reduce){
  const key="starharbor.journey.v1";
  function read(k){
    if(preview)return null;
    try{return JSON.parse(storage.getItem(k))}catch{return null}
  }
  const raw=read(key);
  const saved=Array.isArray(raw?.cleared)?raw:null;
  const state={cleared:[],quiet:false,...saved};
  delete state.reduce;
  for(const [key,fallback] of [["musicVolume",45],["effectsVolume",65]]){
    const value=state[key];
    state[key]=Number.isFinite(value)?Math.min(100,Math.max(0,Math.round(value))):fallback;
  }
  if(![0,1,2].includes(state.difficulty))state.difficulty=1;
  const medals={},records={};
  for(const type of ["rush","free"]){
    records[type]=[0,1,2].map(i=>{
      const prior=saved?.records?.[type]?.[i];
      return {hits:Number.isSafeInteger(prior?.hits)?prior.hits:0,combo:Number.isSafeInteger(prior?.combo)?prior.combo:0};
    });
  }
  state.records=records;
  Object.defineProperty(state,"reduce",{value:reduce,writable:true});
  const works={};
  for(const entry of directory){
    const labels=saved?.works?.[entry.id];
    if(validWork(entry,labels))works[entry.id]=labels;
  }
  state.works=works;
  const known=Array.isArray(state.cleared)?state.cleared:[];
  state.cleared=[...new Set(known.filter(x=>directory.some(v=>v.id===x)))];
  if(!Array.isArray(state.garden)||state.garden.length!==4||!state.garden.every(x=>["sun","bell"].includes(x)))state.garden=[];
  if(!saved&&!preview){
    let modern=true;
    try{modern=storage.getItem("rabbit.moon.v2")!==null}catch{}
    const old=read(modern?"rabbit.moon.v2":"rabbit.moon.v1");
    if(Array.isArray(old?.done)&&old.done.includes(modern?"1-1":0))state.cleared.push("wake");
  }
  if(!preview&&!saved?.puzzlesChecked){
    const ids=read("pocket-stars.star-catcher.progress.v2")?.completed;
    for(const [old,id] of [["puzzle-house","cabin"],["puzzle-rover","rover"]]){
      if(Array.isArray(ids)&&ids.includes(old)&&!state.cleared.includes(id))state.cleared.push(id);
    }
    state.puzzlesChecked=true;
  }
  for(const id of state.cleared){
    const prev=saved?.medals?.[id];
    medals[id]=[true,prev?.[1]===true,prev?.[2]===true];
  }
  state.medals=medals;
  let temporary=preview;
  function save(){
    if(preview)return;
    try{storage.setItem(key,JSON.stringify(state))}
    catch{temporary=true}
  }
  function finish(run,replace=false){
    if(!run.over)return;
    const id=run.level.id;
    if(run.level.arcade){
      const best=records[id][run.profile.difficulty];
      best.hits=Math.max(best.hits,run.hits);
      best.combo=Math.max(best.combo,run.bestCombo);
      save();return;
    }
    medals[id]=run.awards.map((won,i)=>won||!!medals[id]?.[i]);
    if(run.choices.length&&(!works[id]||replace))works[id]=run.choices.slice();
    if(!state.cleared.includes(run.level.id))state.cleared.push(run.level.id);
    if(run.flowers.length&&(!state.garden.length||replace))state.garden=run.flowers.slice();
    save();
  }
  if(!preview&&!saved?.puzzlesChecked)save();
  return {state,save,finish,get temporary(){return temporary}};
}
// Score changes on contact. Scenery follows the arrivals, even during the last shot.
const flightTime=.62, responseTime=.64;
function sceneAt(run,elapsed,still){
  const time=run.t+elapsed;
  const travel=still||run.receipts.at(-1)?.still?0:flightTime;
  const landed=run.receipts.filter(r=>r.time+(r.still?0:travel)<=time);
  const flights=run.receipts.slice(landed.length).map((r,i)=>({
    number:landed.length+i+1,source:r.place,u:(time-r.time)/travel
  }));
  const age=landed.length?time-landed.at(-1).time-travel:Infinity;
  return {landed:landed.length, flights,
    reaction:travel===0?1:Math.min(1,Math.max(0,age/responseTime)),
    ready:run.over&&elapsed>=(still?.85:flightTime+responseTime+.48)};
}
if(typeof module!=="undefined")module.exports={validWork,sceneAt,hills:directory,HillRun:require("./engine.js").HillRun,hillShelf};
