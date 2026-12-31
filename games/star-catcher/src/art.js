"use strict";
const paper="#fff8e4", ink="#402e50", honey="#ffd861";
function bugPos(x,y,i,scale=1){
  return [x+scale*(i%3*49+(i>=3?13:0)),y+scale*(-(i%2)*23+(i>=3?45:0))];
}

function painter(c){
  const local=(x,y,k,f,a=0)=>{
    c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);f();c.restore();
  };
  function color(fill,edge,l=2){
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge){c.strokeStyle=edge;c.lineWidth=l;c.stroke()}
  }
  function path(d,fill,edge,l){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(edge){c.strokeStyle=edge;c.lineWidth=l||2;c.stroke(p)}
  }
  function ellipse(x,y,w,h,fill,a=0,edge,l){
    c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);color(fill,edge,l);
  }
  function rect(x,y,w,h,r,fill,edge,l){
    c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);color(fill,edge,l);
  }
  function grad(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,h);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function glow(x,y,r,tint="#ffdc68"){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,tint+"b5");g.addColorStop(1,tint+"00");
    ellipse(x,y,r,r,g);
  }
  function words(s,x,y,size,fill=paper,max=900){
    c.font="900 "+size+"px 'Microsoft YaHei',sans-serif";c.textAlign="center";c.textBaseline="middle";
    c.fillStyle=fill;c.fillText(s,x,y,max);
  }
  function twinkle(x,y,r,col=paper){
    local(x,y,r,()=>path("M0 -1Q.1 -.13 .8 0Q.1 .1 0 1Q-.1 .1 -.8 0Q-.1 -.13 0 -1",col));
  }
  function smile(x,y,k,happy,blink=false){
    local(x,y,k,()=>{
      for(const d of [-1,1]){
        ellipse(d*22,5,6,3.8,"#ff9b96");
        if(blink)ellipse(d*14,-1,4,1.3,ink);
        else if(happy)local(d*14,0,1,()=>path("M-4 0Q0 -7 4 0",null,ink,3));
        else {ellipse(d*14,-2,3.5,5,ink);ellipse(d*14-1,-3,1,1,white)}
      }
      path("M-5 4Q0 11 5 4",null,ink,2.4);
    });
  }
  const white="#fff";
  function star(x,y,r,face=true){
    local(x,y,r/42,()=>{
      const d="M-9 -32Q0 -51 9 -32L16 -19L33 -16Q50 -14 37 0L25 12L27 29Q30 46 14 38L0 31L-15 38Q-31 45 -27 27L-25 12L-37 0Q-50 -14 -32 -16L-16 -19Z";
      path(d,grad(-30,40,"#fff9a3","#ffda44","#ff9c2f"),"#a96332",6);
      path(d,null,"#fff9d3",3.5);
      if(face)smile(0,5,.88,false);
      ellipse(-18,-10,7,3,white,-.4);
    });
  }
  function bunny(x,y,k,turn=0,happy=false,head=1,pose={}){
    const {lean=0,ear=0,lift=0,step=0,look=0,wave=0,wag=0,face=1}=pose;
    local(x,y,k,()=>{
      ellipse(0,68,95-lift,13,"#192e524d");
      for(const d of [-1,1]){
        ellipse(d*44+step*d*9,56+d*step*10-lift*.45,26,15,paper,step*d*.35,ink,4);
      }
      local(0,-lift,head,()=>{
        for(const d of [-1,1]){
          // Pivot at the root so both ears stay attached during a reversal.
          local(27*d,-52,1,()=>{
            ellipse(0,-27,20,58,paper,0,ink,4);
            ellipse(0,-29,9,39,"#ffb7b2");
          },.2*d+turn+ear*(1+d*.14));
        }
        ellipse(0,-29,70,53,paper,0,ink,4);
        smile(lean*27,-31-look,1.8,happy,pose.blink);
      },lean);
      if(pose.face){
        local(0,0,1,()=>{
          c.scale(-face,1);
          const tail=96+Math.abs(lean)*115;
          const tip=12+ear*62+step*4;
          path("M48 5 Q76 "+(30+tip)+" "+tail+" "+tip+
            " l-5 -9 8 -10 Q81 "+(10+tip)+" 47 -9Z",pose.scarf||"#f56868",ink,3);
        });
        rect(0,-2,111,12,6,pose.scarf||"#f56868",ink,2);
      }
      path("M-86 0L-73 47Q-71 57 -52 57H52Q71 57 73 47L86 0Z",grad(0,60,"#ffcd72","#e77941"),ink,4);
      for(let i=-3;i<=3;i++)path("M"+i*20+" 7L"+i*17+" 54",null,"#bd5e3b77",4);
      rect(0,8,180,16,8,honey,ink,3);
      for(const d of [-1,1]){
        const raise=d===1?wave:0;
        ellipse(72*d+raise*10+wag*6,15-raise*38,13,11+raise*5,paper,wag*.4,ink,3);
      }
      star(0,32,18,false);
    });
  }
  function flower(x,y,k,type){
    local(x,y,k,()=>{
      path("M0 0Q5 16 0 35",null,"#286954",5);
      ellipse(-7,24,12,5,"#88d079",.72);ellipse(10,18,11,5,"#b5df70",-.5);
      if(type==="sun"){
        for(let i=0;i<9;i++)local(0,0,1,()=>ellipse(0,-12,6,10,honey),i*.698);
        ellipse(0,0,10,10,"#ac552c");
      }else{
        path("M0 7Q-5 -24 -15 -10M0 12Q8 -9 14 0",null,"#286954",4);
        for(const [a,b] of [[-14,-7],[14,2]])local(a,b,1,()=>path("M-12 8Q-8 -17 0 -13Q9 -13 12 8Q5 4 0 10Q-6 4 -12 8",paper,"#91b6cc",2));
      }
    });
  }
  function apple(x,y,k){
    local(x,y,k,()=>{
      path("M0 -10Q-3 -19 3 -23",null,"#5b3940",3);
      ellipse(7,-18,8,4,"#9ed967",-.45,ink,1.3);
      path("M0 -11C-22 -22 -21 16 -5 16Q0 14 5 16C21 16 22 -22 0 -11Z","#f74e53",ink,2);
      ellipse(-8,-5,2.4,4,"#ffddbd",.5);
    });
  }
  function picnic(x,y,k,full=true){
    local(x,y,k,()=>{
      ellipse(0,29,49,9,"#14364166");
      path("M-26 0C-30 -58 30 -58 26 0",null,ink,10);
      path("M-26 0C-30 -58 30 -58 26 0",null,"#f7b76c",5);
      if(full)apple(0,-11,1);
      path("M-39 -2L-30 28H30L39 -2Z","#e39849",ink,3);
      for(const row of [10,20])rect(0,row,60,4,2,"#ffca73");
      rect(0,-2,84,12,5,"#ffdb93",ink,3);
      path("M-29 -6H4L-13 15Z",paper,"#d25852",3);
    });
  }
  function hedgehog(x,y,k,{stride=0,look=0,hug=false}={}){
    local(x,y,k,()=>{
      ellipse(0,31,49,8,"#14364166");
      for(const d of [-1,1])ellipse(20*d,28+d*stride*5,10,6,"#733e45");
      local(0,-Math.abs(stride)*5,1,()=>{
        path("M-43 19L-55 2L-46 -1L-50 -20L-37 -18L-29 -38L-20 -31L-6 -45L3 -35L18 -41L19 -27L34 -28L39 -12L46 0L34 23Q0 46 -43 19","#985054",ink,3);
        ellipse(11,5,35,25,"#ffd499");smile(12,6-look*6,1,hug);
      },stride*.09-look*.1);
      if(hug){
        apple(21,30,.92);
        for(const d of [-1,1])ellipse(21+13*d,32,6,5,"#ffd499",0,ink,1.5);
      }
    });
  }
  function cottage(x,y,k,lit,t,reveal=1){
    local(x,y,k,()=>{
      ellipse(0,94,152,20,"#173e5466");
      rect(65,-68,34,99,6,"#dd7e66",ink,4);
      rect(65,-116,45,17,5,"#fdb67b",ink,4);
      rect(0,27,232,137,19,"#ffe3a2",ink,5);
      path("M-139 -29Q-87 -56 -22 -117Q0 -136 23 -118Q90 -55 139 -29L131 -10H-130Z",grad(-110,-15,"#ff9770","#d34c5b"),ink,5);
      path("M-130 -29Q-66 -62 -7 -115",null,"#ffc690",7);
      for(let i=-3;i<=3;i++)ellipse(i*36,-13,20,10,"#ca4659");
      star(0,-61,24,false);
      for(let i=0;i<3;i++){
        const a=(i-1)*72,on=i<lit;
        rect(a,44,59,71,13,"#965551");
        rect(a,43,50,59,10,on?"#ffed86":"#54476c");
        if(on){
          const u=i===lit-1?reveal:1;
          const opening=Math.min(1,u*2.7);
          const pop=Math.max(0,(u-.21)/.79);
          glow(a,33,48+12*Math.sin(Math.PI*u));
          c.save();
          c.beginPath();c.roundRect(a-25,14,50,59,9);c.clip();
          c.translate(0,54*(1-pop)**3-5*Math.sin(Math.PI*pop));
          local(a,49+Math.sin(t*3+i)*2,.6,()=>{
            for(const d of [-1,1])ellipse(d*21,-19,10,12,["#bd7b50",paper,"#f59361"][i]);
            ellipse(0,0,32,27,["#eeb37d",paper,"#ffac72"][i]);smile(0,0,1,false);
          });
          c.restore();
          // Draw both curtains above the resident while they part.
          for(const d of [-1,1]){
            const w=25-22*opening;
            rect(a+d*(25-w/2),42,w,56,3,"#d26462");
          }
        }else path("M"+a+" 14v58m-24 -30h48",null,"#a97666",5);
        rect(a,76,63,8,4,"#be654d");
      }
    });
  }
  function sky(night,t,theme=0){
    // Fill the complete viewport with scenery. Keep actors and UI undistorted.
    c.save();

    c.setTransform(c.canvas.width/1120,0,0,c.canvas.height/630,0,0);
    c.lineJoin="round";c.lineCap="round";
    c.fillStyle=grad(0,430,...palettes[theme]);c.fillRect(0,0,1120,630);
    c.fillStyle="rgba(23,34,100,"+(.55*night)+")";c.fillRect(0,0,1120,460);
    for(let i=1;i<=86;i++){
      const x=i*347%1120,y=i*i*167%323;
      if(i%6===0)twinkle(x,y,5+Math.sin(t+i)*2,"#ffedb9");
      else ellipse(x,y,1.7,1.7,"#fffa");
    }
    c.save();
    const aspect=c.canvas.width/c.canvas.height/(1120/630);
    c.translate(962,132);
    c.scale(Math.min(1,1/aspect),Math.min(1,aspect));
    glow(0,0,126);ellipse(0,0,54,54,"#fff3b7");
    c.restore();
    for(const [x,y,k] of [[120,114,.9],[347,191,.5],[900,179,.82],[721,113,.42]]){
      local(x+Math.sin(t*.3)*6,y,k,()=>path("M-100 0Q-85 -19 -45 -17C-34 -62 35 -66 43 -28Q83 -36 106 0Z","#ffe2d553"));
    }
    path("M0 300Q145 166 321 312Q473 205 638 302Q893 142 1120 278V630H0Z","#74699e");
    path("M0 330Q209 249 460 352Q635 209 878 333Q1040 211 1120 263V630H0Z","#436989");
    for(let i=0;i<35;i++){
      const x=i*35-35,y=328+Math.sin(i*.62)*28;
      local(x,y,.44+i*39%11*.045,()=>path("M0 -113L-32 -54H-20L-45 -8H-27L-57 46H57L27 -8H45L20 -54H32Z",i%2?"#295b72":"#336477"));
    }
    path("M0 322Q305 299 548 402Q898 272 1120 328V630H0Z",grad(306,630,"#71bd91","#267e78","#204561"));
    path("M0 453Q243 363 548 454Q837 525 1120 383V630H0Z",grad(398,630,"#54a98a","#21686b","#184261"));
    for(let i=1;i<110;i++){
      const x=i*89%1120,y=398+i*311%244;
      ellipse(x,y,2,6,"#b2d88155",.56);ellipse(x-4,y,2,5,"#b2d88155",-.53);
    }
    for(const x of [0,1120]){
      for(let i=0;i<6;i++)ellipse(x+(x?-1:1)*i*23,616+Math.sin(i)*31,57,79,i%2?"#226062":"#24536a");
    }
    c.restore();
  }
  function string(x,y,k,count){
    local(x,y,k,()=>{
      path("M-160 0Q0 102 160 0",null,"#523a60",5);
      for(let i=0;i<8;i++){
        const u=(i+.5)/8,a=320*u-160,b=204*u*(1-u)+12;
        if(i<count){glow(a,b,35);star(a,b,14,false)}
        else ellipse(a,b,7,10,"#e4d7cb99");
      }
    });
  }
  function flies(x,y,n,t,total=6,flash=1){
    for(let i=0;i<total;i++){
      const [a,base]=bugPos(x,y,i);
      const b=base+Math.sin(t*2+i)*6;
      const lit=i<n;
      if(lit)glow(a,b,i===n-1?39+24*Math.sin(Math.PI*flash):39);
      ellipse(a-6,b-6,7,4,"#fff8",.7);ellipse(a+6,b-6,7,4,"#fff8",-.7);
      ellipse(a,b,7,8,lit?"#fff887":"#57718c");
    }
  }
  return {sky,ellipse,rect,path,words,twinkle,glow,bunny,star,flower,apple,picnic,hedgehog,cottage,string,flies,local};
}
