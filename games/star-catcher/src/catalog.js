"use strict";
const chapters=["星光小山坡","云朵照相铺","星星拼画屋","月亮小巴士","鲸鱼星雨湾","双子树屋","磁力修车铺","极光花车节"];
function catalog(){
  const line=(path,n,lanes="LCRCLCR",speed="plain",tags="")=>({kind:"line",n,path,lanes,speed,tags});
  const rain=(n,speed="plain")=>({kind:"rain",n,speed});
  const order=(pattern,path="direct",pool="HM")=>({kind:"order",n:pattern.length,pattern,path,pool});
  const bus=(pattern,path)=>({...order(pattern,path,pattern.includes("F")?"HFM":"HM"),bus:true});
  const captain=n=>({...bus("?".repeat(n)),captain:true});
  const pick=(options,n=1,path="direct")=>({kind:"pick",options,n,path});
  const route=options=>({...pick(options),route:true});
  const pair=(pool="HM",lamp=false,visitor="")=>({kind:"pair",pool,lamp,visitor,n:lamp?3:2});
  const rooms={kind:"rooms",n:4};
  const magnet=(n,double=true)=>({kind:"magnet",n,double});
  const power=n=>({kind:"power",n});
  const motors=n=>({kind:"motors",n});
  const curves=n=>line("curve",n,"RLRL");
  const plain=n=>line("direct",n);
  const clouds=n=>pick("SW",n,"curve");
  const routes={S:curves(3),W:line("drift",3),O:line("direct",3,"LCR","slow"),
    T:line("direct",3,"RCL","fast"),C:curves(3),R:rain(4),A:magnet(4),D:power(4),
    P:[pair(),pair()],B:bus("HMMH")};
  const list=[];
  function level(id,title,tip,...steps){
    const number=list.length;
    list.push({id,title,tip,steps,number,chapter:Math.floor(number/6),code:(Math.floor(number/6)+1)+"-"+(number%6+1),
      total:steps.reduce((a,s)=>a+s.n,0)});
  }
  level("wake","谁在窗边","接星星，叫醒邻居",line("direct",3,"RCL"));
  level("stones","发光的小路","跟着脚印，点亮石灯",line("direct",5,"CLCRL"));
  level("hedgehog","等等小刺猬","等一等，再换边",line("direct",6,"RRCLLR"));
  level("fireflies","萤火虫来了","接够六颗就好",rain(6));
  level("garden","星星花园","选喜欢的花，两边都能接",pick("XY",4));
  level("dusk","山坡晚会","先开路，再接星雨",line("direct",3,"RCL"),rain(4),line("direct",1,"R"));

  level("bend","弯弯滑梯","先看滑梯出口",curves(4));
  level("breeze","风吹纸船","跟着弯线找出口",line("drift",5));
  level("stamps","两枚云印","羊云、鲸云任选",clouds(4));
  level("lens","装好照相机","脚架、机身、镜头",plain(2),curves(2),line("drift",2));
  level("clouds","拍哪朵云","选一朵云",route("SW"),route("SW"));
  level("panorama","云海全景","找出口，收云印",line("curve",1),line("drift",1,"R"),line("direct",1,"C"),clouds(3));

  level("cabin","第一张画","接星星，拼出小屋",plain(4));
  level("hearts","爱心补丁","找桃心",order("HHHH"));
  level("swap","月亮也来了","看盆贴换图案",order("HHMM"));
  level("trim","先来的不一定要","只找月牙",order("MMMM","delay"));
  level("flags","我的彩旗","挑喜欢的图案",pick("HM",6));
  level("rover","拼出双色月球车","金色上排，蓝色下排",line("direct",6,"LCRCRL","plain","GGGMMM"));

  level("seats","谁先上车","按亮框接乘客",bus("HMH"));
  level("stay","这站先别走","留心相邻的座位",bus("MHHM"));
  level("transfer","去下一站","满座就出发",bus("HMH"),bus("MHMM"));
  level("express","彩色专线","换车啦，看盆贴",bus("HHH","delay"),bus("MMM","delay"));
  level("captain","小车长","选一位车长",captain(4),captain(4));
  level("moontrip","去月亮合影","送朋友去月亮",bus("HMM"),bus("MHM","curve"),captain(3));

  level("bubbles","泡泡托着星","慢慢等泡泡",line("direct",4,"LCRC","slow"));
  level("comets","彗尾小鱼","跟着小彗星",line("direct",5,"CRCLC","fast"));
  level("surf","浪花接力","接够六颗就好",rain(6));
  level("overtake","谁先落水","先接快到的",rain(7,"mixed"));
  level("tide","我来选潮水","泡泡还是彗尾",route("OT"),route("OT"));
  level("show","海面烟花","看泡泡和彗尾",rain(4,"slow"),rain(4,"fast"),rain(4,"mixed"));

  level("pairs","两人一间","先选，再找同款",pair(),pair());
  level("leaves","叶子来敲门","给叶子和月牙找朋友",pair("LM"),pair("LM"));
  level("visitor","小客人串门","找窗里的伙伴",pair("HM",false,"L"),pair("ML",false,"H"),pair("LH",false,"M"));
  level("lamp","先帮我开灯","点灯，再找朋友",pair("HM",true),pair("HM",true));
  level("neighbors","谁住隔壁","两扇窗都要有朋友",rooms,rooms);
  level("houseparty","树梢茶会","接朋友，送茶点",pair("HM",true),rooms,curves(2));

  level("magnet","磁铁开工","先接青磁星",magnet(3,false));
  level("middle","站在两颗中间","试试一次吸两颗",magnet(6));
  level("charge","一颗亮两格","双光亮两格",power(8));
  level("motors","两台小马达","金蓝分别充电",motors(6));
  level("wheels","我来选车灯","选磁力或双光",route("AD"),route("AD"));
  level("trial","花车试车","点亮花车",power(4),magnet(4),motors(4));

  level("petals","花瓣灯","只找花朵",order("FFFFF","direct","FM"));
  level("arrival","云上还是海上","选滑梯或星雨",route("CR"),route("CR"));
  level("tickets","三色花车票","看亮着的车票",bus("HFMM"),bus("FMHH"));
  level("parade","伙伴坐滑梯","找朋友，一起滑",pair(),curves(3),pair(),curves(3));
  level("dress","彩灯彩排","拼车标，点侧灯",order("HMH","curve"),motors(4));
  level("festival","今晚我来安排","选你喜欢的节目",route("CR"),route("PB"),route("AD"));
  return {list,routes};
}
const {list:hills,routes:branches}=catalog();
if(typeof module!=="undefined")module.exports={hills,branches,chapters};
