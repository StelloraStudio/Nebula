"use strict";

// Every pair keeps its own window for the whole round.
const houseScale=.84;
function layoutFor(steps){
  const rooms=[];
  const double=steps.some(s=>s.kind==="rooms");
  steps.forEach((s,phase)=>{
    if(!["pair","rooms"].includes(s.kind))return;
    for(let seat=0;seat<(s.kind==="rooms"?2:1);seat++){
      const floor=double?phase:Math.floor(phase/2);
      const side=double?seat:phase%2;
      rooms.push({phase,seat,lamp:!!s.lamp,x:side?1008:112,
        y:double||steps.length>2?206+floor*174:265});
    }
  });
  return rooms;
}
function roomAddress(g,r){
  const rooms=layoutFor(g.steps).filter(h=>h.phase===r.phase);
  if(!rooms.length)return [943+r.slot*76,222];
  const first=g.receipts.find(v=>v.phase===r.phase);
  const room=rooms.length===1||r.tag===first.tag?rooms[0]:rooms[1];
  if(r.tag==="G")return [room.x,room.y-50*houseScale];
  return [room.x+(r.slot<rooms.length?-41:41)*houseScale,room.y+11*houseScale];
}
function homeState(g,history,room){
  const row=history.filter(r=>r.phase===room.phase);
  const tag=row[room.seat]?.tag;
  const lit=room.lamp&&row.some(r=>r.tag==="G");
  const complete=row.filter(v=>v.tag===tag).length===2;
  const current=!g.over&&room.phase===g.phase&&g.cursor===row.length;
  const needsLamp=room.lamp&&tag&&!lit;
  const active=current&&(tag?!complete&&(needsLamp||g.labels.includes(tag)):room.seat===g.cursor);
  return {tag,lit,complete,needsLamp,active};
}
function drawHome(p,state,t){
  const {tag,complete,lit,active,needsLamp}=state;
  const color=tag?hues[tag]:"#8976ac";
  p.ellipse(0,71,110,14,"#23484880");
  p.rect(0,8,194,105,20,complete?"#ffda77":"#df9764",ink,5);
  p.rect(0,11,175,77,16,complete?"#fff0a4":"#453b63",active?honey:ink,4);
  p.path("M-111 -31L-75 -76H75L111 -31Z",color,ink,5);
  for(let n=-3;n<=3;n++)p.ellipse(n*30,-31,15,8,color);
  p.rect(0,59,215,13,6,"#ffcf86",ink,3);
  if(complete){
    p.glow(0,0,76);
    p.ellipse(0,-52,19,19,"#288764",0,paper,3);
    p.words("✓",0,-52,25);
  }else if(lit||needsLamp){
    if(lit)p.glow(0,-50,48);
    p.ellipse(0,-50,21,21,lit?"#faab3b":"#46345d",0,active?honey:paper,3);
    p.star(0,-50,lit?19:14,false);
  }
  for(const sign of [-1,1]){
    const x=41*sign;
    if(tag&&(sign<0||complete)){
      const y=11-(complete?3*Math.sin(t*3+sign):0);
      p.ellipse(x,y+21,25,6,"#3727474f");
      symbol(p,tag,x,y,27);
      for(const d of [-1,1])p.ellipse(x+d*15,y+22,7,5,paper,0,ink,1.5);
    }else{
      const focus=active&&!needsLamp&&(tag?sign>0:sign<0);
      p.ellipse(x,11,28,28,"#2c2848",0,focus?honey:"#867997",focus?4:2);
      if(tag&&sign===1&&!needsLamp){
        symbol(p,tag,x,11,19);
        p.ellipse(x,11,22,22,"#241943a3");
      }else if(focus)p.words("+",x,11,32,honey);
    }
  }
}
function treeScene(p,g,history,scene,t){
  for(const room of layoutFor(g.steps)){
    const state=homeState(g,history,room);
    p.local(room.x,room.y,houseScale,()=>drawHome(p,state,t));
  }
  if(g.level.id==="houseparty"){
    const cups=history.filter(a=>a.kind==="line").length;
    p.rect(981,247,156,16,8,"#ffb66e",ink,3);
    for(let i=0;i<2;i++){
      const x=943+76*i;
      p.rect(x,222,46,35,10,i<cups?paper:"#615372",ink,3);
      if(i<cups)p.ellipse(x,210,19,7,"#e99744");
    }
  }
  if(history.length&&scene.reaction<1){
    const [x,y]=roomAddress(g,history.at(-1));
    const r=scene.reaction;
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      p.twinkle(x+(28+r*30)*Math.cos(a),y+(28+r*30)*Math.sin(a),11*Math.sin(Math.PI*r),honey);
    }
  }
}
function treePrompt(p,g,wrong){
  const task=g.task;
  const phase=g.over?g.phase-1:g.phase;
  let text="";
  if(!g.over){
    if(task.kind==="line")text="送茶点";
    else if(task.lamp&&g.cursor===1)text="接金星，开灯";
    else if(!g.cursor)text="选一位住客";
    else if(task.kind==="rooms"&&g.cursor===1)text="选另一间的住客";
    else text=g.labels.length===2?"任选一间，找同款":"找一样的伙伴";
  }
  p.rect(516,53,774,82,32,"#201f52e8",wrong?"#ffa28f":"#ffffff55",3);
  p.words(g.level.code+"  "+g.level.title,290,52,27,paper,275);
  p.words(text,578,52,25,paper,262);
  if(!g.over)g.labels.forEach((tag,i)=>symbol(p,tag,759+(i-(g.labels.length-1)/2)*48,52,21));
  p.words((phase+1)+" / "+g.steps.length,851,52,21);
}
if(typeof module!=="undefined")module.exports={layoutFor,roomAddress,homeState};