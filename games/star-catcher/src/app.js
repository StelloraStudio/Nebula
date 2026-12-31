"use strict";
const stage=document.getElementById("stage"), screenBox=stage.parentElement;
const controls=document.getElementById("controls"), view=document.getElementById("view");
const ctx=view.getContext("2d");
ctx.scale(2,2);
let outro=0, motion;
const art=painter(ctx);
const preview=["localhost","127.0.0.1","[::1]",""].includes(location.hostname)&&new URLSearchParams(location.search).get("test")==="1";
let storage;
try{storage=window.localStorage}catch{}
const systemMotion=matchMedia("(prefers-reduced-motion: reduce)");
const shelf=hillShelf(storage,preview,systemMotion.matches);
systemMotion.addEventListener?.("change",e=>{
  prefs.reduce=e.matches;
  if(e.matches&&run)run.receipts.forEach(r=>r.still=true);
});
const prefs=shelf.state;
const done=i=>prefs.cleared.includes(hills[i].id);
const countDone=()=>hills.filter((_,i)=>done(i)).length;
let chapter=0,difficultyOrigin="world",soundOrigin="world";
let mode="world",index=0,run,pausedByResize=false,drag=null,spin=false,scale=1;
let clock=0,previous=performance.now(),photoURL="";
const gameSound=createGameSound(prefs,()=>mode);
const keys=new Set();
let detailsOpen=false;
const icons={
  replay:"M6 15A13 13 0 1 1 8 27M5 6V16H15",
  levels:"M5 5H15V15H5ZM21 5H31V15H21ZM5 21H15V31H5ZM21 21H31V31H21Z",
  save:"M18 4V23M10 15L18 23L26 15M5 24V31H31V24",
  stats:"M5 30V18H10V30ZM16 30V6H21V30ZM27 30V12H32V30Z",
  close:"M7 7L29 29M29 7L7 29",
  audio:"M3 13H10L18 6V30L10 23H3Z M23 12Q30 18 23 24 M28 7Q39 18 28 29",
  mute:"M3 13H10L18 6V30L10 23H3Z M23 13L33 23M23 23L33 13",
  pause:"M11 7V29H14V7ZM23 7V29H26V7Z",
  back:"M5 18L18 6L31 18M9 15V31H27V15M16 31V22H20V31"
};
function button(label,x,y,w,h,act,style="",icon=""){
  const b=document.createElement(typeof act==="string"?"a":"button");
  b.className=style;b.style.cssText="left:"+x+"px;top:"+y+"px;width:"+w+"px;height:"+h+"px";
  b.title=label;b.setAttribute("aria-label",label);
  if(icon in icons)b.innerHTML='<svg viewBox="0 0 36 36"><path d="'+icons[icon]+'"/></svg>';
  else{
    if(icon){const mark=document.createElement("em");mark.textContent=icon;b.append(mark)}
    b.append(label);
  }
  if(typeof act==="string"){b.href=act;b.download="小兔接星星-"+run.level.title+".png"}
  else b.onclick=()=>{if(!b.isConnected)return;unlock();act();if(act!==openSound&&act!==soundToggle)tone(540,.07)};
  controls.append(b);
  return b;
}
function unlock(){
  gameSound.unlock();
}
function tone(hz,duration){
  gameSound.tone(hz,duration);
}
function soundToggle(){
  prefs.quiet=!prefs.quiet;
  unlock();gameSound.sync();tone(560,.13);shelf.save();menu();
  controls.querySelector(".sound-mute")?.focus();
}
function openSound(){
  soundOrigin=mode;
  go("sound");
  controls.querySelector("input")?.focus();
}
function closeSound(){
  go(soundOrigin);
  gameSound.previewMusic(false);
  controls.querySelector('[aria-label="声音设置"]')?.focus();
}
function volumeControl(panel,label,key){
  const row=document.createElement("label");
  const caption=document.createElement("span");
  caption.textContent=label;
  const slider=document.createElement("input");
  slider.type="range";slider.min="0";slider.max="100";slider.step="1";slider.value=prefs[key];
  slider.setAttribute("aria-label",label);
  const value=document.createElement("span");
  value.textContent=prefs[key]+"%";
  value.setAttribute("aria-hidden","true");
  slider.oninput=()=>{
    prefs[key]=Number(slider.value);
    value.textContent=slider.value+"%";
    unlock();
    if(key==="musicVolume")gameSound.previewMusic(true);
    else gameSound.sync();
  };
  slider.onchange=()=>{
    if(key==="effectsVolume")tone(540,.12);
    shelf.save();
  };
  row.append(caption,slider,value);panel.append(row);
}
function menu(){
  controls.replaceChildren();
  if(mode==="sound"){
    const panel=document.createElement("div");
    panel.className="sound-panel";
    volumeControl(panel,"背景音乐","musicVolume");
    volumeControl(panel,"游戏音效","effectsVolume");
    controls.append(panel);
    button(prefs.quiet?"开启声音":"静音",430,467,216,68,soundToggle,"sound-mute");
    button("完成",690,467,216,68,closeSound,"hot");
    return;
  }
  if(mode==="difficulty"||mode==="arcade"){
    button("返回",54,52,80,68,()=>go(mode==="difficulty"?difficultyOrigin:"world"),"tool","back");
    if(mode==="difficulty"){
      challenge.modes.forEach((m,i)=>{
        button(m.name+"   ·   最多 "+m.limit+" 颗",560,203+i*121,485,80,()=>{
          prefs.difficulty=i;shelf.save();go(difficultyOrigin);
        },prefs.difficulty===i?"hot big":"big",prefs.difficulty===i?"✓":"");
      });
    }else{
      button("自由星雨",323,351,310,76,()=>start(-1),"big","▶");
      button("星雨挑战",797,351,310,76,()=>start(-2),"hot big","▶");
    }
  }
  if(mode==="world"&&document.body.dataset.lobby!=="offline"){
    button("返回大厅",54,52,80,68,()=>location.assign("../../index.html"),"tool","back");
  }
  if(mode==="world"||mode==="map"){
    const world=mode==="world";
    const next=hills.findIndex((_,i)=>!done(i));
    const grid=document.createElement("div");
    grid.className=world?"levels world":"levels";
    controls.append(grid);
    const entries=world?chapters:hills.slice(chapter*6,chapter*6+6);
    const localNext=hills.findIndex((v,i)=>v.chapter===chapter&&!done(i));
    entries.forEach((v,i)=>{
      const idx=world?samples[i]:v.number;
      const title=world?v:v.title;
      const complete=world?hills.slice(i*6,i*6+6).every(a=>done(a.number)):done(idx);
      const highlight=world?Math.floor(next/6)===i:localNext===idx;
      const card=document.createElement("button");
      card.className="level"+(complete?" cleared":highlight?" recommended":"");
      card.setAttribute("aria-label",title);
      card.title=(i+1)+" · "+title+(complete?" ✓":"");
      const picture=document.createElement("canvas");
      picture.width=576;picture.height=244;
      picture.setAttribute("aria-hidden","true");
      if(idx<6)drawTile(picture,idx);
      else tileArt(picture,hills[idx],complete,prefs.works);
      const number=document.createElement("em");
      number.textContent=world?"第 "+(i+1)+" 章":v.code;
      const caption=document.createElement("span");
      caption.textContent=title;
      card.append(picture,number,caption);
      if(world){
        const dots=document.createElement("span");
        dots.className="stops";
        const levels=hills.slice(i*6,i*6+6);
        dots.setAttribute("aria-hidden","true");
        for(const level of levels){
          const dot=document.createElement("i");
          if(done(level.number))dot.className="passed";
          dots.append(dot);
        }
        card.append(dots);
        card.title=title+" · 已通关 "+levels.filter(l=>done(l.number)).length+" / 6";
      }else if(complete){
        const medals=document.createElement("span");
        medals.className="medals";
        const count=medalCount(v);
        medals.textContent="★".repeat(count);
        card.title=title+" · "+count+" 颗纪念星";
        card.append(medals);
      }
      card.setAttribute("aria-description",card.title);
      card.onclick=()=>{
        unlock();
        if(world){chapter=i;go("map")}else start(idx);
        tone(540,.07);
      };
      grid.append(card);
    });
    if(!world)button("主题地图",112,52,190,64,()=>go("world"),"dark","‹");
    if(world){
      button(challenge.modes[prefs.difficulty].name,218,563,245,66,()=>{difficultyOrigin=mode;go("difficulty")},"dark","⚙");
      button("星雨乐园",902,563,245,66,()=>go("arcade"),"dark","★");
    }else button(challenge.modes[prefs.difficulty].name,204,564,224,62,()=>{difficultyOrigin=mode;go("difficulty")},"dark","⚙");
    const resume=world?next:localNext;
    button(resume<0?"再玩一次":countDone()?"继续旅行":"开始旅行",560,564,282,76,
      ()=>start(resume<0?(world?0:chapter*6):resume),"hot big","▶");
  }
  if(mode==="play"){
    if(run.level.arcade)button("结束",75,52,112,68,endSession,"dark");
    else button("选关",54,52,80,68,()=>go("map"),"tool","back");
    button("暂停",958,52,80,68,togglePause,"tool","pause");
  }
  if(mode==="pause"){
    button("继续玩",560,274,310,68,togglePause,"hot big","▶");
    button("重新开始",560,370,310,63,()=>start(index));
    if(run.level.arcade)button("结束并结算",560,463,310,63,endSession);
    else button("返回选关",560,463,310,63,()=>go("map"));
  }
  if(mode==="result"){
    button("再玩一次",210,552,92,84,()=>start(index),"","replay");
    button(run.level.arcade?"星雨乐园":"选关",330,552,92,84,()=>go(run.level.arcade?"arcade":"map"),"","levels");
    const last=index===47||run.level.arcade;
    button(last?"主题地图":"下一关",560,552,282,84,()=>last?go("world"):start(index+1),"hot big","▶");
    button(detailsOpen?"收起成绩":"成绩详情",790,552,92,84,()=>{
      detailsOpen=!detailsOpen;menu();render();
    },"tool",detailsOpen?"close":"stats");
    button("保存合影 PNG",910,552,92,84,photoURL,"tool","save");
    const replace=!preview&&(run.flowers.length?run.flowers.join()!==prefs.garden.join():
      run.choices.length&&run.choices.join()!==prefs.works[run.level.id]?.join());
    if(replace&&!detailsOpen)button("用这张",870,441,146,59,()=>{shelf.finish(run,true);menu()},"dark");
  }
  button("声音设置",1054,52,80,68,openSound,"tool",prefs.quiet?"mute":"audio");
}
function go(next){
  mode=next;keys.clear();drag=null;
  gameSound.sync();
  previous=performance.now();menu();render();
}
function start(i){
  const level=i<0?challenge.arcade(i===-2):hills[i];
  outro=0;index=i;chapter=level.chapter;
  run=new HillRun(level,prefs.difficulty);
  motion=new RabbitMotion(run.x);go("play");
}
function endSession(){
  run.endArcade();
  shelf.finish(run);
  finish();
}
function togglePause(){
  if(mode==="play")go("pause");
  else if(mode==="pause")go("play");
}
function fit(){
  const {clientWidth:w,clientHeight:h}=screenBox;
  const rotated=h>w;
  const size=Math.min(Math.max(w,h)/1120,Math.min(w,h)/630);
  pausedByResize=rotated!==spin||Math.abs(scale-size)>.13;
  scale=size;spin=rotated;
  // The centered control deck stays inside the safe area; the canvas bleeds past it.
  const safe=screenBox.getBoundingClientRect();
  const wide=w+2*Math.max(safe.left,innerWidth-safe.right);
  const tall=h+2*Math.max(safe.top,innerHeight-safe.bottom);
  const width=Math.ceil((spin?tall:wide)/size),height=Math.ceil((spin?wide:tall)/size);
  const density=Math.min(2,4096/Math.max(width,height));
  view.style.width=width+"px";view.style.height=height+"px";
  view.width=Math.ceil(width*density);view.height=Math.ceil(height*density);
  ctx.setTransform(density,0,0,density,view.width/2-560*density,view.height/2-315*density);
  stage.style.transform="translate(-50%,-50%) rotate("+(spin?90:0)+"deg) scale("+scale+")";
  stage.style.setProperty("--target",44/scale+"px");
  if(mode==="play"&&pausedByResize)togglePause();
}
function aim(e){
  const box=stage.getBoundingClientRect();
  const x=spin?(e.clientY-box.top)/box.height:(e.clientX-box.left)/box.width;
  run.move(50+(1120*x-560)/unit);
}
view.onpointerdown=e=>{
  if(mode!=="play"||run.over||drag!==null)return;
  unlock();drag=e.pointerId;
  if(e.isTrusted)view.setPointerCapture(drag);
  aim(e);
};
view.onpointermove=e=>{if(mode==="play"&&!run.over&&drag===e.pointerId)aim(e)};
view.onlostpointercapture=view.onpointercancel=view.onpointerup=e=>{if(e.pointerId===drag)drag=null};
window.onkeydown=e=>{
  if(mode==="sound"&&e.key==="Escape"){
    e.preventDefault();
    if(!e.repeat)closeSound();
    return;
  }
  if(!["play","pause"].includes(mode))return;
  if(e.key==="Escape"||e.key===" "&&e.target.tagName!=="BUTTON"){
    e.preventDefault();if(!e.repeat)togglePause();
  }else if(mode==="play"&&!run.over&&["ArrowRight","ArrowLeft"].includes(e.key)){
    e.preventDefault();unlock();
    keys.add(e.key);
    if(!e.repeat)run.move(run.x+(e.key==="ArrowRight"?2.4:-2.4));
  }
};
window.onkeyup=e=>keys.delete(e.key);
window.onblur=()=>{
  if(mode==="play")togglePause();
  if(mode==="sound"){
    if(soundOrigin==="play")soundOrigin="pause";
    gameSound.previewMusic(false);
  }
};
document.onvisibilitychange=()=>{
  if(document.hidden)window.onblur();
  gameSound.sync();
};

