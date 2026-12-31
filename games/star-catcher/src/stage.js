"use strict";
const samples=[0,10,17,23,29,34,41,47];
const levelsWithVisibleSceneProgress=new Set([
  "cabin","hearts","swap","trim","flags","rover",
  "bubbles","comets","charge","motors","petals","dress"
]);
function tileArt(canvas,entry,complete,works){
  const c=canvas.getContext("2d");c.scale(2,2);
  const p=painter(c);
  const shades=palettes[entry.chapter];
  const bg=c.createLinearGradient(0,0,0,122);
  bg.addColorStop(0,shades[0]);bg.addColorStop(1,shades[2]);
  c.fillStyle=bg;c.fillRect(0,0,288,122);
  for(let i=1;i<=13;i++)p.twinkle(i*71%288,12+i*37%100,4,paper);
  p.ellipse(177,134,211,38,"#392e6155");
  p.local(144,64,.59,()=>exhibit(p,entry,[],works[entry.id]||[],true));
  if(complete)p.twinkle(57,78,15,honey);
}
function displayChoices(game,history){
  return history.filter(r=>r.kind==="pick"||r.bus&&game.steps[r.phase].captain&&!r.slot||
    r.kind==="pair"&&!r.slot||r.kind==="rooms"&&r.slot<2).map(r=>r.tag);
}
function promptFor(game){
  if(game.over)return "完成啦";
  const s=game.task;
  if(s.route)return [...s.options].map(k=>names[k]).join("    /    ");
  if(s.bus)return s.captain&&!game.cursor?"选车长":"看亮框接乘客";
  if(s.kind==="magnet")return game.charged?(s.double?"站中间，试试双收":"把金星放进青色范围"):"先接青磁星";
  if(s.kind==="motors")return game.labels.length===1?"看哪边还缺电":"金色和蓝色分别充电";
  if(s.kind==="power")return "双光亮两格";
  if(s.kind==="rooms")return ["选第一位","再选一位","先帮哪一间？","再补另一间"][game.cursor];
  if(s.kind==="pair")return !game.cursor?"选一位朋友":s.lamp&&game.cursor===1?"接金星开灯":"找同款朋友";
  if(s.kind==="rain")return s.speed==="mixed"?"先接快到的":"接够就好";
  if(s.path==="curve"&&s.kind==="line")return "看滑梯出口";
  if(s.path==="drift")return "看弯线的终点";
  if(game.level.id==="tide")return s.speed==="slow"?"泡泡":"彗尾";
  return game.level.tip;
}
function taskStrip(p,g,age){
  const phase=g.over?g.phase-1:g.phase,s=g.steps[phase];
  const progress=g.over?s.n:g.cursor;
  const delta=g.event?.wrong&&age<.65;
  if(g.level.chapter===5)return treePrompt(p,g,delta);
  const seq=s.bus?g.sequence:"";
  p.rect(516,53,774,82,32,"#201f52db",delta?"#ffafa0":"#ffffff55",3);
  p.words(g.level.code+"   "+g.level.title,307,50,29,paper,314);
  const step=Math.min(56,300/s.n);
  for(let i=0;i<s.n;i++){
    const x=632+(i-(s.n-1)/2)*step;
    const active=i===progress;
    if(active)p.rect(x,51,step*.94,51,12,"#ffc24b55",paper,3);
    if(seq&&seq[i]!=="?"){
      symbol(p,seq[i],x,51,18);
      if(i<progress)p.words("✓",x+13,68,22,"#8effc8");
    }else if(i<progress)p.star(x,51,16,false);
    else p.ellipse(x,51,8,8,"#ffffff55",0,paper,2);
  }
  const remaining=g.steps.filter((v,j)=>j>=phase&&v.route).length;
  const segments=g.steps.length+remaining;
  if(segments>1)p.words((phase+1)+" / "+segments,837,53,22);
  p.words(age<.62&&!g.event?.star?(delta?"看盆上的图案":"再试一次"):promptFor(g),560,119,23);
}
function stageArt(p,g,scene,t){
  const entry=g.level,history=g.receipts.slice(0,scene.landed);
  const route=history.filter(r=>r.route).map(r=>r.tag);
  const chapter=entry.chapter;
  p.sky(.33,t,chapter);
  if(chapter===5)return treeScene(p,g,history,scene,t);
  const last=history.at(-1),s=g.steps[last?.phase||0];
  const showMotors=g.task?.kind==="motors"||s.kind==="motors";
  const u=scene.reaction;
  const beat=Math.sin(u*Math.PI);
  const departed=last?.bus&&last.slot+1===s.n;
  const dx=departed&&u<1&&!prefs.reduce?255*u*u:0;
  if(chapter===2){
    for(let i=0;i<5;i++)p.local(1006+49*Math.cos(i*1.257),290+49*Math.sin(i*1.257),.77,()=>p.ellipse(0,0,19,19,"#ffe4be55",0,paper,2));
    p.ellipse(1006,290,29,29,"#ffcfb3",0,ink,3);
    for(const i of [-1,1])for(const j of [-1,1])p.ellipse(1006+9*i,290+9*j,4,4,ink);
  }
  if(chapter===3){
    p.path("M-12 330H1132",null,"#61566d",25);
    for(let x=0;x<1120;x+=77)p.rect(x,330,38,4,1,"#fff7b2");
    p.rect(1007,290,7,76,3,ink);
    p.ellipse(1007,239,37,37,"#ffe599",0,ink,4);
    busArt(p,1007,239,.29,[]);
  }
  if(chapter===6&&!route.length){
    for(const [x,y,k] of [[968,242,1],[1050,302,.68]])p.local(x,y,k,()=>{
      for(let j=0;j<8;j++)p.local(0,0,1,()=>p.rect(0,39,20,20,3,"#a3bdd5"),j*Math.PI/4);
      p.ellipse(0,0,39,39,"#a3bdd5");p.ellipse(0,0,17,17,"#473c68");
    });
  }
  if(chapter===7)p.string(971,176,.68,Math.min(8,history.length));
  if(chapter===1){cloud(p,1004,288,1.12);cloud(p,1093,244,.71)}
  if(chapter===4){
    p.path("M0 428Q140 407 280 428T560 428T840 428T1120 428V630H0Z","#249bc29a");
    for(let i=0;i<13;i++)p.ellipse((i*93+Math.sin(t)*8)%1120,574+i%4*11,26,2,"#a4f6ef99");
  }

  const choices=entry.id==="festival"?route:displayChoices(g,history);
  const departedDone=departed&&u===1&&!g.over;
  if(departed&&!prefs.reduce&&u===1&&g.over){
    p.local(141,250,1,()=>choiceRow(p,[...last.sequence],0,21));
  }else p.local(141-dx,250-6*beat,1,()=>{
    if(departedDone&&g.task.bus)busArt(p,0,0,.98,Array(g.task.n).fill(null));
    else if(s.bus&&entry.id==="festival"&&!departedDone)busArt(p,0,0,.98,[...last.sequence].map((v,i)=>i<=last.slot?v:null));
    else exhibit(p,entry,history,choices,false,t,g.task?.kind==="motors"?g.task:s);
  });
  if(!s.bus&&!showMotors&&!levelsWithVisibleSceneProgress.has(entry.id)){
    const recent=history.filter(r=>r.phase===last?.phase).slice(-6);
    p.local(140,383,1,()=>choiceRow(p,recent.map(a=>a.tag),0,16));
  }
  if(g.charged&&!route.length){
    p.local(965,366,1,()=>symbol(p,"A",0,0,24));
  }
  if(beat>0&&last){
    const [x,y]=arrivalPoint(g,last);
    p.glow(x,y,30+beat*38);
    for(let j=0;j<5;j++)p.twinkle(x+Math.cos(j*1.257)*(26+u*24),y+Math.sin(j*1.257)*(26+u*24),10*beat);
  }
  if(g.task?.kind==="rooms"||g.task?.kind==="pair"){
    if(g.room.length&&!g.over&&g.level.id==="festival"){
      p.local(985,251,.9,()=>roomArt(p,g.room.map(tag=>[tag,g.matched.includes(tag)]),g.task.lamp&&g.cursor===2));
    }
  }else if(route.length)p.local(982,358,1.15,()=>choiceRow(p,route,0,22));
}
function arrivalPoint(g,r){
  if(g.level.chapter===5)return roomAddress(g,r);
  const id=g.level.id;
  const task=g.steps[r.phase];
  if(["cabin","rover","dress"].includes(id)&&task.kind!=="motors"){
    const columns=id==="cabin"?2:3;
    return [141+(r.slot%columns-(columns-1)/2)*198/columns,250+(id==="dress"?0:r.slot<columns?-36:36)];
  }
  if(r.bus)return [141+(r.slot-(task.n-1)/2)*Math.min(50,180/task.n),242];
  if(r.kind==="motors"){
    const column=g.receipts.filter(v=>v.phase===r.phase&&v.slot<r.slot&&v.tag===r.tag).length;
    const [x,y]=motorCell(r.tag,column,task.n/2);
    return [141+x,250+motorBoardY(id)+y];
  }
  if(id==="hearts"||id==="trim"||id==="swap")return [141+(r.slot%2-.5)*87,250+(r.slot<2?-34:34)];
  if(id==="charge")return [141+(r.slot-3.5)*23,250];
  if(id==="stamps")return [141+(r.slot-1.5)*199/4,241];
  if(id==="bubbles"||id==="comets")return [141+(r.slot-(g.level.total-1)/2)*42,r.slot%2?224:258];
  if(r.kind==="pair"&&id!=="festival")return r.tag==="G"?[141,200]:[141+(r.slot===0?-20:20),255];
  if(r.kind==="pick"&&!r.route&&id==="flags")return [141+(r.slot-2.5)*35,244];
  if(r.kind==="rooms"){
    const seats=g.receipts.filter(v=>v.phase===r.phase&&v.slot<2);
    return [141+(seats[0]?.tag===r.tag?-50:50)+(r.slot<2?-20:20),255];
  }
  if(r.kind==="magnet"&&!r.gain)return [141,174];
  return [141,250];
}
function routeLine(p,a,hint){
  const x=sx(a.x);
  if(a.path){
    let d="";
    for(let i=0;i<=36;i++){
      const u=i/36;
      d+=(i?"L":"M")+sx(pathX(a,u))+" "+(rim-300+300*u);
    }
    p.path(d,null,"#39285477",17);
    p.path(d,null,a.cross?hues[a.tag]:"#fff9cdce",9);
  }
  p.ellipse(x,rim,48,10,"#fff6",0,hint?honey:paper,hint?5:3);
  if(hint)p.twinkle(x,rim-22,14);
}
function basinMark(p,g,x,age){
  if(g.over)return;
  const tags=g.labels;
  if(g.charged){
    const width=2*g.radius*unit;
    p.rect(x,rim,width,48,8,"#30ffda55","#a4fff8",4);
    for(const d of [-1,1])p.rect(x+d*width/2,rim,5,60,2,"#40efcc");
    if(g.task.double)p.twinkle(sx((g.items[0].x+g.items[1].x)/2),rim-37,16);
  }
  if(tags.length===1&&tags[0]==="G"&&!g.charged&&g.task.kind!=="motors")return;
  p.rect(x,rim+37,tags.length===2?111:63,51,20,"#503766",age<.58?honey:paper,3);
  tags.forEach((v,i)=>symbol(p,v,x+(i-(tags.length-1)/2)*50,rim+37,21));
}
function journeyPhoto(p,g,works){
  const e=g.level;
  p.sky(.47,0,e.chapter);
  p.words(e.title,560,71,55);
  const program=g.receipts.filter(r=>r.route).map(r=>r.tag);
  const tags=e.id==="festival"?program:g.choices;
  p.local(755,294,1.66,()=>exhibit(p,e,g.receipts,tags,true));
  p.bunny(328,376,1.38,-.08,true);
  if(e.id==="moontrip"||e.id==="festival"){
    p.local(324,138,1.04,()=>pennants(p,works.flags||[..."HMHMHM"],-10));
    p.hedgehog(135,425,1.08,{hug:true});
    p.local(145,251,1,()=>choiceRow(p,works.clouds||["S","W"],0,21));
  }
  if(g.trips&&e.id!=="festival"){
    p.rect(757,461,190,43,20,"#242153cc");
    p.words(g.trips+" 班到站",757,461,25);
  }
  if(e.id==="festival"&&program.includes("P")){
    const friends=g.receipts.filter(r=>r.kind==="pair"&&r.slot===0).map(r=>r.tag);
    p.local(362,458,1,()=>choiceRow(p,friends,0,19));
  }
}
