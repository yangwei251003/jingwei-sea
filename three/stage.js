// Real-time stage. Right-handed world: Y up, flight towards -Z.
// Book typography, subtitles and focus are shared with the Canvas edition.
(() => {
'use strict';
const B=window.THREE;
if(!B)return;
const V=B.Vector3,rad=Math.PI/180;
const {sin,cos,tan,min,max,abs,exp,hypot}=Math;
const sat=(n,l=0,h=1)=>max(l,min(h,n)),frac=n=>n-Math.floor(n);
const noise=n=>frac(sin(n*433+33.3)*7247.37);


function teardown(scene){
  const resources=new Set();
  scene.traverse(o=>{
    if(o.geometry)resources.add(o.geometry);
    if(o.isInstancedMesh)resources.add(o);
    if(o.material)for(const mat of [].concat(o.material)){
      if(mat.map)resources.add(mat.map);
      resources.add(mat)
    }
  });
  for(const resource of resources)resource.dispose();
  scene.clear()
}

// Reproject the painted landscape from a reference camera. The field and
// beach meet a vertical cyclorama at the far end, with a continuous horizon.
function landscape(scene,reference,idx,img){
  if(!img?.naturalWidth||img.src.startsWith('file:'))return null;
  const portrait=W/H<1.65,aspect=W/H;
  const scale=max(W/img.width,H/img.height)*1.104;
  const iw=img.width*scale,ih=img.height*scale;
  const off=sat((idx===5&&portrait?.414:.5)*iw-W/2,0,iw-W);
  // Authored in sRGB and sampled unlit, so we can copy the encoded colours.
  const map=new B.Texture(img);map.needsUpdate=true;
  // Keep UVs in projective coordinates until the fragment stage. Linear UV
  // interpolation across a frustum-shaped quad would shear the horizon.
  const mat=new B.ShaderMaterial({
    uniforms:{painting:{value:map}},side:B.DoubleSide,
    vertexShader:`attribute float paperDepth;
      varying vec3 texPaper;
      void main(){
        texPaper=vec3(uv,1.)*paperDepth;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 texPaper;
      uniform sampler2D painting;
      void main(){
        gl_FragColor=texture2D(painting,texPaper.xy/texPaper.z);
      }`
  });
  mat.map=map;
  const count=112,pos=[],uv=[],indices=[],depth=[];
  const floor=idx===4?-.24:-.042;
  const Hf=tan(rad*reference.fov*.5);
  for(let j=0;j<=count;j++){
    const y=1.099*(1-2*j/count);
    for(let sign of [-1,1]){
      const x=1.099*sign;
      const ray=new V(x*Hf*aspect,y*Hf,-1).applyQuaternion(reference.quaternion);
      const length=idx===2?19:idx===5?min(30,8.9+max(-1.2,y*4)):ray.y<0?min(72,(floor-reference.position.y)/ray.y):72;
      depth.push(length);pos.push(...ray.multiplyScalar(length).add(reference.position).toArray());
      uv.push((off+W*(1+x)*.5)/iw,.5+y*H/(2*ih));
    }
    if(j){const k=2*j;indices.push(k-2,k,k-1,k,k+1,k-1)}
  }
  const mesh=new B.BufferGeometry();
  mesh.setAttribute('position',new B.Float32BufferAttribute(pos,3));
  mesh.setAttribute('paperDepth',new B.Float32BufferAttribute(depth,1));
  mesh.setAttribute('uv',new B.Float32BufferAttribute(uv,2));mesh.setIndex(indices);
  const page=new B.Mesh(mesh,mat);page.name='Painted stage';scene.add(page);return page
}
function canvasMap(w,h,paint){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  paint(el.getContext('2d'),w,h);
  const map=new B.CanvasTexture(el);map.colorSpace=B.SRGBColorSpace;return map
}
function sprite(scene,map,w,h,opacity=1,additive=false){
  const o=new B.Sprite(new B.SpriteMaterial({map,transparent:true,opacity,depthWrite:false,blending:additive?B.AdditiveBlending:B.NormalBlending}));
  o.scale.set(w,h,1);scene.add(o);return o
}
function glow(scene){
  const map=canvasMap(128,128,c=>{
    const a=c.createRadialGradient(64,64,0,64,64,64);
    a.addColorStop(0,'#ffde82');a.addColorStop(.5,'#fbb95042');a.addColorStop(1,'#ffcc6800');c.fillStyle=a;c.fillRect(0,0,128,128)
  });
  return sprite(scene,map,2.32,2.32,.67,true)
}
function brushGuide(scene){
  const map=canvasMap(180,480,c=>{
    c.lineWidth=3;c.strokeStyle='#23423e';c.lineCap='round';c.setLineDash([5,13]);
    c.beginPath();c.moveTo(90,440);c.bezierCurveTo(30,320,32,228,92,103);c.stroke();c.setLineDash([]);
    c.beginPath();c.moveTo(64,120);c.lineTo(92,98);c.lineTo(95,134);c.stroke();
    for(let d of [-1,1]){
      c.fillStyle=d<0?'#3c8679':'#71ac89';c.beginPath();c.moveTo(90,461);c.quadraticCurveTo(90,416,90+60*d,408);c.quadraticCurveTo(90+54*d,455,90,461);c.fill();c.stroke()
    }
  });
  return sprite(scene,map,.78,2.08)
}
function pollen(scene,n=67){
  const a=new Float32Array(n*3),geom=new B.BufferGeometry(),p=new B.BufferAttribute(a,3);
  geom.setAttribute('position',p);
  const map=canvasMap(32,32,c=>{c.fillStyle='#fff8cd';c.strokeStyle='#4f554e';c.lineWidth=2;c.beginPath();c.ellipse(16,16,14,10,.45,0,Math.PI*2);c.fill();c.stroke()});
  const pts=new B.Points(geom,new B.PointsMaterial({map,size:.060,transparent:true,opacity:.83,depthWrite:false}));
  pts.frustumCulled=false;scene.add(pts);
  return t=>{
    for(let i=0;i<n;i++)p.setXYZ(i,(frac(noise(i)+t*.012)-.5)*19,.1+frac(noise(i*4.8)+t*.024)*5+.21*sin(i+t*1.2),4-noise(i+74)*13);
    p.needsUpdate=true
  }
}
function atmosphere(scene){
  // Folded paper cloud silhouettes at several different altitudes.
  const maps=[0,1,2].map(j=>canvasMap(640,220,(c,w,h)=>{
    c.strokeStyle='#5d5668';c.lineWidth=2.1;c.lineJoin='round';
    const path=new Path2D('M6 172 Q42 164 79 132 Q107 106 145 115 Q166 74 209 82 C247 2 369 8 390 81 Q445 63 478 111 Q511 100 548 140 Q573 160 631 171 Q554 173 498 184 Q410 193 371 181 Q314 193 276 185 Q150 198 109 177Z');
    c.fillStyle=['#fff7df','#ffeccc','#fcf0d8'][j];c.fill(path);c.stroke(path);
    c.fillStyle='#e4c5be';const sh=new Path2D('M32 171 Q120 167 141 144 Q194 147 246 159 Q290 137 332 154 Q386 122 399 101 C391 162 531 163 584 171 Q500 176 452 184 L371 179 Q308 189 273 181 Q126 195 107 173Z');
    c.fill(sh);c.lineWidth=1.4;c.stroke(new Path2D('M141 145 Q171 122 208 143 M263 69 C277 45 305 41 324 49 M353 143 Q396 121 405 102 M501 141 Q522 138 539 151'));
    for(let i=0;i<19;i++){c.beginPath();c.moveTo(220+i*5,165);c.lineTo(208+i*5,175-noise(i)*7);c.stroke()}
  }));
  const clouds=Array.from({length:19},(_,i)=>{
    const w=3+noise(i+7)*10;const o=sprite(scene,maps[i%3],w,w*(.18+noise(i)*.16));
    o.position.set((i%2?1:-1)*(6+noise(i*3)*13),2.6+noise(i+3)*9,0);return o
  });
  const N=143,geometry=new B.BufferGeometry();
  const pos=new B.BufferAttribute(new Float32Array(N*6),3);
  geometry.setAttribute('position',pos);
  const streaks=new B.LineSegments(geometry,new B.LineBasicMaterial({color:0xfff6d4,transparent:true,depthWrite:false,opacity:.75}));
  streaks.frustumCulled=false;scene.add(streaks);
  return (distance,t,boost)=>{
    clouds.forEach((o,i)=>{
      const z=distance-4.2*i;
      o.position.z=z-79.8*Math.ceil((z-13)/79.8);
      o.material.opacity=sat((o.position.z+65)*.044)*sat((9-o.position.z)*.25)
    });
    for(let i=0;i<N;i++){
      const x=(noise(i+21)-.5)*25,y=1+noise(i+2)*10.1,z=10-frac((noise(i+25)*47-distance*1.11)/47)*47;
      const len=.074+(.073+.86*boost)*noise(i+25);
      pos.setXYZ(i*2,x,y,z);pos.setXYZ(i*2+1,x-.024*len,y-.024*len,z+len)
    }
    pos.needsUpdate=true;streaks.material.opacity=.23+.62*boost
  }
}
function wake(scene){
  const size=48,p=new B.BufferAttribute(new Float32Array(size*6),3);
  const geo=new B.BufferGeometry();geo.setAttribute('position',p);
  const lines=new B.LineSegments(geo,new B.LineBasicMaterial({color:0xffefbf,transparent:true,depthWrite:false}));
  lines.frustumCulled=false;scene.add(lines);
  const record=[];
  let tips;
  return (obj,d,boost)=>{
    if(!tips)tips=['Left wing','Right wing'].map(name=>{
      const wing=obj.getObjectByName(name),pts=wing.geometry.attributes.position;
      let index=0;
      for(let i=1;i<pts.count;i++)if(abs(pts.getX(i))>abs(pts.getX(index)))index=i;
      return ()=>wing.localToWorld(new V().fromBufferAttribute(pts,index))
    });
    record.unshift([tips[0](),tips[1](),d]);
    if(record.length>size/2+1)record.pop();
    let k=0;
    for(let j=1;j<record.length;j++)for(let side=0;side<2;side++)for(const f of [record[j-1],record[j]]){
      const v=f[side];p.setXYZ(k++,v.x,v.y-(d-f[2])*.065,v.z+d-f[2])
    }
    geo.setDrawRange(0,k);p.needsUpdate=true;lines.material.opacity=.035+boost*.38
  }
}
// Pin the cast shadow to the sea. Share the bird's live articulated buffers.
function seaShadow(scene,bird){
  const flat=new B.Group();flat.scale.y=.001;scene.add(flat);
  const black=new B.MeshBasicMaterial({color:0x438882,side:B.DoubleSide,depthWrite:true});
  const shadow=bird.root.clone();shadow.traverse(n=>{if(n.isMesh)n.material=black});
  const source=[],dest=[];bird.root.traverse(o=>source.push(o));shadow.traverse(o=>dest.push(o));
  flat.add(shadow);
  return ()=>{
    for(let j=0;j<source.length;j++){
      dest[j].position.copy(source[j].position);dest[j].quaternion.copy(source[j].quaternion);
      dest[j].scale.copy(source[j].scale);dest[j].visible=source[j].visible
    }
    flat.position.set(.53,.028,-bird.root.position.y*.78)
  }
}

class Stage {
  constructor(gl){
    this.renderer=new B.WebGLRenderer({canvas:gl.canvas,context:gl,antialias:true,alpha:true});
    this.renderer.setClearColor(0x000000,0);
    this.gl=gl;this.camera=new B.PerspectiveCamera(48,W/H,.065,178);
    this.ray=new B.Raycaster();this.screen=new B.Vector2();
    this.scale=1;this.samples=0;this.elapsed=0;
    this.resize();this.open(0)
  }
  resize(resolutionOnly=false){
    const ratio=min(dpr,Math.sqrt(2550000/(W*H)))*this.scale;
    this.renderer.setSize(Math.round(W*ratio),Math.round(H*ratio),false);
    this.camera.aspect=W/H;this.camera.updateProjectionMatrix();this.backdrop=null;
    if(this.scene&&!resolutionOnly)this.rebuildPlate()
  }
  rebuildPlate(){
    if(this.plane){
      this.scene.remove(this.plane);this.plane.geometry.dispose();this.plane.material.map.dispose();this.plane.material.dispose();this.plane=null
    }
    if(this.index===0||this.index===3)return;
    const image=this.index===2&&W/H<.88&&reef.naturalWidth?reef:images[this.index];
    this.img=image;this.reference.aspect=W/H;this.plane=landscape(this.scene,this.reference,this.index,image)
  }
  open(idx){
    if(this.scene)teardown(this.scene);
    this.backdrop=null;this.index=idx;this.distance=0;this.speed=4;this.root=null;
    this.heading=0;this.bank=0;this.climb=0;this.swivel=0;
    for(const part of ['plane','img','bird','garden','rocks','fish','guide','sea','islands','clouds','shadow','trail','sprig','bud','halo','focus','motes'])this[part]=null;
    const c=this.camera,s=this.scene=new B.Scene();
    c.fov=48;c.position.set(0,idx===2?0:2.05,6.4);
    c.rotation.set(idx===2?0:-.181,0,0,'YXZ');
    c.updateProjectionMatrix();c.updateMatrixWorld();this.reference=c.clone();this.rebuildPlate();
    if(idx===1||idx===5){
      this.garden=createGarden3D(s);this.motes=pollen(s,idx===1?70:46);
      if(idx===1){this.guide=brushGuide(s);this.guide.position.set(0,.97,.14)}
    }
    if(idx===2){
      this.fish=createShoal3D(s);
      this.sprig=new B.Group();s.add(this.sprig);
      this.bud=createGarden3D(this.sprig);
      this.bud.begin(new V(0,0,0),palette,T-3);
      for(let i=1;i<=16;i++)this.bud.extend(new V(-sin(i*.4)*.08,.0625*i,0),T-3);
      this.bud.end(T-2);this.halo=glow(s);
      this.sprig.getObjectByName('Garden · ground shadows').visible=false
    }
    if(idx===3||idx===4||idx===0){this.bird=createBird3D();s.add(this.bird.root)}
    if(idx===3||idx===4)this.sea=createSea3D(s,idx);
    if(idx===3){
      s.fog=new B.Fog(0xffe1ba,24,78);this.islands=createIslands3D(s);
      this.clouds=atmosphere(s);this.trail=wake(s);this.shadow=seaShadow(s,this.bird)
    }
    if(idx===4){
      this.rocks=createRocks3D(s);
      this.focus=new B.Group();s.add(this.focus);
      for(let i=0;i<2;i++){
        const ring=new B.Mesh(new B.RingGeometry(.91,1,64),new B.MeshBasicMaterial({color:0xfff7c5,transparent:true,side:B.DoubleSide,depthWrite:false}));
        ring.rotation.x=-Math.PI/2;this.focus.add(ring)
      }
      const jewel=new B.Mesh(new B.OctahedronGeometry(.076),new B.MeshBasicMaterial({color:0xffec98}));
      jewel.scale.y=1.8;this.focus.add(jewel)
    }
    this.view(0)
  }
  cast(x,y){
    this.screen.set(2*x/W-1,1-2*y/H);this.ray.setFromCamera(this.screen,this.camera);
    return this.ray.ray
  }
  floor(x,y){
    const ray=this.cast(x,y);
    return ray.at(-ray.origin.y/min(-.015,ray.direction.y),new V())
  }
  place(x,y,z){
    const ray=this.cast(x,y);
    return ray.at((z-ray.origin.z)/ray.direction.z,new V())
  }
  begin(x,y,id){
    if(!this.garden)return;
    if(this.guide)this.guide.visible=false;
    this.root=this.floor(x,max(y,.54*H));this.dragOrigin=[x,y];this.garden.begin(this.root,id,T)
  }
  extend(x,y){
    if(!this.root)return;
    const [x0,y0]=this.dragOrigin;
    // The stroke leans away from the camera as it lengthens.
    const length=hypot(x-x0,y-y0)/H;
    let p=this.place(x,y,this.root.z-min(1.4,length*.98));
    if(p.y<.005)p=this.floor(x,y);
    p.y=max(.008,p.y);this.garden.extend(p,T)
  }
  end(){if(this.root)this.garden.end(T);this.root=null}
  target(i){return this.floor(W*(stX[i]+pointer.nx*.048),H*(stY[i]+pointer.ny*.012))}
  drop(i){
    const p=this.bird.root.getObjectByName('Worn pebble');
    const origin=(p||this.bird.root).getWorldPosition(new V());
    const target=this.target(i);
    this.rocks.drop(origin,target,(.54-.018*i)*min(1,W/H*1.3),T);
    return sat(target.x*.27,-1,1)
  }
  view(dt){
    const c=this.camera,idx=this.index,m=moving?1:0;
    const x=cam.x*m,y=cam.y*m,roll=cam.roll*m;
    const still=gentle?.43:1,arc=sat(1-age/2.4)**3*still*m;
    const rise=(.006*sin(1.46*T)+.003*sin(.68*T))*still*m;
    if(idx===3){
      // Camera follows the bird through a separate damped mount.
      this.swivel+=(x-this.swivel)*(1-exp(-4.6*dt));
      const turn=sat(cam.x*.32+cam.vx*.068,-.66,.66);
      this.bank+=(turn-this.bank)*(1-exp(-8*dt));
      this.heading+=(-.145*cam.x-this.heading)*(1-exp(-5.4*dt));
      this.speed+=((4.4+boost*11.8)-this.speed)*(1-exp(-dt*3.9));
      this.distance+=dt*this.speed;
      const surge=(this.speed-4.4)/11.8;
      const low=(1.78*surge+.6*sin(this.distance*.061))*m+.98*cam.y;
      const bx=(1.85*cam.x+.42*sin(this.distance*.042)*m)*min(1,W/H*1.14);
      const by=7-low+.098*sin(wing*7.5-.86);
      this.climb+=((low-this.climb)*(1-exp(-dt*4.6)));
      const pitch=.535+arc*.26+.053*y-.062*surge*m+.043*sin(this.distance*.052)*m;
      const len=6.58+surge*.42+arc*1.05;
      const cx=(1.54*this.swivel+.29*sin(this.distance*.042)*m)*min(1,W/H);
      c.position.set(cx,7-this.climb+len*sin(pitch)+rise*5,2+len*cos(pitch));
      c.rotation.set(-pitch+.021*y,.048*this.swivel,.09*x-.85*roll+.052*sin(this.distance*.052)*m,'YXZ');
      c.fov=50+(moving?9.5:2.7)*surge;
      const r=this.bird.root;
      r.position.set(bx,by,2);r.rotation.set(-.10*cam.y-.03*cam.vy,this.heading,0,'YXZ');
      r.scale.setScalar(2.55*min(1,W/H*.86));
      this.bird.update(wing,this.bank,.29+.49*boost,false);
      this.shadow();this.trail(r,this.distance,boost,wing)
    }else if(idx===0){
      c.fov=43;c.position.set(0,0,6.4);c.rotation.set(0,0,0);
      c.updateMatrixWorld();c.updateProjectionMatrix();
      const r=this.bird.root,small=sh>sw*.64;
      const s=sw*(small?.48:.37)*6.4*tan(rad*c.fov*.5)/H;
      r.position.copy(this.place(W*.5+sw*(.035*x+sin(T*.74)*.013*m),topY+sh*((small?.5:.493)+y*.057+rise*2),0));
      r.scale.setScalar(s);r.rotation.set(1.02+.14*y,-x*.29,0,'YXZ');
      this.bird.update(T*.52,x*.18+cam.vx*.03+sin(T*.85)*.05*m,m?.51:.07,false)
    }else{
      const tilt=idx===2?0:.181,h=idx===2?0:2.05;
      const impact=idx===4?cam.kick*m:0;
      const dx=(idx===2?.46:.222)*x*min(1,W/H),dy=-(idx===2?.21:.116)*y+rise;
      const dist=idx===2?10:11.45;
      c.position.set(dx,h+dy+.043*impact*sin(T*46),6.4-.15*arc);
      c.rotation.set(-tilt-dy*cos(tilt)/dist,dx/(dist*cos(tilt)),
        -.53*roll*min(1,W/H,2.3*H/W)+.0035*impact*cos(55*T),'YXZ');
      c.fov=48-arc*2-(idx===5?sat(age/18)*1.38*m:0)
    }
    c.updateProjectionMatrix();c.updateMatrixWorld()
  }
  render(dt){
    const idx=this.index;
    if(this.gl.isContextLost())return;
    this.view(dt);
    const wind=sat(cam.vx*.40+cam.x*.096,-1.8,1.8);
    if(idx>0&&idx!==3){
      const image=idx===2&&W/H<.88&&reef.naturalWidth?reef:images[idx];
      if(image!==this.img||(!this.plane&&image.naturalWidth&&!image.src.startsWith('file:')))this.rebuildPlate();
      if(!this.plane)sceneBase(+moving*.55,boost)
    }
    if(idx===1||idx===5){
      this.garden.update(T,dt,wind);this.motes(T);
      if(this.guide)this.guide.material.opacity=.77+.22*sin(T*3)
    }else if(idx===2){
      this.fish.update(T,dt,this.camera,pointer.nx,pointer.ny,boost);
      this.bud.update(T,dt,wind*.5);
      const fx=.5+.1*cam.x+sin(T*1.36)*.022,fy=.62-.46*lift+cos(T*2)*.012;
      const v=this.place(W*fx,H*fy,.1+.65*lift);
      this.halo.position.copy(v);this.halo.position.z-=.3;
      const flowerSize=min(W/H*1.35,.96);
      this.sprig.position.copy(v);this.sprig.position.y-=flowerSize;
      this.sprig.rotation.set(.06*sin(T),.32*sin(T*1.4),.14*sin(T*.81)+cam.x*.12);
      this.sprig.scale.setScalar(flowerSize)
    }else if(idx===3){
      this.islands.update(this.distance,T);this.sea.update(this.distance,T);
      this.clouds(this.distance,T,boost)
    }else if(idx===4){
      this.sea.update(0,T);
      const j=things.length,body=this.bird.root;
      const span=min(1.94,1.46*W/H);
      body.position.copy(this.place((.345+.18*cam.x)*W,(.269+.031*cam.y+.012*sin(T*1.9))*H,-1));
      body.rotation.set(.085,-1.34,.095);body.scale.setScalar(span);
      this.bird.update(T*.82,cam.x*.15,.61,j<5&&(!j||T-things[j-1].time>.38));
      this.rocks.update(T,dt);this.focus.visible=j<5;
      if(j<5){
        this.focus.position.copy(this.target(j));this.focus.position.y=.036;
        this.focus.scale.setScalar(min(W/H*1.45,1));
        this.focus.children.forEach((thing,i)=>{
          if(i===2){thing.position.y=.21+.046*sin(T*4);thing.rotation.y=T*2;return}
          const u=frac(T*.68+.5*i);thing.scale.setScalar(.11+(.85-j*.11)*u);thing.material.opacity=1-u
        })
      }
    }
    this.renderer.render(this.scene,this.camera);
    if(!changing&&age>1){
      this.samples++;this.elapsed+=dt;
      if(this.samples>=54){
        const avg=this.elapsed/this.samples;
        const next=avg>.033?max(.62,this.scale-.13):avg<.019?min(1,this.scale+.04):this.scale;
        if(abs(next-this.scale)>.001){this.scale=next;this.resize(true)}
        this.samples=this.elapsed=0
      }
    }
  }
}
window.webglStage=()=>{
  const canvas=$('depth');
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
  return gl?new Stage(gl):null
};
})();