// Paint a close-up once per visit. Level order and hit areas belong to the grid.
function drawTile(canvas,i){
  const c=canvas.getContext("2d");
  c.scale(2,2);
  const p=painter(c),lit=done(i);
  const shade=c.createLinearGradient(0,0,0,122);
  shade.addColorStop(0,["#7768b2","#494786","#5799ab","#282659","#ba718b","#463380"][i]);
  shade.addColorStop(1,["#ffbd91","#dc9c84","#ffdda1","#537f9a","#ffd896","#ca81ae"][i]);
  c.fillStyle=shade;c.fillRect(0,0,288,122);
  for(const [x,y] of [[57,45],[93,21],[202,32],[230,60],[254,35],[35,70]]){
    p.twinkle(x,y,5,"#fff9d6c9");
  }
  p.ellipse(74,132,174,56,"#548e89");
  p.ellipse(211,143,212,59,"#396e78");
  p.ellipse(90,166,208,69,"#368073");
  switch(i){
    case 0:
      p.cottage(144,64,.47,lit?3:0,0);
      break;
    case 1:
      p.ellipse(212,30,18,18,"#fff3b7");
      stoneRoad(p,roads.map,lit?5:0);
      break;
    case 2:
      p.flower(66,86,.74,"bell");
      p.hedgehog(131,68,1.18,{hug:lit});
      p.picnic(218,78,.86,!lit);
      break;
    case 3:
      p.local(77,48,1.13,()=>p.flies(0,0,lit?6:1,0));
      break;
    case 4:
      (prefs.garden.length?prefs.garden:["bell","sun","bell","sun"]).forEach((v,j)=>{
        p.flower(60+j*56,62+10*Math.cos(j*2),1.14,v);
      });
      break;
    case 5:
      p.string(144,0,.7,lit?8:0);
      p.bunny(144,89,.40,0,true);
      p.hedgehog(218,98,.51);
      p.star(74,76,20);
      break;
  }
}
function medalCount(level){
  return done(level.number)?Math.max(1,prefs.medals[level.id]?.filter(Boolean).length||0):0;
}
function mapView(t){
  const world=mode==="world";
  art.sky(world?.61:.28,t,world?0:chapter);
  const entries=world?hills:hills.slice(chapter*6,chapter*6+6);
  const count=entries.filter(v=>done(v.number)).length;
  const earned=entries.reduce((sum,v)=>sum+medalCount(v),0);
  const title=world?"小兔接星星":chapters[chapter];
  art.words(title,560,61,46,"#433262");
  art.words(title,560,57,46);
  if(world){
    art.rect(219,52,222,58,29,"#232053aa");
    art.words("通关  "+count+" / 48",219,52,25);
  }else{
    art.words("第 "+(chapter+1)+" 章",302,54,28,honey);
    art.words("通关  "+count+" / 6",907,562,28,paper);
  }
  art.rect(864,52,252,58,29,"#232053bb");
  art.star(770,51,18,false);
  art.words("纪念星  "+earned+" / "+entries.length*3,888,52,23,paper,193);
}
const unit=8.6;
const sx=n=>560+(n-50)*unit;
const rim=473;
const windowPos=(x,y,k,i)=>[x+72*(i-1)*k,y+43*k];
// Endpoints extend the path past its five stones. The curve goes through each center.
const roads={
  map:{size:.74,points:[[13,121],[54,99],[96,88],[138,83],[180,81],[222,91],[276,127]]},
  play:{size:1,points:[[118,277],[182,309],[153,356],[93,389],[46,432],[40,487],[101,568]]},
  photo:{size:1.75,points:[[68,483],[166,456],[274,407],[378,365],[493,350],[606,359],[702,395]]}
};
function stoneRoad(p,{size,points},lit,pulse=0){
  let d="M"+points[0];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],prev=points[i-2]||a,next=points[i+1]||b;
    const start=a.map((v,k)=>v+(b[k]-prev[k])/6);
    const end=b.map((v,k)=>v-(next[k]-a[k])/6);
    d+=" C"+start+" "+end+" "+b;
  }
  p.ellipse(...points.at(-1),27*size,27*size,"#61465788");
  p.path(d,null,"#61465788",54*size);
  p.path(d,null,"#c9a187",48*size);
  p.ellipse(...points.at(-1),24*size,24*size,"#c9a187");
  points.slice(1,-1).forEach(([x,y],i)=>{
    const on=i<lit,flash=i===lit-1?pulse:0;
    p.local(x,y,size,()=>{
      p.ellipse(0,5,25,16,"#52485e");
      if(on)p.glow(0,0,45+22*flash);
      p.ellipse(0,0,24,15,on?honey:"#706887",0,on?paper:"#ffe1b3",2.5);
      p.twinkle(0,0,10+6*flash,on?paper:"#ada5be");
    });
  });
}
const flowerPos=i=>[48+i*49,298];
// Six walks, each starting only after the star reaches the animal.
const trail=[[71,191],[130,196],[187,213],[210,257],[167,289],[108,303],[76,354]];
function picnicWalk(p,n,u){
  p.path("M-12 142 Q241 125 287 318 Q272 421 154 440 L-12 463Z","#559675");
  p.path("M-12 155 Q213 139 269 311 Q283 397 179 421 Q98 441 -12 436Z","#7ab681");
  p.ellipse(57,217,20,20,"#f4db99a0");
  p.path("M57 217Q255 228 198 300Q167 318 108 335Q76 350 76 386",null,"#f4db99a0",40);
  for(let i=1;i<trail.length;i++){
    const [x,y]=trail[i];
    for(const side of [-1,1]){
      const px=x+side*7,py=y+30+side*4;
      const tint=i<=n?honey:"#906951";
      p.ellipse(px,py,4,6,tint);
      for(const toe of [-1,0,1])p.ellipse(px+toe*4,py-7+Math.abs(toe)*2,1.8,2,tint);
    }
  }
  p.flower(57,271,.84,"bell");
  p.flower(24,320,.62,"sun");
  const [ax,ay]=trail[Math.max(0,n-1)], [bx,by]=trail[n];
  const last=n===6;
  const f=n?Math.min(1,u/(last?.6:1)):1;
  const ease=f*f*(3-2*f);
  const x=ax+(bx-ax)*ease,y=ay+(by-ay)*ease;
  const lift=last?Math.max(0,(u-.6)/.4):0;
  p.picnic(173,353,1.02,!lift);
  p.hedgehog(x,y,1.08,{stride:Math.sin(f*Math.PI*4),look:n===5?ease:0,hug:lift>=1});
  if(lift>0&&lift<1)p.apple(173-74*lift,342+44*lift-43*Math.sin(Math.PI*lift),1);
}
// Each receipt owns one destination, regardless of which task is active now.
function destination(id,number){
  const i=number-1;
  switch(id){
    case "wake": return windowPos(142,239,.91,i);
    case "stones": return roads.play.points[number];
    case "hedgehog": return [trail[i][0],trail[i][1]-22];
    case "fireflies": return bugPos(69,277,i,1.48);
    case "garden": return flowerPos(i);
    case "dusk":
      if(i<3)return windowPos(124,313,.68,i);
      if(i<7)return bugPos(935,277,i-3);
      return [146,197];
  }
}
function landscape(t,scene){
  const p=art,n=scene.landed,u=scene.reaction;
  const pulse=Math.sin(Math.PI*u);
  const growth=n? n-(1-u)**3:0;
  p.sky(index===1?growth/5:.62,t);
  if(index===0){
    p.cottage(142,239,.91,n,t,u);
  }else if(index===1){
    p.ellipse(111,315,154,54,"#6dae8b");
    stoneRoad(p,roads.play,n,pulse);
    p.cottage(118,220,.65,3,t);
  }else if(index===2){
    picnicWalk(p,n,u);
  }else if(index===3){
    p.local(69,277,1.48,()=>p.flies(0,0,n,t,6,u));
  }else if(index===4){
    for(let i=0;i<4;i++){
      const [x,y]=flowerPos(i);
      p.ellipse(x,y+31,23,9,"#614b51");
      if(i<n){
        const scale=.94*(i===n-1?1-(1-u)**3+.14*pulse:1);
        p.flower(x,y+31-35*scale,scale,run.flowers[i]);
      }
    }
  }else{
    p.string(146,153,.81,n===8?Math.ceil(8*Math.min(1,u*2)):0);
    p.flies(935,277,Math.max(0,n-3),t,4,n<=7?u:1);
    p.cottage(124,313,.68,Math.min(3,n),t,n<=3?u:1);
  }
  if(n&&u<1){
    const [x,y]=destination(run.level.id,n);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,r=17+u*44;
      p.twinkle(x+r*Math.cos(a),y+r*Math.sin(a),pulse*10);
    }
  }
}
function playView(t){
  const p=art;
  const scene=sceneAt(run,outro,prefs.reduce);
  if(run.level.arcade){
    p.sky(.55,t,4);
    whale(p,131,310+Math.sin(t*2)*6,1.23);
    p.words("第 "+(run.round+1)+" 波",154,165,27);
    if(run.level.limited){
      p.rect(975,171,190,48,22,"#30234fbf");
      p.words("剩余 "+run.lives+" 次",975,171,26,honey);
    }
  }else if(chapter)stageArt(p,run,scene,t);else landscape(t,scene);
  const x=sx(run.x), age=run.event?run.t+outro-run.event.time:10;
  const good=!!run.event?.star;
  if(run.level.arcade){
    p.rect(536,52,716,74,33,"#201f52db");
    p.words(run.level.title+"    "+run.hits+" 颗     最高连击 "+run.bestCombo,536,52,30);
    p.words(run.over?"":run.want?"找"+names[run.want]:promptFor(run),560,116,24);
  }else if(chapter)taskStrip(p,run,age);
  else {
  p.rect(483,53,684,79,33,"#272152bb","#ffffff55",2);
  p.words("1-"+(index+1)+"  "+run.level.title,315,53,31,paper,306);
  for(let i=0;i<run.level.total;i++){
    const px=514+i*36;
    if(i<run.hits)p.star(px,52,16,false);
    else p.ellipse(px,52,10,10,"#fff4",0,paper,2);
  }
  const task=run.over?"最后一颗，送到啦！":index===5?["接三颗，点亮小屋","接四颗，唤醒萤火虫","去右边，点亮晚会"][run.phase]:run.level.tip;
  p.words(run.over&&scene.flights.length?"星星出发啦！":age<.75&&!good?"没关系，再试一次":task,560,120,23);
  }
  const visible=run.items.filter(a=>a.born<=run.t+.000001);
  for(const a of visible){
    if(chapter){
      routeLine(p,a,run.guide&&(!run.want||a.tag===run.want));
      continue;
    }
    const dx=sx(a.x);
    const guide=run.guide&&a===run.items[0]&&index!==4;
    p.ellipse(dx,rim,48,10,"#fff6",0,guide?honey:paper,3);
    if(index===1){
      for(const sign of [-1,1])p.ellipse(dx+sign*10,rim-19+sign*5,7,14,"#fff8d8",sign*.2);
    }
    if(guide&&Math.abs(dx-x)>halfBasin*unit){
      p.local((x+dx)/2,rim+45,1,()=>p.path("M-30 -9H6V-22L34 0L6 22V9H-30Z",honey,"#805133",3),dx>x?0:Math.PI);
    }
    if(a.tag==="X"||a.tag==="Y"){
      const sign=a.x<50?-1:1;
      p.rect(dx+sign*142,rim-40,78,79,26,"#fff5cd");
      p.flower(dx+sign*142,rim-53,1.1,a.tag==="X"?"bell":"sun");
    }
  }
  const combo=run.combo>=2;
  if(combo){
    p.rect(x,rim+7,2*halfBasin*unit+9,21,10,honey);
    p.rect(946,115,163,38,17,"#38224eb3");
    p.words("连击 × "+run.combo,946,115,23,honey,150);
    if(run.combo>=8&&!prefs.reduce){
      ["#ff91af","#ffdd6e","#89fed5"].forEach((color,i)=>{
        p.path("M"+(x-95)+" "+(rim+78+i*5)+"q95 22 190 0",null,color,4);
      });
    }
    for(let i=0;i<(run.combo>=5?2:run.combo>=3?1:0);i++){
      const d=x>560?-1:1;
      p.star(x+d*(126+i*42),rim+58+Math.sin(t*5+i)*6,18);
    }
  }
  const pose=motion.pose(run.t+outro,age,good,combo,prefs.reduce);
  const bounce=RabbitMotion.rebound(run.rejection,run.t+outro,prefs.reduce);
  if(bounce&&!good&&!prefs.reduce)pose.look=-6;
  if(chapter&&run.charged&&!prefs.reduce)pose.ear=-.19;
  if(run.combo>=5&&!prefs.reduce)pose.ear+=.12*Math.sin(t*8);
  if(run.event?.double&&age<.54&&!prefs.reduce)pose.lift+=9*Math.sin(Math.PI*age/.54);
  if(prefs.works.flags?.length)pose.scarf=hues[prefs.works.flags[0]];
  p.bunny(x,rim,unit*halfBasin/90,0,run.over||pose.happy,.86,pose);
  if(chapter)basinMark(p,run,x,age);
  if(chapter&&good&&age<.55&&(run.event.double||run.receipts.at(-1)?.gain===2)){
    p.words("+2",x+123,rim-40,34,honey);
  }
  ctx.save();ctx.beginPath();ctx.rect(0,0,1120,rim);ctx.clip();
  if(bounce&&bounce.alpha>0){
    const {travel,rise,alpha,size,tilt}=bounce;
    ctx.save();
    ctx.globalAlpha=alpha;
    p.local(sx(run.rejection.x)+travel,rim-rise,1,()=>{
      skyObject(p,run.rejection,0,0,size);
    },tilt);
    ctx.restore();
  }
  for(const a of visible){
    const u=Math.max(0,Math.min(1,(run.t-a.born)/a.fall));
    const dx=sx(pathX(a,u)),dy=rim-300+u*300;
    if(!prefs.reduce)p.glow(dx,dy,68);
    if(chapter)skyObject(p,a,dx,dy,run.rain&&visible.length>=4?31:39);
    else{
      p.star(dx,dy,39);
      if(a.tag==="X"||a.tag==="Y")p.flower(dx+(a.x<50?62:-62),dy-12,.93,a.tag==="X"?"bell":"sun");
    }
  }
  ctx.restore();
  if(bounce&&!good){
    const impact=sx(run.rejection.x);
    const strength=prefs.reduce?1:Math.max(0,1-bounce.age/.32);
    if(strength){
      p.rect(impact,rim+6,64*strength,9,4,"#ff957c",paper,2);
      for(const side of [-1,1]){
        p.local(impact+side*34,rim-7,strength,()=>{
          p.path("M0 0l"+side*15+" -17",null,paper,5);
        });
      }
    }
    if(!run.over&&run.labels.length===1){
      p.rect(x,rim+37,69,57,23,null,paper,4);
      symbol(p,run.labels[0],x,rim+37,22);
    }
  }
  for(const flight of scene.flights){
    const receipt=run.receipts[flight.number-1];
    const [tx,ty]=run.level.arcade?[131,302]:chapter?arrivalPoint(run,receipt):destination(run.level.id,flight.number);
    const ox=sx(flight.source);
    if(receipt.kind==="magnet"&&receipt.tag==="G"&&flight.u<.35)
      p.path("M"+ox+" "+rim+"L"+sx(receipt.center)+" "+rim,null,"#6bfff7",8);
    for(let i=5;i>=0;i--){
      const u=flight.u-i*.028;
      if(u<0)continue;
      const px=ox+(tx-ox)*u,py=rim+(ty-rim)*u-112*Math.sin(Math.PI*u);
      if(i)p.twinkle(px,py,11-i*1.6,honey);
      else {
        p.glow(px,py,46);
        if(chapter===5&&receipt.tag!=="G")symbol(p,receipt.tag,px,py,23-5*u);
        else p.star(px,py,25-9*u,false);
      }
    }
  }
  if(run.level.id==="trial"&&run.doubles){
    p.glow(139,320,44);p.star(139,320,18,false);
  }
  if(mode==="pause"){
    p.rect(560,315,view.clientWidth,view.clientHeight,0,"#1b1638b8");
    p.rect(560,308,466,449,53,"#3d3567","#fff4cb",5);
    p.words("休息一下",560,143,40);
    const [second,third]=challenge.goals(run.level.id);
    p.words(run.level.arcade?run.profile.name:"★ "+second+"    ★ "+third,560,201,22,honey,425);
  }
}
const photo=document.createElement("canvas");
photo.width=1680;photo.height=945;
// A postcard is built from this run. Only the party invites earlier creations.
function postcard(p,game,garden){
  const n=game.receipts.length;

  p.sky(game.level.id==="stones"?1:.58,0);
  switch(game.level.id){
    case "wake":
      p.cottage(400,315,1.49,n,0);
      p.bunny(779,375,1.35,-.11,true);
      break;
    case "stones":
      stoneRoad(p,roads.photo,n);
      p.bunny(786,342,1.34,.16,true);
      break;
    case "hedgehog":
      p.bunny(370,381,1.39,.12,true);
      p.hedgehog(680,365,2.5,{hug:true});
      p.picnic(905,408,1.8,false);
      for(let i=0;i<n;i++)p.star(419+i*53,218-51*Math.sin(Math.PI*i/(n-1)),21,false);
      break;
    case "fireflies":
      p.bunny(560,393,1.39,0,true);
      game.receipts.forEach((v,i)=>{
        const x=i<3?174+i*103:740+(i-3)*103;
        const y=275+(v.place-50)*2.3+(i%2)*84;
        p.glow(x,y,96);
        p.local(x,y,2.5,()=>p.flies(0,0,1,0,1));
      });
      break;
    case "garden":
      p.bunny(560,350,1.33,-.14,true);
      game.flowers.forEach((v,i)=>{
        const x=[192,343,777,928][i],y=i===0||i===3?298:374;
        p.ellipse(x,y+94,78,22,"#234e57");
        p.flower(x,y,2.7,v);
      });
      break;
    case "dusk":
      p.cottage(241,329,1.03,3,0);
      p.string(555,138,1.36,n);
      p.flies(825,263,4,0,4);
      p.hedgehog(702,435,1.35);
      p.bunny(524,430,1.19,0,true);
      (garden.length?garden:["bell","sun","sun","bell"]).forEach((v,i)=>p.flower(804+65*i,405+18*(i%2),1.46,v));
      break;
  }
  p.words(game.level.title,560,68,54);
}
function postcardFooter(p){
  const seconds=Math.ceil(run.t);
  const duration=Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
  p.rect(560,575,1120,110,0,paper);
  p.rect(560,575,3,52,1,"#e6cead");
  p.star(302,573,29,false);
  p.words("× "+run.hits,431,574,41,ink,161);
  p.ellipse(631,574,24,24,"#fffdf6",0,ink,4);
  p.path("M631 560V574L642 581",null,ink,4);
  p.words(duration,761,574,41,ink,162);
}
function resultPanel(p,top){
  const stats=[
    ["接到",run.hits],["漏接",run.misses],["误接",run.wrong],
    ["最高连击",run.bestCombo],["用时",Math.ceil(run.t)+" 秒"]
  ];
  const width=760,cell=width/stats.length;
  const height=run.level.arcade?86:116;
  p.rect(560,top+height/2,width,height,25,paper);
  stats.forEach(([label,value],i)=>{
    const x=560+(i-2)*cell;
    if(i)p.rect(x-cell/2,top+40,2,47,1,"#e7d5bd");
    p.words(label,x,top+20,22,"#745768",cell-24);
    p.words(String(value),x,top+53,33,ink,cell-24);
  });
  if(run.level.arcade)return;
  p.rect(560,top+78,width-54,2,1,"#e7d5bd");
  const goals=challenge.goals(run.level.id);
  const awards=run.awards;
  for(let i=0;i<2;i++){
    const text=(awards[i+1]?"★  ":"")+goals[i];
    p.words(text,370+380*i,top+97,23,awards[i+1]?"#975317":"#775d6b",350);
  }
}
function finish(){
  detailsOpen=false;
  const g=photo.getContext("2d");g.setTransform(1.5,0,0,1.5,0,0);
  const p=painter(g);
  if(run.level.arcade){
    p.sky(.6,0,4);
    p.words(run.level.title,560,72,47);
    p.bunny(323,354,1.35,0,true);
    whale(p,713,289,1.82);

  }else{
    if(chapter)journeyPhoto(p,run,prefs.works);else postcard(p,run,prefs.garden);
    const won=run.awards.filter(Boolean).length;
    p.rect(118,62,182,60,30,"#211d49bb");
    for(let i=0;i<won;i++)p.star(118+55*(i-(won-1)/2),62,21,false);
  }
  postcardFooter(p);
  photoURL=photo.toDataURL("image/png");
  go("result");tone(780,.32);
}
function render(){
  const t=prefs.reduce?0:clock;
  if(mode==="sound"){
    art.sky(.8,t,4);
    art.rect(560,315,735,450,38,"#271e56ed",paper,3);
    art.words("声音设置",560,163,43);
  }
  else if(mode==="map"||mode==="world")mapView(t);
  else if(mode==="difficulty"||mode==="arcade"){
    art.sky(.8,t,4);
    art.rect(560,310,922,480,43,"#271e56d9",paper,3);
    art.words(mode==="difficulty"?"选择难度":"星雨乐园 · "+challenge.modes[prefs.difficulty].name,560,114,39);
    if(mode==="arcade"){
      for(const [i,id] of ["free","rush"].entries()){
        const x=i?797:323,best=prefs.records[id][prefs.difficulty];
        art.words(i?"漏接或误接共五次结束":"随时结束，不限次数",x,204,28);
        art.words("最佳 "+best.hits+" 颗 · "+best.combo+" 连击",x,258,23,honey);
        art.star(x,465,36);
      }
    }
  }
  else if(mode==="result"){
    art.sky(.9,0);
    art.rect(560,315,view.clientWidth,view.clientHeight,0,"#1d164873");
    art.rect(560,253,834,477,28,paper);
    ctx.save();
    ctx.beginPath();ctx.roundRect(152,24,816,459,20);ctx.clip();
    ctx.drawImage(photo,152,24,816,459);
    ctx.restore();
    if(detailsOpen){
      art.rect(560,253,816,459,20,"#211941cb");
      art.words("本局成绩",560,144,39);
      resultPanel(art,185);
      if(run.level.arcade){
        const best=prefs.records[run.level.id][prefs.difficulty];
        art.words("个人最佳    "+best.hits+" 颗    "+best.combo+" 连击",560,316,27);
      }
    }
  }else playView(t);
  if(shelf.temporary)art.words(preview?"测试 · 不保存":"仅本页保存",119,611,20);
}
function frame(now){
  const dt=Math.max(0,Math.min(.1,(now-previous)/1000));
  previous=now;
  if(mode!=="pause")clock+=dt;
  if(mode==="play"){
    const before=sceneAt(run,outro,prefs.reduce);
    if(run.over)outro+=dt;
    else {
      const old=run.event;
      run.advance(dt,Number(keys.has("ArrowRight"))-Number(keys.has("ArrowLeft")));
      if(run.event!==old&&run.event.star){
        run.receipts.at(-1).still=prefs.reduce;
        tone(run.charged?360:run.event.double||run.receipts.at(-1).gain===2?720:465+run.hits*18,.17);
      }
      if(run.event!==old&&run.event.wrong)tone(230,.09);
      if(run.over)shelf.finish(run);
    }
    motion.update(run.x,dt);
    const after=sceneAt(run,outro,prefs.reduce);
    if(after.landed>before.landed&&!prefs.reduce)tone(680,.13);
    if(after.ready)finish();
  }
  render();
  requestAnimationFrame(frame);
}
window.addEventListener("resize",fit);
fit();stage.hidden=false;go("world");requestAnimationFrame(frame);
