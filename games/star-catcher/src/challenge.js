"use strict";
const challenge=(()=>{
  const modes=[
    {name:"轻松旅行",limit:3,rate:1.1,spread:.6,grace:2},
    {name:"星星冒险",limit:4,rate:1,spread:1,grace:1},
    {name:"闪亮挑战",limit:5,rate:.88,spread:1.24,grace:0}
  ];
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
  function profile(entry,difficulty){
    const mode=modes[difficulty];
    const part=entry.number%6;
    const rate=mode.rate*[1,.99,.96,.93,.93,.9,.9,.86][entry.chapter];
    return {...mode,part,difficulty,rate,range:[0,0,3,8,14,22][part]*mode.spread};
  }
  function tune(r){
    const {range,part,difficulty}=r.profile,s=r.task,items=r.items;
    const jitter=width=>(r.random()*2-1)*width;
    // Preserve the contrast pair, intentional pauses, and the real magnet overlap.
    if(["hearts","swap","hedgehog","stay"].includes(r.level.id))return;
    if(s.kind==="magnet"&&r.charged||r.level.id==="dusk"&&r.phase===2)return;
    if(!range&&(!difficulty||!part))return;
    if(items.length===1){
      const a=items[0];
      const delta=s.kind==="magnet"?Math.min(6,range):range;
      let x=clamp(a.x+jitter(delta),14,86);
      if(range>=8&&s.kind!=="magnet"){
        const old=r.receipts.at(-1)?.place;
        for(let i=0;i<12&&(Math.abs(x-r.x)<=12||Math.abs(x-old)<13);i++)
          x=clamp(a.x+jitter(range),14,86);
        if(Math.abs(x-r.x)<=12)x=r.x<50?76:24;
      }
      a.x=x;
      return;
    }
    // In a battery drill either reward is valid. Rotate the two open lanes so
    // parking under the first booster cannot fill the whole battery.
    if(s.kind==="power"){
      const slots=[18,50,82].filter(x=>Math.abs(x-r.x)>15);
      if(slots.length===3)slots.splice(Math.floor(r.random()*3),1);
      items.forEach((a,i)=>a.x=slots[i]+jitter(Math.min(3,range)));
      return;
    }
    const third=s.kind!=="motors"&&r.want&&r.level.chapter>=2&&difficulty>0&&
      (part>=3||difficulty===2&&part>=1)&&r.failures<2;
    if(third){
      const tag=[..."HMLF"].find(c=>!items.some(a=>a.tag===c));
      const target=items.find(a=>a.tag===r.want);
      const extra={...target,tag,x:50,from:50};
      if(s.path==="delay"){
        extra.at-=.46;extra.born-=.46;
        if(extra.born<r.t){extra.at=r.t+extra.fall+.48;extra.born=r.t+.48}
      }
      items.push(extra);
    }
    const ordered=items.slice().sort((a,b)=>a.x-b.x);
    const amplitude=Math.min(range,third?12:18);
    const left=clamp(22+jitter(amplitude),14,third?27:35);
    const right=clamp(78+jitter(amplitude),third?73:65,86);
    const xs=third?[left,clamp(50+jitter(amplitude),left+25,right-25),right]:[left,right];
    // Choose a feasible three-lane layout before assigning the target.
    if(third&&right-left<50)xs.splice(0,3,22,50,78);
    if(r.want&&range&&s.kind!=="motors"){
      const target=ordered.find(a=>a.tag===r.want);
      const i=ordered.indexOf(target);
      const choices=xs.map((x,k)=>k).filter(k=>Math.abs(xs[k]-r.x)>12);
      const j=choices[Math.floor(r.random()*choices.length)];
      [ordered[i],ordered[j]]=[ordered[j],ordered[i]];
    }
    ordered.forEach((a,i)=>{
      a.x=xs[i];
      if(a.path)a.from=third?[18,50,82][i]:[33,67][i];
      // Cross only two routes during one late cloud choice. Offset the flights,
      // retain the same decision window at the rim.
      if(r.level.id==="panorama"&&difficulty===2&&s.kind==="pick"&&r.cursor===1){
        a.from=i?22:78;
        a.cross=true;
        if(i===1){a.born+=a.fall*.39;a.fall*=.61}
      }
    });
  }
  function rain(start,speed,r){
    const {limit,rate,range}=r.profile;
    const mixed=speed==="mixed";
    const cycle=limit*2;
    const drops=[];
    let x=r.x<50?78:22;
    let time=start;
    for(let i=0;i<cycle;i++){
      const style=mixed?(i%2?"slow":"fast"):speed;
      const fall=({plain:3.2,slow:4.4,fast:2.65})[style]*rate;
      // Keep the fastest legal crossing above 0.58s and cap mixed overlap by the slow flight.
      const gap=Math.max(.58,mixed?4.4*rate/(limit-.05):fall/(limit-.45));
      if(i===0)time+=mixed?Math.max(2.95*rate,4.4*rate-gap):fall;
      else time+=gap;
      if(i){
        const maxMove=Math.min(42,72*(gap-.18));
        const delta=clamp(27+(r.random()-.5)*range,16,maxMove);
        const sign=x+delta>86?-1:x-delta<14?1:r.random()<.5?-1:1;
        x=clamp(x+sign*delta,14,86);
      }
      const star={x,tag:"G",at:time,born:time-fall,fall,style};
      drops.push(star);
    }
    return drops.sort((a,b)=>a.born-b.born);
  }
  function record(r,success){
    if(!success){
      r.errors.add(r.phase);
      r.clean=false;
      if(!r.rain||r.event.wrong||++r.rainSkips>r.profile.grace)r.combo=0;
      return;
    }
    r.rainSkips=0;
    r.combo++;
    r.bestCombo=Math.max(r.combo,r.bestCombo);
    if(r.event.double)r.doubles++;
  }
  function goals(id){
    switch(id){
      case "middle":return ["双收一次","双收三次",r=>r.doubles>=1,r=>r.doubles>=3];
      case "bend":case "breeze":case "lens":return ["连中三次","每个出口一次接住",r=>r.bestCombo>=3,r=>r.clean];
      case "lamp":case "houseparty":return ["连中三次","点灯后都找对",r=>r.bestCombo>=3,r=>!r.afterLampError];
      case "visitor":case "pairs":case "leaves":return ["连中三次","配对零误接",r=>r.bestCombo>=3,r=>r.wrong===0];
      case "tickets":return ["一班全对","每班全对",r=>r.errors.size<r.trips,r=>r.clean];
      case "trim":case "hearts":case "petals":return ["连中三次","不碰干扰星",r=>r.bestCombo>=3,r=>r.wrong===0];
      case "magnet":return ["连续接对三次","磁力不落空",r=>r.bestCombo>=3,r=>r.clean];
      case "trial":return ["连中四次","完成一次双收",r=>r.bestCombo>=4,r=>r.doubles>0];
      case "charge":return ["连中三次","五颗内充满",r=>r.bestCombo>=3,r=>r.hits<=5&&r.clean];
      case "hedgehog":return ["连中三次","两次原地等到",r=>r.bestCombo>=3,r=>r.waits===2];
      case "swap":return ["最多错一次","换月首次接对",r=>r.wrong<=1,r=>!r.switchError];
      case "clouds":case "tide":case "arrival":case "wheels":
        return ["连中三次","试两种路线",r=>r.bestCombo>=3,r=>new Set(r.choices).size===2];
      case "garden":case "flags":case "stamps":
        return ["连中三次","集齐两款",r=>r.bestCombo>=3,r=>new Set(r.choices).size===2];
      case "seats":case "wake":return ["连中两次","一颗不漏不错",r=>r.bestCombo>=2,r=>r.clean];
      case "transfer":case "captain":case "express":case "moontrip":
        return ["一班全对","每班全对",r=>r.errors.size<r.trips,r=>r.clean];
      case "neighbors":return ["一层全对","两层全对",r=>r.errors.size<2,r=>r.clean];
      case "festival":return ["一个节目全对","整场全对",r=>r.steps.some((s,i)=>!s.route&&!r.errors.has(i)),r=>r.clean];
      case "fireflies":case "surf":case "overtake":case "show":
        return ["连中三次","最多漏一颗",r=>r.bestCombo>=3,r=>r.misses<=1];
      default:return ["连中三次","一颗不漏不错",r=>r.bestCombo>=3,r=>r.clean];
    }
  }
  function awards(r){
    const [, ,second,third]=goals(r.level.id);
    return [r.over,r.over&&second(r),r.over&&third(r)];
  }
  const arcade=limited=>({id:limited?"rush":"free",title:limited?"星雨挑战":"自由星雨",
    chapter:4,number:29,code:"∞",arcade:true,limited,steps:[{kind:"rain",speed:"plain",n:6}]});
  function wave(i){
    const tasks=[
      {kind:"rain",speed:"mixed",n:8},
      {kind:"power",n:6},
      {kind:"rain",speed:"fast",n:7},
      {kind:"magnet",n:4,double:true},
      {kind:"order",pool:"HML",pattern:"HMLM",path:"delay",n:4}
    ];
    return tasks[(i-1)%tasks.length];
  }
  return {modes,profile,tune,rain,record,goals,awards,arcade,wave};
})();
if(typeof module!=="undefined")module.exports=challenge;
