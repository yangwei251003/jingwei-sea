let stage=null;
function flatVersion(error){
  if(error)console.warn('WebGL unavailable',error);
  stage=null;$('depth').hidden=true;document.body.dataset.renderer='canvas'
}
const sound=new Seascape();
const chapters=[
  null,
  {num:'一',name:'花开',hint:'按住拖动，画一朵花',cursor:'画花',desc:'山海相接的草地，沿手势生长出花朵。',text:[
    [0.33,"我叫女娃。"],[2.01,"爹说，"],[3.39,"等我长到这棵树那么高，"],[5.86,"就带我去看海。"],[8.04,"可我等不及了。"]]},
  {num:'二',name:'沉海',hint:'按住不放，托起那朵花',cursor:'托起',desc:'鱼群掠过深海，一朵花缓缓升向水面的光。',text:[
    [0.39,"那天，浪打过来。"],[3.07,"我拼命往上游，"],[4.86,"手里还攥着一朵花。"],[7.78,"我怕爹在岸上，认不出我。"]]},
  {num:'三',name:'化羽',hint:'长按乘风，左右移动转向',cursor:'乘风',desc:'精卫飞越云海，向两侧转向、振翅加速。',text:[
    [0.39,"后来，我有了翅膀。"],[4.37,"我想喊一声爹，"],[7.11,"叫出来的却是……"],[9.63,"精卫，"],[10.92,"精卫。"]]},
  {num:'四',name:'衔石',hint:'轻点海面，投下五颗石子',cursor:'投石',desc:'一只衔石的精卫飞过水面，石子依次落下，连成小路。',text:[
    [0.41,"我从西山衔来石子，"],[3.22,"一颗，一颗，丢进东海。"],[6.45,"海笑我，"],[8.01,"再过一万年，"],[9.3,"你也填不满我。"]]},
  {num:'五',name:'归岸',hint:'轻触海岸，让花再开一次',cursor:'花开',desc:'父亲在岸上紧紧抱住了平安归来的女儿。',text:[
    [0.38,"今天，有个孩子踩着那些石头，"],[3.55,"走到了岸上。"],[5.34,"她爹一把抱住了她。"],[9.21,"海啊，"],[10.55,"我明天还来。"]]}
];
const gentle=matchMedia('(prefers-reduced-motion: reduce)').matches;
let moving=true,paused=false,changing=false;
let lastFrame=0,boost=0,travel=0,progress=0,complete=false,ready=false;
let serial=0,drawing,flowers=[],things=[],palette=0,lift=0,flightTime=0,tipTime=0;
let wing=0,beat=0,swirl=0,voiceStarted=false,lastX=0,lastY=0,prevTime=0;
const menu=$('menu'),cursor=$('pointer'),hint=$('hint'),next=$('next'),sub=$('subtitles');
const stX=[.5,.45,.53,.57,.51],stY=[.417,.482,.548,.618,.692];
function toggleLabel(id,name,state){
  $(id).setAttribute('aria-pressed',String(state));$(id).textContent=name+' · '+(state?'开':'关')
}
function syncUI(){
  $('sound').setAttribute('aria-pressed',String(sound.on));
  $('sound').title=sound.on?'关闭声音':'开启声音';$('sound').setAttribute('aria-label',$('sound').title);
  document.body.classList.toggle('playing',sound.on&&act>0&&!paused);
  toggleLabel('voice','旁白',sound.narrate);toggleLabel('motion','摇镜',moving)
}
function controls(){
  const c=chapters[act];
  document.body.dataset.act=act;
  $('cover').hidden=act!==0;$('story').hidden=!act;
  sub.textContent='';cursor.textContent='';cursor.className='';
  world.setAttribute('aria-label',c?c.desc:'精卫振翅飞向东海的红日');
  for(let i=1;i<=5;i++)$('chapters').children[i-1].setAttribute('aria-current',String(i===act));
  if(c){
    $('chapter').innerHTML='<small>第'+c.num+'幕</small>'+c.name;
    next.firstElementChild.textContent=act===5?'再读一次':'下一幕';
    hint.querySelector('span').textContent=c.hint;
    hint.style.setProperty('--progress','0%');hint.hidden=false;next.hidden=true;cursor.textContent=c.cursor
  }
  syncUI()
}
function reset(a){
  act=a;serial=0;age=progress=lift=travel=boost=swirl=flightTime=tipTime=beat=wing=0;
  if(a===1||a===0)palette=0;
  drawing=null;flowers=[];things=[];ready=complete=pointer.down=voiceStarted=false;
  pointer.nx=pointer.ny=0;for(let key of Object.keys(cam))cam[key]=0;
  if(stage)try{stage.open(a)}catch(error){flatVersion(error)}
  controls();sound.begin(a);world.focus({preventScroll:true})
}
async function turn(a){
  if(changing)return;
  changing=true;
  if(menu.open)menu.close();
  sound.unlock();sound.burst(1250,.6,.075,0,.13);
  pointer.down=false;drawing=null;
  const veil=$('veil'),dur=moving?440:100;
  const paint=async(open)=>{
    const full={clipPath:'circle(112% at 50% 50%)',opacity:1};
    const empty={clipPath:'circle(0% at 50% 50%)',opacity:1};
    const steps=moving&&!gentle?[empty,full]:[{opacity:0},{opacity:1}];
    const anim=veil.animate(open?steps.reverse():steps,{duration:dur,easing:'ease-in-out',fill:'both'});
    await anim.finished;veil.style.opacity=open?0:1;anim.cancel()
  };
  await paint(false);reset(a);await paint(true);changing=false;
}
function suspend(){
  paused=menu.open||document.hidden;
  if(paused)up();
  sound.pause(paused);syncUI();lastFrame=0
}
function setProgress(v){
  const p=clamp(v);
  if(progress!==p)hint.style.setProperty('--progress',p*100+'%');
  progress=p;
  if(p>=1&&!complete){
    complete=true;tipTime=age;
    hint.querySelector('span').textContent=['','继续画花，听她讲完','花正浮向海面','乘风飞翔','石头连成了一条路','沿着海岸，让花开满吧'][act];
  }
}
function captions(){
  const v=sound.current;
  if(v.currentTime>.05)voiceStarted=true;
  const pos=voiceStarted?v.currentTime:age;
  let text='';
  for(const [time,phrase] of chapters[act].text)if(pos>=time)text=phrase;
  const finished=v.ended||(!voiceStarted&&age>13)||age>max(18,(v.duration||0)+3);
  if(finished)text=act===5?'海啊，我明天还来。':'';
  if(text!==sub.textContent)sub.textContent=text;
  if(complete&&finished&&!ready&&age>tipTime+.42){
    next.hidden=false;hint.hidden=true;ready=true
  }
}
// The brush follows the samples in order. Rendering lags a fraction of a
// beat while the hand is in motion, without rounding off intentional bends.
const tip={x:0,y:0,vx:0,vy:0,now:0,samples:[]};
function sampleBrush(now,flush=false){
  while(tip.samples.length&&(flush||tip.samples[0].at<=now-65)){
    const {x,y}=tip.samples.shift();
    stage?.extend(x,y)
  }
}
function pointerFrame(dt){
  const fine=performance.now()-tip.now<1950;
  if(!fine&&!pointer.down&&cursor.style.opacity==='0'&&!drawing)return;
  cursor.style.opacity=fine||pointer.down?'1':'0';
  const n=Math.ceil(dt*144),h=dt/n;
  for(let i=0;i<n;i++){
    tip.vx+=((pointer.x-tip.x)*990-48*tip.vx)*h;
    tip.vy+=((pointer.y-tip.y)*990-48*tip.vy)*h;
    tip.x+=tip.vx*h;tip.y+=tip.vy*h
  }
  const lag=moving?(pointer.down?.53:.24):0;
  cursor.style.left=pointer.x+clamp((tip.x-pointer.x)*lag,-30,30)+'px';
  cursor.style.top=pointer.y+clamp((tip.y-pointer.y)*lag,-30,30)+'px';
  if(drawing)sampleBrush(performance.now())
}
function track(x,y){
  const now=performance.now(),dt=now-prevTime;
  if(dt>0&&dt<180)pointer.speed=max(pointer.speed,clamp(hypot(x-lastX,y-lastY)/dt*.6));
  prevTime=now;lastX=pointer.x=x;lastY=pointer.y=y;
  pointer.nx=clamp(x/W*2-1,-1,1);pointer.ny=clamp(y/H*2-1,-1,1);
  if(!tip.now||now-tip.now>450){tip.x=x;tip.y=y;tip.vx=tip.vy=0}
  tip.now=now;
  if(pointer.down&&drawing){
    grow(x,y);
    if(stage)tip.samples.push({x,y,at:now})
  }
}
function grow(x,y){
  const pts=drawing.pts,[px,py]=pts[pts.length-1],d=hypot(x-px,y-py);
  const step=max(6,S/80);
  if(d<step)return;
  for(let k=step;k<=d&&pts.length<160;k+=step)pts.push([mix(px,x,k/d),mix(py,y,k/d)]);
  if(pts.length%6===0)sound.burst(1800,.24,.044,pointer.nx)
}
function makeStem(x,y){
  drawing={pts:[[x,y]],id:serial++,done:0};
  if(act===5)drawing.id=palette+flowers.length*3;
  if(flowers.length>=(stage?12:20))flowers.shift();
  tip.samples.length=0;flowers.push(drawing);stage?.begin(x,y,drawing.id)
}
function finishStem(){
  const f=drawing;sampleBrush(performance.now(),true);stage?.end();
  if(f.pts.length<5){
    const [x,y]=f.pts[0],h=clamp(.23*H,76,240),dir=y<h+35?1:-1;
    f.pts=Array.from({length:22},(_,i)=>[x+sin(i/7)*h*.095,y+dir*i*h/21])
  }
  f.done=T;
  const [x,y]=f.pts.at(-1);
  sound.bloom(2*x/W-1);
  if(act===1)palette=f.id%3;
  things.push({x:x/W,y:y/H,t:T});
  drawing=null;setProgress(1)
}
function courier(){
  return {x:W*(.34+.19*cam.x),y:H*(.25+.05*cam.y+.016*sin(T*1.9)),s:clamp(S*.36,132,430)}
}
function drop(){
  if(things.length>=5||things.some(o=>T-o.time<.39))return;
  const j=things.length,b=courier();
  const dx=pointer.nx*.055,dy=pointer.ny*.016;
  const pan=stage?.drop(j);
  things.push({pan,x:b.x/W+b.s*.152/W,y:b.y/H,tx:stX[j]+dx,ty:stY[j]+dy,time:T,hit:false});
  sound.burst(1420,.27,.072,pointer.nx);
  hint.querySelector('span').textContent=j===4?'最后一颗，落向东海':'轻点海面，继续投石  '+(j+1)+' / 5'
}
function down(){
  if(paused||changing||!act||pointer.down)return;
  world.focus({preventScroll:true});
  pointer.down=true;cursor.textContent='';cursor.classList.add('press');
  if(act===1||act===5)makeStem(pointer.x,pointer.y);
  if(act===2)sound.bubble(pointer.nx);
  if(act===4)drop()
}
function up(){
  if(!pointer.down)return;
  pointer.down=false;cursor.classList.remove('press');cursor.textContent=act?chapters[act].cursor:'';
  if(drawing)finishStem()
}
function garden(){
  const f=clamp(cam.vx*.53,-2.1,2.1),m=moving?1:0;
  if(act===1&&!flowers.length){
    // A seed and a dashed, curving invitation to drag upwards.
    const x=W*.5-cam.x*9,y=H*.691-cam.y*7;
    g.save();g.translate(x,y);
    oval(0,0,17,4,'#182d3140');
    leaf(0,0,24,-.64,1);leaf(0,0,30,-2.3,-1);
    const sy=H*.214;
    g.setLineDash([3,6]);line('M0 -17 Q-42 '+(-sy*.5)+' 0 '+(-sy),ink,1.45);
    g.setLineDash([]);line('M-12 '+(-sy+4)+'l12 -6 2 12',ink,1.5);
    const q=fract(T*.52*m+.52);
    oval(-84*q*(1-q),-17-(sy-17)*q,5,5,cream,ink);
    g.restore()
  }
  for(const stem of flowers)flower(stem,T,f);
  for(const a of things){
    const u=T-a.t;if(u>1.8)continue;
    for(let j=0;j<14;j++){
      const angle=j*2.4,r=S*(.06+u*(.04+rand(j)*.06));
      star(a.x*W+cos(angle)*r,a.y*H+sin(angle)*r-17*u,6*(1-u/1.8),'#fff7ab',ink)
    }
  }
  things=things.filter(i=>T-i.t<2);
  petals(T,m,act===5?44:31)
}
function ocean(dt){
  const prev=lift;
  lift=clamp(lift+dt*(pointer.down?.275:0));
  if(Math.floor(prev*14)!==Math.floor(lift*14))sound.bubble(pointer.nx);
  if(lift>=1&&!complete)sound.bloom(0);
  setProgress(lift);swirl+=dt*(1+boost*1.7);
  if(stage)return;
  seaLife(swirl);
  const x=W*(.5+.1*cam.x)+sin(T*1.3)*S*.026,y=H*(.62-.46*lift)+cos(T*2)*8;
  const r=clamp(S*.074,30,82);
  g.save();g.translate(x,y);g.rotate(.2*sin(T*.9)+cam.x*.4);
  const halo=g.createRadialGradient(0,0,0,0,0,r*2.5);
  halo.addColorStop(0,'#ffdd8aa6');halo.addColorStop(1,'#fcb74100');
  oval(0,0,r*2.5,r*2.5,halo);
  line('M0 0 Q-22 63 16 98',ink,5);line('M0 0 Q-22 63 16 98','#65ad7d',3);
  leaf(-6,48,42,.88,1);bloom(0,0,r,swirl*.24,palette);
  for(let i=0;i<12;i++)star(cos(i*2.4+T*.12)*r*1.42,sin(i*2.4+T*.12)*r*1.42,2+1.8*sin(T*3+i));
  g.restore()
}
function fly(dt,m){
  if(pointer.down)flightTime+=dt;
  setProgress(flightTime/4.2);
  travel+=dt*(.6+boost*2.25)*(m?1:.23);
  wing+=dt*(.65+boost*.53);
  const phase=wing*7.5;
  if(Math.floor(phase/TAU)>beat){sound.burst(520,.36,.06+.09*boost,cam.x*.46,.09);beat++}
  if(stage)return;
  const x=W*(.5+cam.x*.234),y=H*(.49+.157*cam.y+.023*sin(T*1.77)*m);
  const bank=clamp(cam.vx*.064+cam.x*.36,-.65,.65);
  const span=min(W*.55,S*(.5-.067*boost));
  airFlow(travel,boost,false);
  if(m){
    things.push([x,y,bank,T]);
    things=things.filter(a=>T-a[3]<.45);
    for(let side of [-1,1]){
      const path=new Path2D();
      for(let [px,py,b,t] of things){
        const age=T-t;
        path.lineTo(px+side*span*.413*cos(b),py+side*span*.413*sin(b)+age*H*(.7+boost))
      }
      line(path,'#fff2c7ab',.95+boost)
    }
  }
  drawJingwei(g,x,y,span,wing,{bank,flap:.3+boost*.59});
  airFlow(travel,boost,true)
}
function stones(){
  if(stage){
    let hits=0;
    for(const obj of things)if(T-obj.time>=.62){
      if(!obj.hit){obj.hit=true;cam.kick=.87;sound.splash(obj.pan)}
      hits++
    }
    setProgress(hits/5);return
  }
  const b=courier(),held=things.length<5&&(!things.length||T-things.at(-1).time>.35);
  drawJingwei(g,b.x,b.y,b.s,T*.81,{view:'side',flap:.59,bank:cam.x*.13,stone:held});
  let landed=0;
  for(let j=0;j<things.length;j++){
    const a=things[j],u=(T-a.time)/.62,r=S*(.042+j*.008),x=a.tx*W,y=a.ty*H;
    if(u<1){
      const px=mix(a.x*W,x,u),py=mix(a.y*H,y,u*u)-H*.064*sin(u*PI);
      rock(px,py,r*(.3+u*.12),u*8);
      oval(px,y,r*.56,r*.09,'#19384166')
    }else{
      if(!a.hit){a.hit=true;cam.kick=.87;sound.splash(a.tx*2-1)}
      landed++;
      const dt=T-a.time-.62;
      const rise=ease(dt/.5),rad=r*(.4+.6*rise);
      oval(x,y+rad*.15,rad*1.23,rad*.22,'#1f4a5175',cream);
      rock(x,y+sin(dt*4)*1.4,rad);
      oval(x,y+rad*.27,rad*.85,1,cream);
      splash(x,y,r,dt)
    }
  }
  if(things.length<5){
    const j=things.length,x=(stX[j]+pointer.nx*.055)*W,y=(stY[j]+pointer.ny*.016)*H;
    for(let i=0;i<2;i++){const k=fract(T*.61+i*.5);g.globalAlpha=1-k;oval(x,y,14+k*44,4+k*11,null,cream,2)}
    g.globalAlpha=1;star(x,y,10+sin(T*4)*2,cream,ink)
  }
  setProgress(landed/5)
}
// Keep the far painted sky on the horizon as the 3D camera banks.
function skyline(){
  if(stage.backdrop===images[3].naturalWidth)return;
  stage.backdrop=images[3].naturalWidth;g.save();
  g.fillStyle='#ffe1ba';g.fillRect(-W,-H,3*W,3*H);
  const h=H*.245;
  if(images[3].naturalWidth){
    const width=max(W*1.38,H*1.7);
    g.drawImage(images[3],(W-width)/2,-H*.05,width,width*.5);
    const fade=g.createLinearGradient(0,h*.08,0,h);
    fade.addColorStop(0,'#ffe1ba00');fade.addColorStop(.59,'#ffe1bada');fade.addColorStop(1,'#ffe1ba');
    g.fillStyle=fade;g.fillRect(-W,h*.08,3*W,2*H)
  }
  g.restore()
}
function frame(ms){
  requestAnimationFrame(frame);
  if(paused)return;
  const dt=lastFrame?clamp((ms-lastFrame)/1000,.0001,.084):1/60;lastFrame=ms;
  T+=dt;age+=dt;pointer.speed*=exp(-dt*4);
  boost+=((pointer.down&&(act===2||act===3)?1:0)-boost)*(1-exp(-dt*4.6));
  const m=+moving;
  lens(dt,true);pointerFrame(dt);
  const airSpeed=stage&&act===3?clamp((stage.speed-4.4)/11.8):boost;
  sound.tick(T,dt,pointer.speed,cam.x,airSpeed,cam.vx);
  g.setTransform(dpr,0,0,dpr,0,0);
  if(!act)coverArt(m);
  else if(!stage)sceneBase(m*(gentle?.7:1),boost);
  else if(act===3)skyline();
  if(!stage&&(act===1||act===5))garden();
  if(act===2)ocean(dt);
  if(act===3)fly(dt,m);
  if(act===4)stones();
  if(stage)try{stage.render(dt)}catch(error){flatVersion(error)}
  if(act)captions()
}
for(let i=1;i<=5;i++){
  const ch=chapters[i],btn=document.createElement('button');
  btn.innerHTML='<small>第'+ch.num+'幕</small>'+ch.name+'<svg><use href="#arrow"/></svg>';
  btn.onclick=()=>turn(i);$('chapters').append(btn)
}
$('list').onclick=()=>{if(!changing){menu.showModal();suspend()}};
$('close').onclick=()=>menu.close();menu.onclose=()=>{suspend();world.focus({preventScroll:true})};
menu.onclick=e=>{if(e.target!==menu)return;const r=menu.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close()};
document.querySelector('.home').onclick=()=>turn(0);
$('brand').onclick=()=>{if(act)turn(0);else{cam.vx=4;cam.vy=-1.9}};
$('enter').onclick=()=>turn(1);next.onclick=()=>turn(act===5?0:act+1);
$('sound').onclick=()=>{sound.on=!sound.on;sound.sync();syncUI();if(sound.on)sound.ping(690,.34,.043,0)};
$('voice').onclick=()=>{sound.narrate=!sound.narrate;sound.sync();syncUI()};
$('motion').onclick=()=>{moving=!moving;syncUI()};
if(!document.fullscreenEnabled)$('full').hidden=true;
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').hidden=true}};
document.onfullscreenchange=()=>{
  const full=!!document.fullscreenElement;
  $('full').title=full?'退出全屏':'全屏';$('full').setAttribute('aria-label',$('full').title);
  $('full').querySelector('path').setAttribute('d',full?'M9 3V9H3m12 -6v6h6m0 6h-6v6M9 21v-6H3':'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6')
};
let owner=null;
world.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  owner=e.pointerId;world.setPointerCapture(owner);track(e.clientX,e.clientY);
  if(act)down()
};
world.onpointermove=e=>{if(e.isPrimary)track(e.clientX,e.clientY)};
world.onpointerenter=e=>{if(e.isPrimary)track(e.clientX,e.clientY)};
world.onpointerup=e=>{
  if(e.pointerId!==owner)return;
  owner=null;track(e.clientX,e.clientY);
  if(!act&&abs(e.clientX-W*.5)<sw*.49&&e.clientY>topY&&e.clientY<topY+sh)turn(1);
  up()
};
world.onpointercancel=world.onlostpointercapture=e=>{if(owner===e.pointerId){up();owner=null}};
world.onpointerleave=()=>{if(!pointer.down)pointer.nx=pointer.ny=0};
window.onblur=up;document.addEventListener('visibilitychange',suspend);
document.addEventListener('keydown',e=>{
  if(menu.open||changing||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Escape'){e.preventDefault();if(!e.repeat)$('list').click();return}
  if(e.key.toLowerCase()==='m'&&!e.repeat){$('sound').click();return}
  if(e.target.closest('button')&&e.target.matches(':focus-visible')&&(e.code==='Space'||e.key==='Enter'))return;
  if(e.key==='Enter'&&!e.repeat){if(!act)turn(1);else if(ready)next.click();return}
  if(e.code==='Space'){
    e.preventDefault();if(e.repeat)return;
    if(!act){turn(1);return}
    if(!pointer.x||pointer.y>.80*H)track(W*.5,H*.65);down()
  }
  if(e.key.startsWith('Arrow')){
    e.preventDefault();
    track(clamp((pointer.x||W*.5)+(e.key==='ArrowRight'?28:e.key==='ArrowLeft'?-28:0),0,W),
    clamp((pointer.y||H*.65)+(e.key==='ArrowDown'?24:e.key==='ArrowUp'?-24:0),0,H))
  }
});
document.addEventListener('keyup',e=>{if(e.code==='Space')up()});
window.addEventListener('resize',()=>{
  const w=W,h=H;sizePage();stage?.resize();
  for(let f of flowers)for(let p of f.pts){p[0]*=W/w;p[1]*=H/h}
});
sizePage();
try{stage=window.webglStage?.()}catch(error){flatVersion(error)}
if(stage){
  document.body.dataset.renderer='webgl2';
  $('depth').addEventListener('webglcontextlost',e=>{e.preventDefault();flatVersion()})
}else flatVersion();
controls();requestAnimationFrame(frame);
