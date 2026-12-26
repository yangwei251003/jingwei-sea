// Stepping stones, wave fronts and spray share one absolute impact clock.
// Y is up. The rock model's local origin is its footprint on the sea.
(() => {
  'use strict';
  const {sin,cos,PI,exp,max,min}=Math,TAU=PI*2,FLIGHT=.62;
  const blend=(a,b,t)=>a+(b-a)*t;
  const rand=i=>{const n=sin(i*129.37+89)*29518.4;return n-Math.floor(n)};
  const ink=0x34353e,cream=0xffefd0,pale=0xfff8dd,foam=0xb3eee3;
  const tones=new Map();
  function color(hex){
    if(!tones.has(hex))tones.set(hex,new THREE.Color(hex));
    return tones.get(hex)
  }

  // Build mineral facets once per stone. Ink follows the broken lip, with
  // small weathering strokes interpolated on the facets themselves.
  function carve(seed){
    const faces=[],lines=[],steps=13;
    const cut=(a,b,c)=>[blend(a[0],b[0],c),blend(a[1],b[1],c),blend(a[2],b[2],c)];
    const trace=(a,b,c=ink)=>lines.push([a,b,c]);
    const face=(a,b,c,col)=>faces.push([a,b,c,col]);
    const slab=(a,b,c,d,col)=>{face(a,b,c,col);face(a,c,d,col)};
    const angle=rand(seed)*.64,depth=.56+.14*rand(seed+3);
    const ring=[];
    const peak=[-.17,.39+.09*rand(seed+4),-.1];
    for(let j=0;j<steps;j++){
      const i=seed*steps+j,phi=angle+TAU*(j+.31*rand(i))/steps;
      const x=cos(phi)*(.9+.14*rand(i+96)),z=depth*sin(phi)*(.91+.13*rand(i+71));
      const bevel=.72+.18*rand(i+65);
      ring.push([[x*.94,-.125,z*.94],[x,.085+.049*rand(i+49),z],
        [x*bevel,.238+.088*rand(i+28),z*bevel],[x*bevel*.77-.062,.341+.053*rand(i+56),z*bevel*.76]])
    }
    const sides=[0x825f61,0xa47166,0xb88272,0xd69a79,0xddaa84];
    const cap=[0xf1be93,0xf7c89c,0xfbd6a3,0xf9c993,0xe9b180];
    for(let k=0;k<steps;k++){
      const [a,b,c,d]=ring[k],[e,f,g,h]=ring[(k+1)%steps];
      const i=seed*97+k,s=min(4,max(0,Math.floor((1-b[0])*1.85+rand(i)*1.1)));
      const light=cap[Math.floor(5*rand(i+9))];
      face(a,e,[0,-.12,0],0x544956);
      slab(a,e,f,b,0x66515a);slab(b,f,g,c,sides[s]);slab(c,g,h,d,light);
      face(d,h,peak,cap[min(4,s+1)]);
      trace(a,e);trace(b,f,0x513e49);trace(c,g);
      if(k%3!==2){trace(b,c);trace(c,cut(d,c,.4),0x7e5247)}
      if(k%4===0)trace(d,h,0xac7255);
      for(let q=0;q<3;q++){
        const u=.14+q*.175;
        const start=cut(c,b,u),end=cut(c,g,u);
        if(s<=2)trace(cut(start,end,.1),cut(start,end,.61),0x613f44)
      }
      const spot=cut(cut(d,h,.17+.5*rand(i+4)),peak,.14+.55*rand(i+19));
      trace(spot,cut(spot,peak,.04+.07*rand(i)),0x87594c)
    }
    return {faces,lines,depth}
  }

  // Each batch writes unlit flat colour and its individual outlines directly.
  function sheet(scene,name,capacity,material,wire=false){
    const geometry=new THREE.BufferGeometry();
    const array=()=>new THREE.BufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage);
    const pos=array(),rgb=array();
    geometry.setAttribute('position',pos);geometry.setAttribute('color',rgb);
    geometry.setDrawRange(0,0);
    const obj=wire?new THREE.LineSegments(geometry,material):new THREE.Mesh(geometry,material);
    obj.frustumCulled=false;obj.name=name;
    if(wire)obj.renderOrder=3;
    scene.add(obj);
    let count=0;
    function vertex(x,y,z,tint){
      const c=color(tint);
      pos.setXYZ(count,x,y,z);rgb.setXYZ(count++,c.r,c.g,c.b)
    }
    function point(p,tint){vertex(p[0],p[1],p[2],tint)}
    function triangle(a,b,c,tint){point(a,tint);point(b,tint);point(c,tint)}
    function edge(a,b,tint=ink){point(a,tint);point(b,tint)}
    function commit(){
      geometry.setDrawRange(0,count);
      for(const attr of [pos,rgb]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,count*3);attr.needsUpdate=true
      }
      count=0
    }
    function dispose(){scene.remove(obj);geometry.dispose();material.dispose()}
    return {vertex,point,triangle,edge,commit,dispose}
  }

  window.createRocks3D=function createRocks3D(scene){
    const stones=[];
    let fill,pen,shade;
    const faceMat=opts=>new THREE.MeshBasicMaterial({
      vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1,...opts
    });
    function init(){
      fill=sheet(scene,'East Sea · rocks and spray',24000,faceMat());
      pen=sheet(scene,'East Sea · mineral contours',6200,new THREE.LineBasicMaterial({vertexColors:true}),true);
      shade=sheet(scene,'East Sea · shadow',600,faceMat({opacity:.29,transparent:true,depthWrite:false}));
    }
    function drop(origin,target,radius,t){
      if(!fill)init();
      if(stones.length===5)stones.shift();
      const seed=stones.length+3;
      stones.push({start:origin.clone(),end:target.clone(),r:radius,time:t,seed,model:carve(seed)})
    }
    function stone(s,t){
      const age=t-s.time,landed=t>=s.time+FLIGHT;
      const u=landed?1:min(.99999999,max(0,age/FLIGHT)),after=max(0,t-(s.time+FLIGHT));
      const rise=1-exp(-after*8.7)*cos(after*7.8);
      const r=u<1?blend(.066,s.r*.29,u**1.4):s.r*(.29+.71*rise);
      const a=s.start,b=s.end,x=blend(a.x,b.x,u),z=blend(a.z,b.z,u);
      // The lowest facet meets the mean water plane at the audio cue.
      const y=u<1?blend(a.y,b.y+.305*r,u)+(a.y-b.y)*.81*u*(1-u)-r*.18:
        b.y+.125*r*exp(-after*27)+.082*r*sin(after*16)*exp(-after*4.7)+sin(age*2.3+s.seed)*.008*rise;
      const scaleY=u<1?blend(1.8,1,u):1;
      const roll=TAU*u,pitch=sin(PI*u)*1.64;
      const c=cos(roll),d=sin(roll),e=cos(pitch),f=sin(pitch);
      function toWorld(p){
        const h=(p[1]-.18)*scaleY;
        const px=p[0]*c-h*d,py=p[0]*d+h*c;
        return [x+r*px,y+r*(e*py-p[2]*f+.18),z+r*(py*f+p[2]*e)]
      }
      for(const [a,b,c,col] of s.model.faces)fill.triangle(toWorld(a),toWorld(b),toWorld(c),col);
      for(const [a,b,col] of s.model.lines)pen.edge(toWorld(a),toWorld(b),col);
      const floor=s.end.y+.025;
      const rad=r*(1.1+.14*(1-u));
      for(let k=0;k<24;k++){
        shade.vertex(x+.16*r,floor,z,0x27555d);
        for(let j=k;j<k+2;j++){
          shade.vertex(x+.16*r+rad*cos(j*TAU/24),floor,z+rad*s.model.depth*sin(j*TAU/24),0x27555d)
        }
      }
      if(landed)water(s,r,after)
    }

    function water(s,r,t){
      const {x,y,z}=s.end,seed=s.seed;
      const surf=y+.032;
      // Space each annulus in world units. Foreshortening comes from the
      // camera, including when a passing wave momentarily hides its back arc.
      function ripple(size,ratio,width,turn,broken,tint){
        for(let k=0;k<48;k++){
          const a=k*TAU/48,b=(k+1)*TAU/48;
          if(broken&&sin(3*a+turn)+cos(5*a-turn)<-.82)continue;
          const wa=width*(.68+.38*cos(4*a+turn)+.2*sin(17*a)),wb=width*(.68+.38*cos(4*b+turn)+.2*sin(17*b));
          const ax=cos(a),az=sin(a)*ratio,bx=cos(b),bz=sin(b)*ratio;
          const ar=size+.014*sin(7*a+turn),br=size+.014*sin(7*b+turn);
          fill.vertex(x+ar*ax,surf,z+ar*az,tint);
          fill.vertex(x+br*bx,surf,z+br*bz,tint);
          fill.vertex(x+(br+wb)*bx,surf,z+(br+wb)*bz,tint);
          fill.vertex(x+ar*ax,surf,z+ar*az,tint);
          fill.vertex(x+(br+wb)*bx,surf,z+(br+wb)*bz,tint);
          fill.vertex(x+(ar+wa)*ax,surf,z+(ar+wa)*az,tint)
        }
      }
      ripple(r*1.025,s.model.depth,.114*r,seed+t*1.7,false,cream);
      ripple(r*(1.26+sin(t*1.9)*.058),s.model.depth+.036,.059*r,seed-t*2.1,true,pale);
      if(t>=1.72)return;
      for(let j=0;j<3;j++){
        const a=t-.121*j;
        if(a<0||a>=1.45)continue;
        const w=(1-a/1.45)**1.5;
        ripple(s.r*(.48+2.32*a),.88,.114*s.r*w,a*3+seed+j,j>0,j===1?foam:pale)
      }
      if(t<=0||t>.87)return;
      // Crown sheets part into independent falling drops under gravity.
      for(let k=0;k<24;k++){
        const phi=TAU*k/24,dir=cos(phi),cross=sin(phi),n=seed*57+k;
        const u=t/(.32+.19*rand(n));
        if(u<1){
          const lift=u*(1-u)*4,span=s.r*(.36+1.16*u);
          const a=[x+span*dir,surf,z+span*cross];
          const b=[a[0]+s.r*.24*cross,surf,a[2]-s.r*.24*dir];
          const h=s.r*lift*(.44+.69*rand(n+132));
          const c=[a[0]+h*.24*dir,surf+h,a[2]+h*.24*cross];
          const d=[a[0]+h*.09*dir+.12*s.r*cross,surf+h*.31,a[2]+h*.09*cross-.12*s.r*dir];
          fill.triangle(a,d,c,k%3?foam:cream);fill.triangle(a,d,b,cream);
          pen.edge(a,c,0x3a7e80);pen.edge(c,d,0x377b7d)
        }
        const v=t/(.47+.39*rand(n+84));
        if(v>=1)continue;
        const span=s.r*(.28+v*(.95+rand(n+23)*1.56));
        const px=x+span*dir,pz=z+span*cross,py=surf+s.r*(.94+rand(n+4))*v*(1-v)*4;
        const w=s.r*(.024+.048*rand(n+19))*(1-v*v)*min(1,t/.048);
        const top=[px,py+1.86*w,pz],bottom=[px,py-w,pz];
        for(let j=0;j<5;j++){
          const a=TAU*j/5,b=TAU*(j+1)/5;
          const p=[px+w*cos(a),py,pz+w*sin(a)],q=[px+w*cos(b),py,pz+w*sin(b)];
          fill.triangle(top,p,q,pale);fill.triangle(bottom,p,q,foam);
          if(j===0||j===2)pen.edge(top,p,0x397778)
        }
      }
    }
    function update(t,dt){
      if(!fill)return;
      for(const s of stones)stone(s,t);
      fill.commit();pen.commit();shade.commit()
    }
    function clear(){
      if(fill){fill.dispose();pen.dispose();shade.dispose()}
      fill=pen=shade=null;stones.length=0
    }
    return {drop,update,clear}
  }
})();
