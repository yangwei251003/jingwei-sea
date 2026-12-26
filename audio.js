// Music and narration stay as local media elements so file:// works offline.
// Wind, foam, impacts and wing beats use independent Web Audio envelopes.
function bookMedia(path){return window.JINGWEI_MEDIA?.[path]||path}
class Seascape {
  constructor(){
    this.on=true; this.narrate=true; this.started=false; this.paused=false;
    this.music=new Audio(bookMedia('assets/tide.mp3')); this.music.loop=true;
    this.music.volume=0;
    this.voices=[null,...Array.from({length:5},(_,i)=>{
      const v=new Audio(bookMedia('assets/v'+(i+1)+'.mp3'));v.volume=.93;v.preload='auto';return v;
    })];
  }
  unlock(){
    if(this.ctx){this.ctx.resume().catch(()=>{});return}
    try{
      const c=this.ctx=new AudioContext(), n=c.sampleRate*3;
      this.out=c.createGain();this.out.gain.value=this.on?.86:0;this.out.connect(c.destination);
      this.buffer=c.createBuffer(1,n,c.sampleRate);
      const p=this.buffer.getChannelData(0);
      for(let i=0;i<n;i++)p[i]=Math.random()*2-1;
      this.wind=this.air(840,.45);this.surf=this.air(270,.58);
      c.resume().catch(()=>{});
    }catch{this.ctx=null}
  }
  air(hz,q){
    const c=this.ctx, source=c.createBufferSource(),filter=c.createBiquadFilter(),level=c.createGain();
    source.buffer=this.buffer;source.loop=true;
    filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;
    level.gain.value=0;const pan=c.createStereoPanner();source.connect(filter).connect(level).connect(pan).connect(this.out);source.start(0,Math.random()*2);
    return {filter,level,pan}
  }
  play(el){if(el)el.play().catch(()=>{})}
  begin(act){
    this.unlock();this.started=act!==0;this.act=act;
    if(this.current)this.current.pause();
    this.current=this.voices[act];
    if(!this.started){this.music.pause();this.music.currentTime=0;this.pause(false);return}
    this.current.currentTime=0;this.current.muted=!this.on||!this.narrate;
    this.music.muted=!this.on;this.paused=false;
    this.play(this.music);this.play(this.current);
    this.burst(act===2?210:650,.75,.13,0,.16);
  }
  pause(v){
    this.paused=v;
    if(this.ctx)this.out.gain.setTargetAtTime(v||!this.on?0:.86,this.ctx.currentTime,.04);
    if(v){this.music.pause();this.current?.pause()}
    else if(this.started){this.play(this.music);if(!this.current.ended)this.play(this.current)}
  }
  sync(){
    this.unlock();this.music.muted=!this.on;
    if(this.current)this.current.muted=!this.on||!this.narrate;
    this.pause(this.paused);
  }
  tick(t,dt,motion,x,boost,drift=0){
    const talk=this.current&&!this.current.ended&&!this.current.paused&&this.narrate;
    const target=(talk?.35:.55)*(this.act===2?.66:1);
    this.music.volume+=(target-this.music.volume)*(1-Math.exp(-dt*2));
    if(!this.ctx)return;
    const now=this.ctx.currentTime,under=this.act===2,active=+!!this.started;
    const flight=this.act===3;
    const rush=Math.min(1.6,motion*.64+boost+(flight?.24:0));
    const bearing=Math.max(-1,Math.min(1,x*.49+drift*.12));
    this.wind.pan.pan.setTargetAtTime(bearing,now,.077);
    this.surf.pan.pan.setTargetAtTime(-x*.26,now,.32);
    this.wind.level.gain.setTargetAtTime(.008*active+.070*rush,now,.15);
    this.wind.filter.frequency.setTargetAtTime((under?190:460)+rush*(under?130:610)+x*75,now,.17);
    this.surf.level.gain.setTargetAtTime(active*(.050+.028*Math.sin(t*1.25))*(under?1.75:1),now,.08);
    this.surf.filter.frequency.setTargetAtTime(under?130:360+175*Math.sin(t*.83),now,.22);
  }
  event(src,volume,length,pan,attack,delay=0){
    const c=this.ctx,g=c.createGain(),p=c.createStereoPanner(),now=c.currentTime+delay;
    p.pan.value=Math.max(-1,Math.min(1,pan));
    g.gain.setValueAtTime(.00001,now);
    g.gain.linearRampToValueAtTime(volume,now+attack);g.gain.exponentialRampToValueAtTime(.00001,now+length);
    src.connect(g).connect(p).connect(this.out);return now;
  }
  burst(hz,length,vol,pan,attack=.01,delay=0){
    if(!this.ctx||!this.on)return;
    const c=this.ctx,s=c.createBufferSource(),f=c.createBiquadFilter();
    s.buffer=this.buffer;f.type='bandpass';f.Q.value=.78;s.connect(f);
    const now=this.event(f,vol,length,pan,attack,delay);
    f.frequency.setValueAtTime(hz,now);f.frequency.exponentialRampToValueAtTime(hz*.36,now+length);
    s.start(now,Math.random());s.stop(now+length);
  }
  ping(hz,length,vol,pan,ratio=1,delay=0){
    if(!this.ctx||!this.on)return;
    const c=this.ctx,s=c.createOscillator(),now=this.event(s,vol,length,pan,.009,delay);
    s.frequency.setValueAtTime(hz,now);s.frequency.exponentialRampToValueAtTime(hz*ratio,now+length*.55);
    s.start(now);s.stop(now+length);
  }
  bloom(x){
    this.burst(2600,.52,.056,x,.08);
    this.ping(786,1.15,.045,x);this.ping(1181,1.3,.025,x,1,.08);
  }
  bubble(x){this.ping(280+180*Math.random(),.18,.04,x,2.8)}
  splash(x){
    this.ping(170,.45,.16,x,.29);this.burst(640,.65,.37,x);this.burst(2700,.65,.135,x,.04,.08);
    for(let i=0;i<6;i++)this.ping(200+Math.random()*530,.13,.024,x,1.9,.14+Math.random()*.28);
  }
}
