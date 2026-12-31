"use strict";
// Visual state only. The basket and collision code never read the pose.
class RabbitMotion {
  static rebound(contact,now,still){
    if(!contact)return null;
    const age=now-contact.time;
    if(age<0||age>=.64)return null;
    const {x,center,next}=contact;
    const side=next!==undefined?Math.sign(x-next):Math.sign(x-center)||Math.sign(x-50)||1;
    if(still)return {side,age,travel:0,rise:0,alpha:0,size:0,tilt:0};
    const u=Math.max(0,(age-.045)/.595);
    return {side,age,travel:side*158*(1-(1-u)**3),rise:292*u-239*u*u,
      alpha:Math.min(1,(1-u)*2.6),size:39-19*u,tilt:side*.52*u};
  }
  constructor(x=50){
    this.x=x;
    this.idle=0;
    this.speed=0;
    this.drive=0;
    this.stride=0;
    this.ear=0;
    this.inertia=0;
    this.facing=1;
  }
  update(x,dt){
    const dx=x-this.x;
    this.x=x;
    if(Math.abs(dx)>.01){
      this.facing=Math.sign(dx);
      this.idle=0;
      this.drive=this.facing*Math.min(1,Math.abs(dx)/Math.max(.05,dt*40));
    }else this.idle+=dt;
    // Keep a short footfall after an instantaneous tap.
    if(this.idle>.105)this.drive=0;
    this.speed+=(this.drive-this.speed)*(1-Math.exp(-19*dt));
    this.stride+=dt*(11+10*Math.abs(this.speed));
    for(let left=dt;left>0;left-=1/120){
      const step=Math.min(left,1/120);
      this.inertia+=(-.45*this.speed-this.ear)*280*step;
      this.inertia*=Math.exp(-15*step);
      this.ear+=this.inertia*step;
    }
  }
  pose(t,age,success,combo,still){
    const happy=success&&age<.48;
    if(still)return {happy,face:1};
    const pace=Math.abs(this.speed);
    const step=Math.sin(this.stride)*pace;
    const jump=success&&age<.42?Math.sin(Math.PI*age/.42)*(combo?16:8):0;
    const wave=this.idle>4.5&&this.idle%6>4.5&&age>1?
      Math.sin((this.idle%6-4.5)*Math.PI/1.5):0;
    return {
      happy,blink:!happy&&(t+1.1)%3.35<.14,
      lean:this.speed*.145,ear:this.ear+.035*Math.sin(t*3),
      lift:jump+Math.abs(step)*6+Math.sin(t*3)*1.6,
      look:!success&&age<.85?6:2+Math.sin(t*2)*2,
      step,face:this.facing,wave,wag:Math.sin(t*16)*wave
    };
  }
}
if(typeof module!=="undefined")module.exports=RabbitMotion;
