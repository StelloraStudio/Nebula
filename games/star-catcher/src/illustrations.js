"use strict";
const hues={H:"#ff6a8c",M:"#56bfff",F:"#bb88ff",L:"#59dc8b",G:honey,A:"#47e5d6",D:"#ffb342",S:"#fff8de",W:"#83d0ff",C:"#88edda",R:"#b0acff",P:"#a0da78",B:"#ffa068",O:"#95ebff",T:"#ff935c"};
const names={H:"心",M:"月",F:"花",L:"叶",G:"金星",A:"磁力",D:"双光",S:"羊云",W:"鲸云",C:"滑梯",R:"星雨",P:"伙伴",B:"车票",O:"泡泡",T:"彗尾"};
const palettes=[
  ["#313275","#7166af","#ffa899","#ffe490"],["#315794","#659de0","#ffceae","#fff4df"],
  ["#704587","#c376ad","#ffc395","#ffe1bd"],["#222153","#554f9b","#ae91dc","#ffcf98"],
  ["#175594","#319fcc","#8adadf","#faffa9"],["#1b535d","#47a386","#98d8a0","#ffe5a0"],
  ["#614488","#ba698f","#ffb175","#ffe594"],["#1d2459","#5552aa","#64cabc","#ffd3ac"]
];
function whale(p,x,y,k){
  p.local(x,y,k,()=>{
    p.path("M-74 7C-76 -53 -6 -63 33 -19Q60 8 75 -9Q55 -15 61 -39Q78 -38 84 -24Q91 -44 111 -39Q111 -10 88 -6Q77 48 -6 48Q-69 45 -74 7","#68b8f7",ink,4);
    p.path("M-69 14Q-19 34 46 20Q-29 74 -69 14","#d9fbff");
    p.ellipse(-18,-6,5,7,ink);p.ellipse(-15,7,9,4,"#ffafac");
    p.path("M-63 2Q-53 11 -44 3M-35 -49Q-50 -80 -63 -60M-34 -49Q-26 -80 -13 -64",null,"#deffff",5);
  });
}
function busArt(p,x,y,k,tags,color="#ffac59",wheels=[]){
  p.local(x,y,k,()=>{
    for(const d of [-1,1]){
      p.ellipse(d*62,39,23,23,ink);
      p.ellipse(d*62,39,13,13,"#b6bdd5");
    }
    p.rect(0,-7,211,95,24,color,ink,5);
    p.rect(0,23,205,9,4,paper);
    p.rect(0,-15,191,55,14,"#55456e");
    p.rect(0,-57,75,15,7,paper,ink,3);
    for(const d of [-1,1]){
      p.ellipse(d*90,23,7,7,honey);
      if(wheels[d<0?0:1])symbol(p,wheels[d<0?0:1],d*62,41,17);
    }
    tags.forEach((v,i)=>{
      const ax=(i-(tags.length-1)/2)*Math.min(50,180/tags.length);
      if(v)symbol(p,v,ax,-15,19);else p.rect(ax,-15,34,32,8,"#9f99bc");
    });
  });
}
function symbol(p,tag,x,y,r){
  p.local(x,y,r/20,()=>{
    const hue=hues[tag]||honey;
    p.ellipse(0,0,20,20,hue,0,paper,2);
    switch(tag){
      case "H":p.path("M0 13C-31 -5 -8 -20 0 -7C8 -20 31 -5 0 13",paper,ink,2);break;
      case "M":p.path("M5 -14C-8 -7 -3 9 13 7C-3 26 -27 -8 5 -14",paper,ink,2);break;
      case "F":
        for(let i=0;i<5;i++)p.local(0,0,1,()=>p.ellipse(0,-9,5.6,7,paper),i*Math.PI*.4);
        p.ellipse(0,0,5,5,honey);break;
      case "L":p.path("M-10 10Q-15 -11 13 -13Q14 13 -10 10L6 -5",paper,ink,2);break;
      case "A":p.path("M-9 -10V3A9 9 0 0 0 9 3V-10",null,ink,7);break;
      case "D":p.words("+2",0,0,21,ink);break;
      case "S":
        for(let i=-1;i<=1;i++)p.ellipse(i*10,1,8,8,"#b88465");
        p.ellipse(0,0,11,12,"#af7957");p.ellipse(0,-9,13,6,"white");
        for(const d of [-1,1])p.ellipse(5*d,0,2,2,ink);break;
      case "W":whale(p,-3,1,.19);break;
      case "C":p.path("M-11 -12Q-10 15 13 10",null,ink,6);break;
      case "R":for(const d of [-1,0,1])p.star(d*10,d?5:-7,7,false);break;
      case "P":symbol(p,"H",-7,-3,10);symbol(p,"H",7,4,10);break;
      case "B":busArt(p,0,1,.16,["H","M"]);break;
      case "O":p.ellipse(0,0,14,14,"#76bdff",0,paper,2);p.ellipse(-5,-6,5,3,paper,-.5);break;
      case "T":p.path("M-9 5L14 -15L6 10Z",paper);p.star(-5,5,10,false);break;
      default:p.star(0,0,15,false);
    }
  });
}
function skyObject(p,a,x,y,r){
  const tag=a.tag;
  if(a.style==="slow")p.ellipse(x,y,r*1.24,r*1.24,"#a4f5ff80",0,paper,3);
  if(a.style==="fast")p.local(x,y,r/38,()=>p.path("M-21 -10L0 -64L21 -10Z","#ff8c56"));
  if(tag==="D"||tag==="A"){
    for(const f of [1.06,1.23])p.ellipse(x,y,r*f,r*f,null,0,hues[tag],3);
  }
  p.star(x,y,r,tag==="G"||!tag);
  if(tag&&tag!=="G")symbol(p,tag,x,y,r*.67);
}
function pennants(p,tags,y){
  p.path("M-110 "+y+"q110 34 220 0",null,paper,3);
  tags.forEach((v,i)=>{
    const x=(i-(tags.length-1)/2)*35;
    p.local(x,y+17*(1-(x/110)**2),1,()=>{
      p.path("M-17 0H17V25L0 40L-17 25Z",hues[v]||"#766c98",ink,2);
      if(v)symbol(p,v,0,15,12);
    });
  });
}
function mosaic(p,id,n){
  const columns=id==="cabin"?2:3,rows=id==="dress"?1:2;
  const w=198/columns,h=rows===1?98:144/rows;
  p.rect(0,0,208,h*rows+10,9,"#a9daed",paper,4);
  if(id==="cabin")p.cottage(0,9,.54,3,0);
  else if(id==="rover"){
    p.rect(-15,-15,82,73,18,"#ffd468",ink,5);
    p.rect(-15,-23,54,36,9,"#72acde",ink,3);
    p.rect(0,19,168,41,14,"#6b8edf",ink,4);
    for(const d of [-1,1]){
      p.ellipse(48*d,41,25,25,ink);p.star(d*48,41,17,false);
    }
    p.path("M58 0V-44",null,ink,4);p.star(58,-48,15);
  }else ["H","M","H"].forEach((tag,i)=>symbol(p,tag,(i-1)*66,0,27));
  for(let i=n;i<columns*rows;i++){
    const x=(i%columns-(columns-1)/2)*w,y=(Math.floor(i/columns)-(rows-1)/2)*h;
    p.rect(x,y,w,h,4,"#4c466c",i===n?honey:paper,i===n?5:1);
    symbol(p,id==="dress"?"HMH"[i]:i>=3&&id==="rover"?"M":"G",x,y,16);
  }
}
function roomArt(p,rooms,lamp=false){
  p.rect(0,39,26,93,6,"#995f4f",ink,4);
  p.ellipse(0,-8,114,73,"#5ab683",0,ink,4);
  rooms.forEach(([tag,matched],i)=>{
    const x=(i-(rooms.length-1)/2)*102;
    p.rect(x,5,96,64,13,matched?"#ffe381":"#874e55",ink,4);
    p.path("M"+(x-52)+" -24l52 -43 52 43Z","#f87e61",ink,3);
    if(tag)symbol(p,tag,x-20,5,19);
    if(matched)symbol(p,tag,x+20,5,19);else p.ellipse(x+20,5,13,13,"#322d56");
  });
  if(lamp){p.glow(0,-50,37);p.star(0,-52,17,false)}
}
function cloud(p,x,y,k){
  p.local(x,y,k,()=>p.path("M-70 20C-88 18 -86 -24 -50 -17C-34 -61 19 -57 28 -21Q69 -33 67 0Q97 14 67 20Z","#fff8e9"));
}
function cameraArt(p,n){
  if(n>0)p.path("M-48 83L0 11L48 83",null,ink,10);
  if(n>1)p.path("M0 11V84",null,paper,6);
  if(n>2)p.rect(0,-14,157,94,17,"#fc9582",ink,5);
  if(n>3)p.rect(0,-65,63,21,7,honey,ink,4);
  if(n>4)p.ellipse(0,-15,39,39,paper,0,ink,4);
  if(n>5){p.ellipse(0,-15,28,28,"#496899");p.ellipse(-8,-25,10,7,"#b5edff")}
}
function choiceRow(p,tags,y,r=17){
  const gap=Math.min(r*2.35,200/Math.max(1,tags.length-1));
  tags.forEach((tag,i)=>symbol(p,tag,(i-(tags.length-1)/2)*gap,y,r));
}
function paradeCart(p,wheels,festive,decorations=[]){
  for(const d of [-1,1]){
    p.ellipse(63*d,44,28,28,ink);
    p.ellipse(63*d,44,19,19,"#9f97bd");
    const symbolId=wheels[d<0?0:1];
    if(symbolId)symbol(p,symbolId,63*d,44,16);
    else p.ellipse(63*d,44,8,8,ink);
  }
  if(festive){
    p.path("M-91 3V-71L-48 -42L0 -84L48 -42L91 -71V3Z","#e86497",ink,4);
    for(const j of [-1,0,1])p.star(90*j,j?-71:-84,14,false);
    choiceRow(p,decorations,-30,18);
  }else{
    p.path("M-75 -6Q-62 -68 -19 -68H15L50 -21L95 -8V7H-90Z","#ef8448",ink,5);
    p.path("M-48 -27L-34 -55H8L30 -27Z","#a7edff",ink,3);
  }
  p.path("M-111 -14H111L97 29H-97Z",festive?"#ffa9be":"#ffcf6a",ink,5);
  for(const d of [-1,1])p.ellipse(91*d,6,9,10,paper);
  if(festive)for(let k=-2;k<=2;k++)p.twinkle(k*32,7,10,paper);
}
