// All positions are CSS pixels. Spring constants are independent of refresh rate.
const $=id=>document.getElementById(id),world=$('world'),g=world.getContext('2d',{alpha:false});
const {PI,cos,sin,abs,min,max,sqrt,exp,hypot}=Math,TAU=2*PI;
const ink='#183940',cream='#fff2d6',gold='#bb843a',red='#e34c2e';
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),ease=v=>1-(1-clamp(v))**3;
const mix=(a,b,k)=>a+(b-a)*k,fract=x=>x-Math.floor(x),rand=i=>fract(sin(i*571.31+42.061)*25867.03);
const reef=new Image();
function requestReef(){if(W<H&&!reef.getAttribute('src'))reef.src=bookMedia('assets/reef.webp')}
let W,H,S,dpr,sw,sh,topY,paper,T=0,act=0,age=0;
const pointer={x:0,y:0,nx:0,ny:0,down:false,speed:0};
const cam={x:0,y:0,vx:0,vy:0,roll:0,vr:0,kick:0};
const images=['cover','meadow','deep','sky','shore','home'].map(n=>{
  const im=new Image();im.src=bookMedia('assets/'+n+'.webp');return im
});
function line(d,color=ink,size=1,fill=null){
  const shape=typeof d==='string'?new Path2D(d):d;
  if(fill){g.fillStyle=fill;g.fill(shape)}
  if(size){g.strokeStyle=color;g.lineWidth=size;g.stroke(shape)}
}
function oval(x,y,rx,ry,color,stroke=null,width=1){
  if(rx<=0||ry<=0)return;
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);
  if(color){g.fillStyle=color;g.fill()}
  if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
}
function star(x,y,s,fill=cream,edge=null){
  g.save();g.translate(x,y);g.scale(s,s);
  line('M0 -1Q.08 -.08 .72 0Q.08 .08 0 1Q-.08 .08 -.72 0Q-.08 -.08 0 -1Z',edge,edge?.10:0,fill);g.restore()
}
function paperTexture(){
  const a=document.createElement('canvas');a.width=a.height=420;
  const b=a.getContext('2d'),m=b.createImageData(420,420);
  for(let j=0;j<m.data.length;j+=4){
    const grain=(Math.random()+Math.random()-1)*11-(Math.random()<.007?24:0);
    m.data.set([248+grain,243+grain,230+grain,255],j)
  }
  b.putImageData(m,0,0);b.strokeStyle='#9f79302b';b.lineWidth=.55;
  for(let j=0;j<650;j++){const x=Math.random()*420,y=Math.random()*420;b.beginPath();b.moveTo(x,y);b.lineTo(x+Math.random()*5-2.5,y+Math.random()*4-2);b.stroke()}
  paper=g.createPattern(a,'repeat')
}
function sizePage(){
  W=world.clientWidth;H=world.clientHeight;S=min(W,H);requestReef();
  dpr=min(devicePixelRatio||1,1.7,Math.sqrt(4050000/(W*H)));
  world.width=Math.round(dpr*W);world.height=Math.round(dpr*H);
  g.lineJoin='round';g.lineCap='round';
  const upright=W/H<.91,short=H<500;
  sw=min(W*(upright?.92:.82),H*1.225);
  sh=upright?min(W*1.04,H*.49):sw*.455;
  const type=min(sw*(upright?.119:.101),H*.121),base=short?38:clamp(H*.062,46,64);
  topY=(H-sh-type-base-H*.049)*.50-(short?4:0);
  const y=topY+sh+H*.015,st=document.documentElement.style;
  st.setProperty('--size',type+'px');st.setProperty('--titleY',y+'px');st.setProperty('--btnY',(y+type+H*.034)+'px');
  if(!paper)paperTexture()
}
function lens(dt,moving){
  const m=moving?1:0,n=Math.ceil(dt*120),h=dt/n;
  for(let i=0;i<n;i++){
    cam.vx+=((pointer.nx*m-cam.x)*74-cam.vx*10.8)*h;
    cam.vy+=((pointer.ny*m-cam.y)*59-cam.vy*9.7)*h;
    cam.x+=cam.vx*h;cam.y+=cam.vy*h;
    const bank=clamp(-cam.vx*.009-cam.x*.004,-.055,.055);
    cam.vr+=((bank-cam.roll)*42-cam.vr*8.3)*h;cam.roll+=cam.vr*h
  }
  cam.kick*=exp(-dt*5.75)
}
function coverImage(img,w,h,ox,oy,zoom=1,center=.5){
  if(!img.naturalWidth)return;
  const scale=max(w/img.naturalWidth,h/img.naturalHeight)*zoom,iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
  g.drawImage(img,clamp(w*.5-iw*center+ox,w-iw,0),clamp((h-ih)*.5+oy,h-ih,0),iw,ih)
}
function shimmer(w,h,t,y0=.67){
  for(let i=1;i<52;i++){
    const a=sin(i*327+t*2.3),x=(rand(i)*.6+.2)*w,y=(y0+rand(i*3)*.22)*h;
    if(a>0)oval(x,y,w*.008*a,.5+a*.4,'#fff6ccbd')
  }
}
function coverArt(m){
  g.fillStyle=paper;g.fillRect(0,0,W,H);
  const w=sw,h=sh,x=(W-w)/2,portrait=h>w*.64;
  g.save();g.translate(x,topY);
  const k=w/1000,sep=portrait?.196:.219;
  function arch(a,b){
    const p=new Path2D(),l=w*sep+a,r=w-l,low=h-a;
    p.moveTo(l,low);p.lineTo(l,h*.525);
    p.bezierCurveTo(l,h*.235,w*.347,a,w/2,a);
    p.bezierCurveTo(w*.653,a,r,h*.235,r,h*.525);p.lineTo(r,low);p.closePath();
    for(let side=0;side<2;side++){
      const z=side?u=>w-u:u=>u,L=a,R=l-b-2*a;
      p.moveTo(z(L),low-h*.165);p.lineTo(z(L),h*.431);
      p.quadraticCurveTo(z(L),h*.261+a,z(R),h*.225+a);
      p.lineTo(z(R),low);p.lineTo(z(L+h*.161),low);
      p.quadraticCurveTo(z(L),low,z(L),low-h*.165);p.closePath()
    }
    return p
  }
  const edge=clamp(k*9,5,15),clip=arch(0,edge*1.7),inset=arch(clamp(4*k,2,7),edge*1.7);
  line(clip,ink,1.3);g.save();g.clip(inset);
  g.translate(w*.5,h*.5);g.rotate(cam.roll*.55*m);g.translate(-w*.5,-h*.5);
  coverImage(images[0],w,h,-cam.x*w*.016*m,-cam.y*h*.022*m,1.055);
  if(portrait&&images[0].naturalWidth){
    // Sample both cliffs separately so the narrow side windows retain their detail.
    for(let side of [0,1]){
      g.save();g.beginPath();g.rect(side?w*(1-sep):0,0,w*sep,h);g.clip();
      const width=h*2.12;
      const shift=(side?w-width+.11*h:-.11*h)-cam.x*w*.022*m;
      g.drawImage(images[0],shift,-h*.03-cam.y*h*.022*m,width,h*1.06);
      g.restore()
    }
  }
  shimmer(w,h,T);
  for(let i=0;i<27;i++){
    let px=fract(rand(i)+T*.009)*w,py=rand(i+77)*h;
    oval(px,py+3*sin(i*9+T),k*1.8,k*1.8,'#fff9d6ab')
  }
  g.restore();line(inset,ink,1);
  for(const dir of [-1,1]){
    g.save();g.translate(w/2,0);g.scale(dir,1);
    const dx=w*(.5-sep)+edge*.85;
    line('M'+dx+' '+h*.37+'V'+h*.963,ink,.9);
    star(dx,h*.34,edge*.9,gold);oval(dx,h*.982,edge*.19,edge*.19,gold);
    if(!portrait){
      star(w*.272,h*.115,k*10,gold);star(w*.25,h*.074,k*3.8,gold);
      oval(w*.29,h*.085,k*1.6,k*1.6,gold);
      g.translate(w*.356,h*.133);g.scale(k,k);
      line('M-45 9 H49 M-8 3 H35 M-26 9 Q-5 9 5 -3 Q18 -16 29 -9 C41 -1 21 3 23 -4 M54 9 H64 M-12 16 H13',gold,1)
    }
    g.restore()
  }
  g.save();g.translate(w/2,h*(portrait?.5:.493));
  const span=min(w*(portrait?.48:.37),h*.9);
  g.translate(cam.x*w*.035+sin(T*.74)*w*.013*m,cam.y*h*.057+sin(T*1.6)*h*.014*m);
  if(!stage)drawJingwei(g,0,0,span,T*.49,{bank:cam.x*.18+cam.vx*.03+sin(T*.85)*.05*m,flap:m?.46:.075});g.restore();
  g.restore()
}
function sceneBase(m,boost){
  const kick=m*cam.kick,pulse=m*sin(T*.91),tilt=act===3?1.8:1;
  g.save();g.translate(W/2+kick*4*cos(T*57),H/2+kick*7*sin(T*48));
  g.rotate((cam.roll*tilt+pulse*.0025)*m);g.translate(-W/2,-H/2);
  const zoom=1.095+(.055*(1-ease(age/3.5))+.045*boost+(act===5?.055*clamp(age/14):0))*m;
  const ox=-W*.036*cam.x*m,oy=-H*(.037*cam.y*m+.005*pulse),img=act===2&&W/H<.88&&reef.naturalWidth?reef:images[act];
  if(img.naturalWidth)coverImage(img,W,H,ox,oy,zoom,act===5&&W/H<1.65?.414:.5);
  else{g.fillStyle=paper;g.fillRect(0,0,W,H)}
  if(act===4)shimmer(W,H,T,.45);
  g.restore()
}
// Each stroke has a flexible stem and a whorl of separately unfurling petals.
function bloom(x,y,r,turn,palette,open=1){
  const colors=[['#dd3e24','#ff7146','#ffc181'],['#ffb539','#ffd675','#fff0b6'],['#fff0d5','#fff9df','#eaa884']];
  if(r<.4)return;
  g.save();g.translate(x,y);g.rotate(turn);g.scale(r/48,r/48);
  const c=colors[palette%3];
  for(let j=0;j<10;j++){
    g.save();g.rotate(j*2.4);const f=(j<5?.98:.74)*(.87+rand(j)*.25);
    g.scale(f*(.18+.82*open),f*(.4+.6*open));
    line('M-2 1Q-26 -17 -22 -35C-21 -50 -11 -45 -6 -50Q-3 -54 2 -49C15 -55 24 -42 21 -31Q18 -12 2 2Z',ink,1.5,c[+(j%3===0)]);
    line('M0 -4Q-17 -20 -18 -37M-1 -7Q-8 -22 -9 -43M3 -7Q10 -23 14 -38M5 -10L16 -27M-4 -9L-13 -23',ink,.67);
    line('M1 -8Q4 -22 3 -39M7 -19L10 -32',c[2],1.3);g.restore()
  }
  oval(0,0,12,12,ink);
  for(let j=0;j<22;j++){
    const a=j*TAU/22,r1=13+rand(j)*6;
    line('M0 0L'+cos(a)*r1+' '+sin(a)*r1,ink,1);oval(cos(a)*r1,sin(a)*r1,1.8,2.2,'#ffcc60',ink,.75)
  }
  oval(0,0,7,6,'#ffc454',ink,1);for(let i=0;i<7;i++)oval(sin(i)*4,cos(i)*3,1,1,ink);
  g.restore()
}
function leaf(x,y,s,angle,flip,hue=0){
  if(s<.1)return;
  g.save();g.translate(x,y);g.rotate(angle);g.scale(s/80,s/80*flip);
  line('M0 0Q28 -40 57 -24Q70 -20 83 -22Q59 13 29 4Z',ink,1.7,hue?'#41897c':'#72ae88');
  line('M1 0Q40 -4 78 -21M19 -3Q27 -8 36 -19M30 -6Q40 -13 44 -21M48 -11L58 -18M21 -3L36 1M36 -6L47 -3M54 -12L65 -11',ink,1.1);
  g.restore()
}
function flower(stem,t,force,offset=0){
  const {pts,done,id}=stem,n=pts.length;
  if(n<2)return;
  const unit=clamp(S/750,.62,1.42),a=done?clamp((t-done)/.64):0;
  const b=1-(1-a)**2*cos(a*4.9);
  const q=pts.map(([x,y],i)=>{
    const k=i/(n-1),s=k*k*unit;
    return [x+s*(sin(t*1.64+id)*5.2+force*11+offset),y+s*(6-5*cos(t*1.64+id)+abs(force*2))]
  });
  const [rx,ry]=pts[0],[ex,ey]=q[n-1];
  oval(rx,ry,27*unit,4*unit,'#30494142');
  g.save();g.translate(rx,ry);g.rotate(-.12);oval((ex-rx)*.32+13*unit,0,abs(ex-rx)*.32+18*unit,3*unit,'#30494132');g.restore();
  const p=new Path2D();p.moveTo(rx,ry);
  for(let i=1;i<n-1;i++)p.quadraticCurveTo(...q[i],(q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2);
  p.lineTo(ex,ey);line(p,ink,7*unit);line(p,'#68a985',4*unit);
  for(let i=3,side=1;i<n-1;i+=5,side*=-1){
    const [x,y]=q[i],[px,py]=q[i-2],ang=Math.atan2(y-py,x-px);
    leaf(x,y,unit*min(62,(n-i)*12)*(.65+.4*rand(i+id)),ang+side*.97,side,side===1)
  }
  leaf(rx,ry,unit*30,3.72,-1,1);leaf(rx,ry,unit*26,-.52,1);
  bloom(ex,ey,(9+b*(30+rand(id)*12))*unit,force*.095+sin(t+id)*.12+id,id,b)
}
function petals(t,m,count=32){
  for(let i=0;i<count;i++){
    const d=rand(51+i),x=fract(rand(i)+t*(.008+d*.018)*m)*W,y=fract(rand(i+7)-t*.016*m)*H;
    const s=S*(.0015+.005*d*d);
    g.save();g.translate(x-cam.x*d*27,y+sin(i+t*1.2)*7-cam.y*d*20);g.rotate(i+sin(t+i));oval(0,0,s,s*.52,i%6?'#fff5c6ce':'#e86838',d>.85?ink:null,.45);g.restore()
  }
}
function seaLife(flow){
  for(let i=0;i<34;i++){
    const group=i<17?1:-1;
    const x=fract(T*.037+rand(i)*.3+.3*group)*1.6-.3;
    const y=H*((group===1?.28:.63)+.08*rand(i+59)) + 9*sin(T*1.3+i);
    g.save();g.translate((group===1?x:1-x)*W-cam.x*19,y-cam.y*11);
    const s=S*.0007*(.6+rand(i+20));g.scale(s*group,s);
    g.rotate(.12*sin(T*2.5+i));g.globalAlpha=.54;
    line('M-15 0Q9 -13 25 0Q7 10 -14 1L-25 8L-23 -7Z','#0e4553',1.4,i%5?'#77bcb0':'#fcb370');
    oval(16,-1,1.4,1.4,ink);g.restore()
  }
  for(let i=0;i<93;i++){
    const k=rand(i+512),q=fract(rand(i*3)+flow*(.04+k*.079));
    const x=W*rand(i+1)+sin(T*1.2+i)*14-cam.x*k*38,y=H*(1-q);
    const r=S*(.002+.013*k**4);
    oval(x,y,r,r,'#c8ffff17','#dcfff79e',.9);oval(x-r*.27,y-r*.45,r*.36,r*.17,'#ffffdab9')
  }
}
function windCloud(x,y,w,f){
  g.save();g.translate(x,y);g.scale(w*.01,w*.01);g.globalAlpha=f;
  line('M-54 0Q-42 -1 -38 -9Q-35 -14 -26 -12C-19 -29 -3 -24 0 -15Q15 -21 20 -8Q32 -12 39 -4L52 -1Q41 1 35 2Q22 7 9 3Q-9 7 -15 4Q-35 9 -54 0Z','#7c666d',.44,'#fff5db');
  line('M-49 0Q-23 3 -17 -3Q-11 1 7 -2Q21 3 32 -2L46 -1Q27 6 12 3Q-6 7 -12 3Q-36 8 -49 0Z','#b08181',.18,'#e9c6be');g.restore()
}
function airFlow(distance,boost,front){
  for(let i=1;i<=78;i++){
    const z=fract(rand(i*9)+distance*(.12+rand(i+11)*.1)),p=z*z;
    if((z>.84)!==front)continue;
    const dx=(rand(i)-.5)*1.95,dy=.12+.86*rand(i*5);
    const x=W*(.5+dx*(p+.13)-cam.x*p*.22),y=H*(.14+dy*(p*1.36+.08)-cam.y*p*.16);
    if(i%8===0&&abs(dx)>.22)windCloud(x,y,W*(.054+.31*p),clamp(z*3,0,.92));
    else if(i%4===0)star(x,y,z*(3+7*boost),cream);
    else{
      const len=(.002+.06*boost)*p;
      g.globalAlpha=(.22+boost*.55)*z;line('M'+x+' '+y+'l'+(dx*W*len)+' '+(H*dy*len),i%3?cream:ink,1+z);g.globalAlpha=1
    }
  }
}
function rock(x,y,r,a=0){
  g.save();g.translate(x,y);g.rotate(a);g.scale(r/40,r/40);
  line('M-40 3L-32 -10L-18 -16L9 -18L26 -14L38 -5L41 4L26 11L-19 12Z',ink,1.6,'#876967');
  line('M-40 3L-32 -10L-18 -16L9 -18L26 -14L38 -5L24 -1L7 -3L-9 4L-29 0Z',ink,1.2,'#e9bc93');
  line('M-9 4L-5 11M24 -1L28 10M-28 1L-23 10M-25 -8L-16 -13L-7 -12M16 1L11 8M21 2L18 6M-36 3L-29 8',ink,1.2);
  for(let i=0;i<17;i++)oval(rand(i)*43-22,-rand(i+8)*8-4,.7,.4,ink);
  g.restore()
}
function splash(x,y,r,t){
  if(t>1.7)return;
  g.save();g.globalAlpha=clamp(1-t/1.7);
  for(let i=0;i<3;i++){let d=r*(.9+t*(.8+.84*i));oval(x,y,d,d*.23,null,cream,2-i*.35)}
  for(let i=0;i<19;i++){
    const u=t*(1.22+rand(i)),v=4*u*(1-u);
    if(v>0)oval(x+(i%2?1:-1)*r*(.65+u*rand(i+30)*2.7),y-r*v*(.46+rand(i+5)*1.2),r*.055,r*.12,cream,ink,.55)
  }
  g.restore()
}
