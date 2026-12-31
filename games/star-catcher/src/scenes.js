"use strict";
function motorBoardY(id){
  return id==="dress"?108:0;
}
function motorCell(tag,column,capacity){
  const gap=capacity===3?43:49;
  return [23+(column-(capacity-1)/2)*gap,tag==="G"?-21:21];
}
function motorBoard(p,entry,history,complete){
  const capacity=entry.steps.find(step=>step.kind==="motors").n/2;
  p.local(0,motorBoardY(entry.id),1,()=>{
    p.rect(103,0,18,37,5,paper,ink);
    p.rect(0,0,201,97,16,"#41375d",paper,4);
    for(const tag of ["G","M"]){
      const amount=complete?capacity:history.filter(r=>r.kind==="motors"&&r.tag===tag).length;
      const [,y]=motorCell(tag,0,capacity);
      symbol(p,tag,-70,y,17);
      for(let column=0;column<capacity;column++){
        const [x]=motorCell(tag,column,capacity);
        const filled=column<amount;
        p.rect(x,y,35,28,5,filled?hues[tag]:"#51486d",filled?undefined:hues[tag],2);
      }
    }
  });
}

// A single illustrator feeds cards, live scenery and the current run's postcard.
// Position and scale are supplied by the caller. Local scene bounds are ±116 × ±100.
function exhibit(p,entry,history,choices,complete,t=0,step=null){
  const id=entry.id,part=entry.number%6;
  const n=complete?entry.total:history.length;
  const last=history.at(-1);
  const pos=last?.phase??0;
  const segment=history.filter(a=>a.phase===pos);
  const score=segment.reduce((a,r)=>a+r.gain,0);
  const display=choices.length?choices:[];
  if(entry.chapter===1){
    if(id==="bend"){
      cloud(p,-24,-48,.78);
      p.path("M-60 -42Q-40 65 84 54",null,"#685684",24);
      p.path("M-60 -42Q-40 65 84 54",null,"#9eeaea",17);
      for(let i=0;i<4;i++){
        const u=(i+1)/4,x=-60+40*u+104*u*u,y=-42+214*u-118*u*u;
        if(i<n)p.star(x,y,16,false);else p.ellipse(x,y,6,6,paper);
      }
    }else if(id==="breeze"){
      cloud(p,20,-42,.6);
      p.path("M-104 51Q-52 27 0 51T104 51",null,"#afefff",15);
      p.local(-65+Math.min(n,5)*26,27,.73,()=>{
        p.path("M-66 -5L-28 33H32L64 -5Z","#fc8c68",ink,4);
        p.path("M-39 -6L0 -71L37 -6Z",paper,ink,4);p.star(0,-29,14);
      });
    }else if(id==="lens"){
      if(!n)cloud(p,0,45,1.1);
      cameraArt(p,n);
    }else{
      const slots=id==="clouds"?2:id==="panorama"?3:4;
      const defaults=id==="panorama"?"SWS":"SWSW";
      const photos=display.length?display:complete?[...defaults].slice(0,slots):[];
      p.rect(0,0,226,124,14,paper,ink,4);
      p.rect(0,-8,209,94,8,"#9ccef9");
      cloud(p,-44,27,.56);cloud(p,59,17,.51);
      for(let i=0;i<slots;i++){
        const x=(i-(slots-1)/2)*(199/slots);
        if(photos[i])symbol(p,photos[i],x,-9,Math.min(37,89/slots));
        else p.ellipse(x,-8,14,14,"#65619488");
      }
      if(id==="panorama")for(let i=0;i<Math.min(n,3);i++)p.star((i-1)*40,51,14);
      if(id==="clouds"&&!complete)choiceRow(p,segment.filter(r=>!r.route).map(r=>"G"),81,13);
    }
    return;
  }
  if(id==="cabin"||id==="rover"||id==="dress"){
    mosaic(p,id,n);
    if(id==="dress"&&(complete||step?.kind==="motors"))motorBoard(p,entry,history,complete);
    return;
  }
  if(entry.chapter===2){
    if(id==="flags"){
      const flags=complete&&!display.length?[..."HMHMHM"]:Array.from({length:6},(_,i)=>display[i]);
      pennants(p,flags,-34);
      p.path("M-55 54Q7 38 55 54L81 74L53 79L35 63Q0 77 -55 67Z","#ee6576",ink,3);
    }else{
      const pattern=id==="hearts"?"HHHH":id==="swap"?"HHMM":"MMMM";
      p.rect(0,0,200,147,19,id==="trim"?"#544682":"#ffe1bc",ink,4);
      for(let i=0;i<4;i++){
        const x=(i%2-.5)*87,y=i<2?-34:34;
        p.rect(x,y,75,60,10,i<n?hues[pattern[i]]:"#7d729b",paper,2);
        if(i<n)symbol(p,pattern[i],x,y,24);else p.ellipse(x,y,10,10,"#b7b6d6");
      }
      if(id==="trim")p.string(0,-99,.57,n*2);
    }
    return;
  }
  if(entry.chapter===3||id==="tickets"){
    const plan=entry.steps[complete?entry.steps.length-1:pos]||entry.steps[0];
    const line=complete?(last?.sequence||plan.pattern.replaceAll("?","H")):last?.sequence||plan.pattern;
    const seated=[...line].map((tag,i)=>complete||i<segment.length?tag:null);
    if(id==="stay")p.path("M-103 61H103M-80 61V82M80 61V82",null,ink,9);
    if(id==="moontrip")p.ellipse(74,-58,36,36,"#fff9a4");
    if(id==="transfer"||id==="express")p.rect(-71,-70,58,27,6,hues[line[0]]||paper,ink);
    busArt(p,0,7,.98,seated,id==="express"?hues[line[0]]:hues[["G","W","L","M","F","H"][part]]);
    const captains=display.length?display:complete&&plan.captain?["H","M"]:[];
    if(captains.length)choiceRow(p,captains,-77,18);
    else if(entry.steps.length>1)for(let i=0;i<entry.steps.length;i++)p.ellipse((i-(entry.steps.length-1)/2)*28,86,8,8,complete||i<pos||i===pos&&segment.length===line.length?honey:"#544769");
    return;
  }
  if(entry.chapter===4){
    p.path("M-108 50Q-78 20 -54 50T0 50T54 50T108 50",null,"#8ff5ff",18);
    if(id==="bubbles"||id==="comets"){
      for(let i=0;i<entry.total;i++){
        const x=(i-(entry.total-1)/2)*42,y=i%2?-26:8;
        if(i<n)symbol(p,id==="bubbles"?"O":"T",x,y,22);
        else p.ellipse(x,y,15,15,"#a3ebff77",0,paper,2);
      }
    }else{
      whale(p,-9,10+Math.sin(t*2)*4,.94);
      if(id==="surf"){
        for(let side=0;side<2;side++)if(n>=(side+1)*3){
          p.local(side?72:-72,-44,.58,()=>p.path("M-54 21Q-38 -45 11 -24Q53 -16 29 13Q17 -19 -4 -1Q-19 18 2 21Z","#84edff",paper,4));
        }
      }else if(id==="show"){
        for(let i=0;i<3;i++)if(complete||n>=4*(i+1)){
          for(let j=0;j<7;j++)p.twinkle((i-1)*69+Math.cos(j*.9)*25,-65+Math.sin(j*.9)*25,8,[paper,honey,"#f587cf"][i]);
        }
      }else if(id==="tide")choiceRow(p,display.length?display:complete?["O","T"]:[],-66,23);
      else for(let j=0;j<n;j++){
        const a=Math.PI*(j+1)/(entry.total+1);
        p.ellipse(Math.cos(a)*92,-18-Math.sin(a)*(id==="surf"?39:75),7,10,"#afffff");
      }
    }
    return;
  }
  if(entry.chapter===5||id==="parade"){
    let rooms=[],light=false;
    const occupants=history.filter(r=>["pair","rooms"].includes(r.kind));
    const current=occupants.at(-1)?.phase;
    const group=occupants.filter(r=>r.phase===current);
    if(complete){
      const heads=display.length?display:[id==="leaves"?"L":"H","M"];
      rooms=heads.slice(-2).map(tag=>[tag,true]);
      light=["lamp","houseparty"].includes(id);
    }else if(group[0]?.kind==="rooms"){
      rooms=[0,1].map(i=>[group[i]?.tag,group.slice(2).some(r=>r.tag===group[i]?.tag)]);
    }else{
      rooms=[[group[0]?.tag,group.length>1&&group.at(-1).tag===group[0].tag]];
      light=group.some(r=>r.tag==="G");
    }
    if(complete&&id==="neighbors"){
      p.local(0,-37,.57,()=>roomArt(p,(display.length?display:["H","M"]).slice(0,2).map(tag=>[tag,true])));
      p.local(0,40,.57,()=>roomArt(p,rooms));
    }else roomArt(p,rooms,light);
    if(id==="houseparty"||id==="parade"){
      if(id==="houseparty"){
        p.rect(0,76,205,15,7,"#ffab69",ink,3);
        for(let i=0;i<2;i++)if(complete||segment.filter(r=>r.kind==="line").length>i){
          p.rect(i*96-48,58,27,22,6,paper,ink);p.ellipse(i*96-48,50,12,4,"#bf8148");
        }
      }else p.path("M-91 46Q-70 102 106 64",null,"#ffdd9b",14);
    }
    else if(id==="visitor"||id==="neighbors"&&!complete)choiceRow(p,display,79,14);
    return;
  }
  if(entry.chapter===6){
    const wheels=display.length?display:id==="wheels"&&complete?["A","D"]:[];
    if(id==="motors"||id==="trial"&&(complete||step?.kind==="motors")){
      motorBoard(p,entry,history,complete);
    }else if(id==="charge"){
      p.rect(103,0,18,37,5,paper,ink);
      p.rect(0,0,201,97,16,"#41375d",paper,4);
      const filled=complete?8:score;
      for(let i=0;i<8;i++)p.rect((i-3.5)*23,0,17,68,5,i<filled?honey:"#706385");
      symbol(p,"D",0,-68,23);
    }else{
      paradeCart(p,wheels,false);
      const capacity=id==="wheels"?4:step?.n||entry.steps[0].n;
      const slots=Math.min(6,capacity);
      for(let i=0;i<slots;i++)p.ellipse((i-(slots-1)/2)*26,6,10,10,complete||!last?.route&&i<score?"#fffcef":"#5f597e");
      choiceRow(p,id==="trial"?["D","A","M"]:id==="wheels"?wheels:part===1?["G","A","G"]:["A"],-79,18);
    }
    return;
  }
  if(id==="petals"){
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4;
      if(i<n)symbol(p,"F",Math.cos(a)*64,Math.sin(a)*64,28);
      else p.ellipse(Math.cos(a)*64,Math.sin(a)*64,18,18,"#ffd1f2aa");
    }
    p.star(0,0,33);
  }else{
    const program=display.filter(v=>"CRPBAD".includes(v));
    const options=program.length?program:complete?(id==="festival"?["C","P","D"]:["C","R"]):[];
    const light=options[2];
    paradeCart(p,[light,light],true,options);
    if(options[0]==="C")cloud(p,-49,78,.75);
    if(options[0]==="R")p.path("M-100 71Q-45 95 0 71T100 71",null,"#65e1ff",14);
  }
}
