"use strict";

function createGameSound(prefs,mode){
  let audio,effects,music,buff,loading,source;
  let startedAt=0,offset=0,preview=false;

  function sync(){
    if(!audio)return;
    const enabled=!prefs.quiet&&!document.hidden&&mode()!=="pause";
    const playing=mode()==="play"||mode()==="sound"&&preview;
    const musicGain=enabled&&playing?prefs.musicVolume*.0055:0;
    const now=audio.currentTime;
    effects.gain.setTargetAtTime(enabled?prefs.effectsVolume*.006:0,now,.008);
    music.gain.setTargetAtTime(musicGain,now,.012);
    if(!musicGain){
      if(source){
        offset=(offset+now-startedAt)%buff.duration;
        source.stop(now+.05);
        source=null;
      }
      return;
    }
    if(!buff){
      if(!loading&&typeof meadowMusic==="string"){
        const bytes=Uint8Array.from(atob(meadowMusic),character=>character.charCodeAt(0));
        loading=audio.decodeAudioData(bytes.buffer).then(decoded=>{
          buff=decoded;
          sync();
        }).catch(()=>{});
      }
      return;
    }
    if(source||audio.state!=="running")return;
    source=audio.createBufferSource();
    source.buffer=buff;
    source.loop=true;
    source.connect(music);
    startedAt=now;
    source.start(now,offset);
  }

  function previewMusic(active){
    preview=active;
    sync();
  }

  function unlock(){
    if(prefs.quiet)return;
    try{
      if(!audio){
        audio=new AudioContext();
        effects=audio.createGain();
        music=audio.createGain();
        effects.gain.value=music.gain.value=0;
        effects.connect(audio.destination);
        music.connect(audio.destination);
      }
      if(audio.state!=="running")audio.resume().then(sync).catch(()=>{});
      sync();
    }catch{}
  }

  function tone(hz,duration){
    if(audio?.state!=="running"||prefs.quiet||!prefs.effectsVolume||document.hidden||mode()==="pause")return;
    const now=audio.currentTime;
    const end=now+duration;
    const oscillator=audio.createOscillator();
    const envelope=audio.createGain();
    oscillator.frequency.value=hz;
    oscillator.frequency.exponentialRampToValueAtTime(hz*1.35,end);
    envelope.gain.setValueAtTime(0,now);
    envelope.gain.linearRampToValueAtTime(.45,now+.012);
    envelope.gain.exponentialRampToValueAtTime(.001,end);
    oscillator.connect(envelope).connect(effects);
    oscillator.start(now);
    oscillator.stop(end);
  }

  return {unlock,sync,tone,previewMusic};
}
