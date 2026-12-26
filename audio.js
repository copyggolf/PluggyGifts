// Original adaptive arcade score, synthesized locally with Web Audio.
// No downloads, recordings, or external soundtrack dependencies.
const read=k=>{try{return JSON.parse(localStorage.getItem(k))??true}catch{return true}};
const hz=n=>440*2**((n-69)/12);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const chords=[[50,57,65,69],[46,53,62,65],[53,60,69,72],[48,55,64,67]];
// Four-bar original syncopated motif. Off-beat rests leave space for game SFX.
const hooks=[
 [74,null,77,81,null,79,77,null,72,74,null,77,81,null,84,81],
 [77,null,74,72,null,74,77,null,74,77,null,79,77,null,74,72],
 [69,null,72,77,null,76,72,null,69,72,null,76,77,null,81,79],
 [76,null,79,84,null,79,76,null,74,76,null,79,77,null,76,74]
];
const scenes={home:106,catch:128,buster:134,shuffle:120,run:136,hunt:132};
export class GameAudio{
 constructor(){this.music=read('pluggy-music');this.sfx=read('pluggy-sfx');this.ctx=null;this.timer=null;this.step=0;this.next=0;this.hidden=false;this.voices=new Set();this.scene='home';this.intensity=0;this.bpm=scenes.home;this.musicBus=null;this.fxBus=null;this.master=null;this.noise=null;}
 async unlock(){
  try{
   if(!this.ctx){
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    this.ctx=new C();const c=this.ctx;
    this.master=c.createDynamicsCompressor();this.master.threshold.value=-16;this.master.knee.value=16;this.master.ratio.value=4;this.master.attack.value=.004;this.master.release.value=.18;this.master.connect(c.destination);
    this.musicBus=c.createGain();this.musicBus.gain.value=.65;this.musicBus.connect(this.master);
    this.fxBus=c.createGain();this.fxBus.gain.value=.88;this.fxBus.connect(this.master);
    this.noise=c.createBuffer(1,Math.floor(c.sampleRate*.3),c.sampleRate);
    const a=this.noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
   }
   if(this.ctx.state!=='running')await this.ctx.resume();
   if(this.music&&!this.hidden)this.schedule();
  }catch{}
 }
 voice(source,t,length,vol,channel='music',filter=null,attack=.006){
  const c=this.ctx,g=c.createGain(),end=t+Math.max(length,attack+.015);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,end);
  if(filter){source.connect(filter);filter.connect(g)}else source.connect(g);
  g.connect(channel==='music'?this.musicBus:this.fxBus);
  const v={o:source,g,filter,channel};this.voices.add(v);
  source.onended=()=>{this.voices.delete(v);try{source.disconnect();filter?.disconnect();g.disconnect()}catch{}};
  source.start(t);source.stop(end+.012);
 }
 tone(freq,t,length,vol=.035,type='sine',channel='sfx',opts={}){
  if(!this.ctx||this.ctx.state!=='running'||vol<=0)return;
  const o=this.ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(freq,t);
  if(opts.to)o.frequency.exponentialRampToValueAtTime(opts.to,t+Math.min(length*.75,.16));
  let f=null;if(opts.cut){f=this.ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=opts.cut;f.Q.value=.7;}
  this.voice(o,t,length,vol,channel,f,opts.attack||.005);
 }
 drum(t,length,vol,cut,type='highpass'){
  if(!this.noise||vol<=0)return;const s=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter();s.buffer=this.noise;f.type=type;f.frequency.value=cut;f.Q.value=.66;this.voice(s,t,length,vol,'music',f,.002);
 }
 kick(t,vol=.12){this.tone(118,t,.22,vol,'sine','music',{to:42,attack:.003});this.tone(265,t,.032,vol*.18,'triangle','music',{to:72,attack:.002})}
 schedule(){
  if(this.timer||!this.ctx||this.ctx.state!=='running'||!this.music||this.hidden)return;
  this.next=this.ctx.currentTime+.035;
  const pump=()=>{
   if(!this.music||this.hidden||this.ctx.state!=='running')return;
   const now=this.ctx.currentTime;if(this.next<now-.12)this.next=now+.015;
   let safety=0;while(this.next<now+.105&&safety++<12){
    const target=scenes[this.scene]+this.intensity*(this.scene==='home'?0:23);
    this.bpm+=(target-this.bpm)*.12;
    const beat=60/this.bpm/4;
    this.note(this.step++,this.next,beat);
    this.next+=beat;
   }
  };
  pump();this.timer=setInterval(pump,25);
 }
 mode(scene){
  if(!Object.hasOwn(scenes,scene))scene='home';
  if(this.scene===scene)return;
  this.scene=scene;this.intensity=0;this.step=0;this.bpm=scenes[scene];this.stopMusic();
  if(this.music&&!this.hidden)this.unlock();
 }
 energy(level=0){this.intensity=clamp(Number(level)||0,0,1);}
 rush(){this.energy(1)}
 note(step,t,d){
  const s=step%16,phase=(this.scene==='buster'?1:this.scene==='shuffle'?2:0),bar=(Math.floor(step/16)+phase)%4,ch=chords[bar],e=this.intensity,play=this.scene!=='home';
  const n=hooks[bar][s];
  if(s===0||s===8){
   const shade=play?1:.85;for(const pitch of ch.slice(1))this.tone(hz(pitch),t,d*7.5,.016*shade,'triangle','music',{attack:.06});
  }
  if(s%4===0||(play&&s%4===2&&e>.65))this.kick(t,(play?.089:.057)*(1+e*.35));
  if(s===4||s===12){this.drum(t,.14,play?.045:.022,1200);this.tone(173,t,.10,.021,'triangle','music',{to:85});}
  if(s%2===0||e>.48)this.drum(t,s%4===2?.083:.035,(play?.014:.009)*(1+e*.6),6500);
  if(s%4===2&&play)this.drum(t,.07,.009+e*.011,4200);
  if([0,3,6,8,11,14].includes(s)||(play&&e>.78&&s%2===0)){
   const root=ch[0]-12+(s===6||s===14?7:0);
   this.tone(hz(root),t,d*1.85,.042,'triangle','music');
   this.tone(hz(root),t,d*1.45,.018+e*.01,'sawtooth','music',{cut:480+e*700});
  }
  if(n!==null){
   // Complementary synth lead and soft octave sparkle.
   this.tone(hz(n),t,d*1.5,play?.032:.021,'triangle','music');
   this.tone(hz(n),t,d*1.2,.013,'sawtooth','music',{cut:1400+e*2100});
   if(s%2===0)this.tone(hz(n+12),t,d*.95,.008+e*.005,'sine','music');
  }
  if(play&&e>.15){
   const arp=ch[1+s%3]+12+(s===15?12:0);
   if(s%2===1||e>.72)this.tone(hz(arp),t,d*.9,.020*e,'triangle','music');
   if(e>.82&&s>=12&&bar===3){this.drum(t,d*.8,.022,2700);this.tone(hz(72+s-12),t,d*.85,.015,'sine','music');}
  }
 }
 stopMusic(){
  clearInterval(this.timer);this.timer=null;
  const now=this.ctx?.currentTime||0;
  for(const v of this.voices)if(v.channel==='music'){try{v.g.gain.cancelScheduledValues(now);v.g.gain.setTargetAtTime(.0001,now,.012);v.o.stop(now+.06)}catch{}}
 }
 toggle(channel){
  if(channel!=='music'&&channel!=='sfx')return false;
  this[channel]=!this[channel];try{localStorage.setItem('pluggy-'+channel,JSON.stringify(this[channel]))}catch{}
  if(channel==='music'){this.stopMusic();if(this.music)this.unlock()}
  else if(this.sfx)this.unlock().then(()=>this.effect('good'));
  else for(const v of this.voices)if(v.channel==='sfx'){try{v.o.stop()}catch{}}
  return this[channel];
 }
 effect(kind='good'){
  if(!this.sfx||this.hidden||!this.ctx||this.ctx.state!=='running')return;
  const t=this.ctx.currentTime;
  if(kind==='bad'){this.tone(180,t,.16,.055,'sawtooth','sfx',{to:90,cut:1100});this.tone(95,t+.06,.18,.045,'triangle')}
  else if(kind==='hit'){this.tone(120,t,.07,.09,'triangle','sfx',{to:62});this.tone(880,t+.035,.14,.055);this.tone(1320,t+.07,.19,.025)}
  else if(kind==='bonus'||kind==='win'){[587,740,880,1175].forEach((f,i)=>this.tone(f,t+i*.075,.28,.045,'triangle'))}
  else if(kind==='shuffle'){this.tone(430,t,.065,.015,'triangle','sfx',{to:700})}
  else{this.tone(784,t,.095,.04);this.tone(1175,t+.045,.13,.028)}
 }
 visibility(hidden){this.hidden=hidden;if(hidden)this.stopMusic();else if(this.music)this.unlock()}
}
