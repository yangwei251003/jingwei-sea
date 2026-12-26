// A continuous brush stroke becomes a flexible, inked stem. All plants in a
// garden share one indexed colour pass, one ink pass and one floor shadow.
(() => {
  'use strict';
  const {sin,cos,PI,min,max,exp,abs}=Math, TAU=PI*2;
  const V=THREE.Vector3, mix=(a,b,t)=>a+(b-a)*t;
  const sat=x=>min(1,max(0,x)), smooth=x=>(x=sat(x),x*x*(3-2*x));
  const rand=n=>{const x=sin(n*527.73+73)*15303.241;return x-Math.floor(x)};
  const MAX=12, JOINTS=96, SIDES=8;
  const colours=new Map();
  function col(hex){
    if(!colours.has(hex)) colours.set(hex,new THREE.Color(hex));
    return colours.get(hex)
  }

  // Each piece is modelled in its own coordinate system. Changing the local
  // frame opens the petals around their hinges without scaling the whole bud.
  function piece(){
    const xyz=[],rgb=[],tri=[],ink=[];
    function v(x,y,z,tint){
      const c=col(tint);xyz.push(x,y,z);rgb.push(c.r,c.g,c.b);return xyz.length/3-1
    }
    function edge(a,b){ink.push(a,b)}
    function quad(a,b,c,d){tri.push(a,b,c,a,c,d)}
    function patch(rows,cols,point){
      const start=xyz.length/3;
      const at=(i,j)=>start+i*(cols+1)+j;
      for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
        const k=point(i/rows,j/cols*2-1,i,j);
        if(i&&j)quad(at(i-1,j-1),at(i-1,j),k,k-1);
        if(i&&(j===0||j===cols))edge(at(i-1,j),k);
        if(j&&i===rows)edge(k-1,k)
      }
      return at
    }
    return {xyz,rgb,tri,ink,v,edge,quad,patch}
  }

  const petals=[
    [0x9a392b,0xd83c25,0xef4c28,0xff7746,0xffb774],
    [0xbb5a26,0xe58428,0xffb536,0xffda6c,0xffefac],
    [0xcc8870,0xf1c493,0xffe7b7,0xfff4d4,0xfffceb]
  ].map(tone=>{
    const p=piece();
    // Cupped poppy petals with scalloped upper edges and radial folds.
    const at=p.patch(8,8,(u,w,i,j)=>{
      const width=.052+.455*sin(PI*u*.76)**.76;
      const serration=u**6*(.034*cos(w*10)-.12*w*w+.013*sin(w*17));
      const x=w*width+.036*sin(PI*u),y=.04+u+serration;
      const z=(.107*w*w+.032*sin(w*9))*u+.052*sin(PI*u)-.067*u**5;
      let zone=i<2?0:i<4?1:2;
      if(j===2||j===6||j===7)zone++;
      if(i===8||i>4&&j===4)zone++;
      return p.v(x,y,z,tone[min(zone,4)])
    });
    for(let j=1;j<8;j+=2){
      for(let i=2;i<5+(j===3||j===7?1:0);i++)p.edge(at(i-1,j),at(i,j))
    }
    return p
  });

  const foliage=[
    [0x265954,0x37786c,0x52957b,0x84bc8b,0xc6d88b],
    [0x1a5054,0x286865,0x3f8d82,0x65b3a0,0xa4cf9b]
  ].map(tone=>{
    const p=piece();
    const at=p.patch(8,4,(u,w,i,j)=>{
      const width=.008+.206*sin(PI*u)**.82*(1.12-.35*u);
      const x=w*width+.064*sin(PI*u),y=u;
      const z=.144*sin(PI*u)-.098*u**4+.059*abs(w)*sin(PI*u)+.066*w*u;
      return p.v(x,y,z,tone[[1,2,4,3,2][j]])
    });
    for(let i=1;i<=8;i++)p.edge(at(i-1,2),at(i,2));
    for(let i=2;i<7;i+=2){
      p.edge(at(i,2),at(i+1,1));p.edge(at(i,2),at(i+1,3))
    }
    return p
  });

  function makeHeart(){
    const p=piece();
    function dome(x,y,z,r,thickness,side,top,n){
      const mid=p.v(x,y,z+thickness,top);
      for(let j=0;j<n;j++){
        const a=TAU*j/n;
        p.v(x+r*cos(a),y+r*sin(a),z,side)
      }
      for(let j=0;j<n;j++){
        const b=mid+1+j,c=mid+1+(j+1)%n;
        p.tri.push(mid,b,c);p.edge(b,c)
      }
    }
    dome(0,0,.196,.232,.082,0x202e34,0x814529,18);
    for(let j=0;j<17;j++){
      const a=j*TAU/17,x=cos(a),y=sin(a),r=.276+.094*rand(j);
      const z=.201+rand(j+4)*.062;
      const v=p.v(x*.163,y*.163,.226,0x432e2a);
      p.edge(v,p.v(x*r,y*r,z,0x432e2a));
      dome(x*r,y*r,z,.029+rand(j)*.009,.028,0xf5a331,0xffffa3,6)
    }
    dome(0,0,.265,.124,.071,0xf08929,0xffea65,12);
    for(let j=0;j<7;j++){
      const a=TAU*j/7;
      p.edge(p.v(.052*cos(a),.052*sin(a),.323,0),p.v(.093*cos(a),.093*sin(a),.295,0))
    }
    return p
  }
  const heart=makeHeart();

  // Store the reusable mesh and its contours only once. Fixed capacities
  // correspond to 96 stem joints, 9 leaves and 12 petals per plant.
  function batch(scene){
    const pos=new Float32Array(MAX*3072*3),rgb=new Float32Array(pos.length);
    const tri=new Uint16Array(MAX*16384),edges=new Uint16Array(MAX*3480);
    const shade=new Float32Array(MAX*1488*3);
    const attr=(array,size)=>new THREE.BufferAttribute(array,size).setUsage(THREE.DynamicDrawUsage);
    const skin=new THREE.BufferGeometry(),outlines=new THREE.BufferGeometry(),floor=new THREE.BufferGeometry();
    skin.setAttribute('position',attr(pos,3));skin.setAttribute('color',attr(rgb,3));skin.setIndex(attr(tri,1));
    outlines.setAttribute('position',skin.attributes.position);outlines.setIndex(attr(edges,1));
    floor.setAttribute('position',attr(shade,3));
    const faces=new THREE.Mesh(skin,new THREE.MeshBasicMaterial({
      vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1
    }));
    const pen=new THREE.LineSegments(outlines,new THREE.LineBasicMaterial({color:0x193d41}));
    const shadows=new THREE.Mesh(floor,new THREE.MeshBasicMaterial({
      color:0x22483c,transparent:true,opacity:.205,depthWrite:false,side:THREE.DoubleSide,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
    }));
    faces.name='Garden · petals and foliage';pen.name='Garden · ink';shadows.name='Garden · ground shadows';
    pen.renderOrder=3;
    const objects=[faces,pen,shadows];
    for(const o of objects){o.frustumCulled=false;o.geometry.setDrawRange(0,0);scene.add(o)}
    let n=0,i=0,j=0,h=0;
    function start(){n=i=j=h=0}
    function vertex(x,y,z,c){
      const m=n*3;
      pos[m]=x;pos[m+1]=y;pos[m+2]=z;
      rgb[m]=c.r;rgb[m+1]=c.g;rgb[m+2]=c.b;
      return n++
    }
    function quad(a,b,c,d){
      tri[i++]=a;tri[i++]=b;tri[i++]=c;
      tri[i++]=a;tri[i++]=c;tri[i++]=d
    }
    function edge(a,b){edges[j++]=a;edges[j++]=b}
    function stamp(p,origin,x,y,z){
      const first=n,src=p.xyz;
      for(let v=0;v<src.length;v+=3){
        const a=src[v],b=src[v+1],c=src[v+2],m=n++*3;
        pos[m]=origin.x+x.x*a+y.x*b+z.x*c;
        pos[m+1]=origin.y+x.y*a+y.y*b+z.y*c;
        pos[m+2]=origin.z+x.z*a+y.z*b+z.z*c
      }
      rgb.set(p.rgb,first*3);
      for(let k=0;k<p.tri.length;k++)tri[i++]=first+p.tri[k];
      for(let k=0;k<p.ink.length;k++)edges[j++]=first+p.ink[k]
    }
    function shadow(x,z){shade[h++]=x;shade[h++]=.006;shade[h++]=z}
    function oval(x,z,w,d){
      for(let k=0;k<16;k++){
        const a=k*TAU/16,b=(k+1)*TAU/16;
        shadow(x,z);shadow(x+cos(a)*w,z+sin(a)*d);shadow(x+cos(b)*w,z+sin(b)*d)
      }
    }
    function commit(){
      const dirty=(a,len)=>{a.clearUpdateRanges();a.addUpdateRange(0,len);a.needsUpdate=true};
      dirty(skin.attributes.position,n*3);dirty(skin.attributes.color,n*3);dirty(skin.index,i);
      dirty(outlines.index,j);dirty(floor.attributes.position,h);
      skin.setDrawRange(0,i);outlines.setDrawRange(0,j);floor.setDrawRange(0,h/3)
    }
    function dispose(){
      for(const o of objects){scene.remove(o);o.geometry.dispose();o.material.dispose()}
    }
    return {vertex,quad,edge,stamp,shadow,oval,start,commit,dispose}
  }

  const ring=[0x285c53,0x4e9177,0x7fb68a,0x97cd93,0x487f62,0x387660,0x346856,0x26544e].map(col);
  const view=new V(0,.24,.97), axisX=new V(1,0,0),axisY=new V(0,1,0);
  const side=new V(),front=new V(),direction=new V(),origin=new V();
  const a=new V(),b=new V(),c=new V(),d=new V();
  const nodes=Array.from({length:JOINTS+1},()=>new V());
  const dist=new Float32Array(JOINTS+1);

  function leaf(mesh,p,tangent,sideSign,L,phase,shade){
    if(L<.006)return;
    // Leaves rotate out of the petiole with the light face towards the sky.
    b.set(sideSign,0,.31*sin(phase));
    b.addScaledVector(tangent,.39).addScaledVector(axisY,.36+.21*cos(phase)).normalize();
    a.crossVectors(b,view).normalize();
    c.crossVectors(a,b).normalize();
    const twist=.54*sin(phase+1.19);
    a.multiplyScalar(cos(twist)).addScaledVector(c,sin(twist));
    c.crossVectors(a,b);
    a.multiplyScalar(L);b.multiplyScalar(L);c.multiplyScalar(L);
    mesh.stamp(foliage[shade],p,a,b,c);
    mesh.oval(p.x+b.x*.51+(p.y+b.y*.51)*.49,p.z+b.z*.51-(p.y+b.y*.51)*.28,L*.29,L*.089)
  }
  function corolla(mesh,f,p,tangent,t){
    const elapsed=t-f.released;
    const open=smooth(elapsed/.75);
    const radius=f.radius*(.32+.68*open);
    const heading=f.seed+f.sway*.43+sin(t*.8+f.seed)*.053;
    // Axes belong to the stem, so overlaps change with parallax.
    // Lean into the final stroke. A vertical stem tips towards the sun,
    // while a sideways stroke shows the petals in profile.
    const reach=.76+.21*cos(heading)+.26*(1-open);
    const facing=front.set(1.18*reach*tangent.x+.18*sin(heading)-f.sway*.47,
      .13+reach*tangent.y-.49*f.nod,.73+.29*tangent.z).normalize();
    side.crossVectors(axisY,facing).normalize();
    const up=d.crossVectors(facing,side);
    for(let k=0;k<12;k++){
      const inner=k>=7,m=inner?k-7:k;
      const phi=TAU*m/(inner?5:7)+(inner?.29:0)+heading*.22;
      const launch=inner?.175:.025;
      const u=sat((elapsed-launch-rand(k+4)*.09)/.58);
      const growth=1-(1-u)**2*cos(3.3*u);
      const hinge=mix(1.29,inner?.29:.055,growth)+.10*sin(k*5+f.seed);
      const length=radius*(inner?.77:1)*(.91+.14*rand(k+f.seed));
      const width=length*(inner?1.23:1.07)*(.34+.66*growth);
      a.copy(side).multiplyScalar(cos(phi)).addScaledVector(up,sin(phi));
      b.copy(up).multiplyScalar(cos(phi)).addScaledVector(side,-sin(phi));
      c.copy(facing).multiplyScalar(cos(hinge)).addScaledVector(b,-sin(hinge));
      b.multiplyScalar(cos(hinge)).addScaledVector(facing,sin(hinge));
      origin.copy(p).addScaledVector(facing,(inner?.105:0)*radius);
      mesh.stamp(petals[f.colour],origin,a.multiplyScalar(width),b.multiplyScalar(length),c.multiplyScalar(length))
    }
    const core=radius*(.1+.9*smooth((elapsed-.25)/.42));
    mesh.stamp(heart,p,side.multiplyScalar(core),up.multiplyScalar(core),facing.multiplyScalar(core));
    mesh.oval(p.x+p.y*.49,p.z-p.y*.28,radius*.87,radius*.49)
  }
  function shadowOfLink(mesh,p,q,r){
    const x=p.x+p.y*.49,z=p.z-p.y*.28,xx=q.x+q.y*.49,zz=q.z-q.y*.28;
    const l=Math.hypot(zz-z,xx-x)||1;
    const w=r*(zz-z)/l,h=r*(x-xx)/l;
    mesh.shadow(x+w,z+h);mesh.shadow(x-w,z-h);mesh.shadow(xx+w,zz+h);
    mesh.shadow(xx+w,zz+h);mesh.shadow(x-w,z-h);mesh.shadow(xx-w,zz-h)
  }
  function drawPlant(mesh,f,t,dt,wind){
    const path=f.path,end=path.length-1,held=f.released===Infinity;
    const reach=f.total,autogrow=f.automatic?smooth((t-f.released+.22)/.54):1;
    const mass=sat(reach*.44),steps=Math.ceil(dt*120)||1,step=dt/steps;
    const rest=held?0:((.032+.019*mass)*sin(1.85*t+f.seed)+.119*wind);
    const stiffness=held?125:74-21*mass;
    const load=held?0:.04+.045*mass+.029*sin(1.33*t+f.seed);
    // Two damped modes move the loaded stem in and out of the screen. The
    // integrated angles rotate segments, preserving their drawn arc length.
    for(let k=0;k<steps;k++){
      f.vx+=((rest-f.sway)*stiffness-f.vx*5.45)*step;
      f.vz+=((load-f.nod)*63-f.vz*5.9)*step;
      f.sway+=f.vx*step;f.nod+=f.vz*step
    }
    nodes[0].copy(path[0]);dist[0]=0;
    a.copy(path[0]);
    for(let k=1;k<=end;k++){
      b.copy(path[k]);
      if(k<end)b.multiplyScalar(.5).addScaledVector(path[k-1],.25).addScaledVector(path[k+1],.25);
      c.subVectors(b,a);a.copy(b);
      const len=c.length(),u=k/end,s=f.sway*u,v=f.nod*u;
      const x=(c.x*cos(s)+c.y*sin(s)),y=c.y*cos(s)-c.x*sin(s);
      const p=nodes[k].set(x,y*cos(v)-c.z*sin(v),y*sin(v)+c.z*cos(v));
      p.multiplyScalar(autogrow).add(nodes[k-1]);
      p.y=max(.009,p.y);
      dist[k]=dist[k-1]+len*autogrow
    }
    const foot=nodes[0],length=dist[end];
    mesh.oval(foot.x,foot.z,.176,.078);
    const sprout=.24*(.23+.77*smooth((t-f.born)/.26));
    leaf(mesh,foot,axisY,-1,sprout*1.3,f.seed,0);
    leaf(mesh,foot,axisY,1,sprout,f.seed+3,1);
    if(end===0||length<.012)return;
    // Fixed spacing keeps the first leaf on the same node as the stroke grows.
    const stride=.33+.056*rand(f.seed);
    let previous=0,next=.23,leafIndex=0;
    for(let k=0;k<=end;k++){
      const p=nodes[k],u=dist[k]/length;
      direction.subVectors(nodes[min(end,k+1)],nodes[max(k-1,0)]);
      if(direction.lengthSq()<1e-9)direction.copy(axisY);
      direction.normalize();
      side.crossVectors(direction,view);
      if(side.lengthSq()<.0001)side.copy(axisX);
      side.normalize();front.crossVectors(side,direction);
      const r=(.034-.015*u)*(.78+.22*mass);
      let first=0;
      for(let j=0;j<SIDES;j++){
        const h=TAU*j/SIDES;
        a.copy(p).addScaledVector(side,r*cos(h)).addScaledVector(front,r*sin(h));
        const index=mesh.vertex(a.x,a.y,a.z,ring[j]);if(!j)first=index
      }
      if(k){
        for(let j=0;j<SIDES;j++){
          const k1=(j+1)%SIDES;
          mesh.quad(previous+j,previous+k1,first+k1,first+j)
        }
        mesh.edge(previous,first);mesh.edge(previous+4,first+4);
        shadowOfLink(mesh,nodes[k-1],p,r*.83)
      }
      previous=first;
      if(dist[k]>=next&&leafIndex<7){
        const sign=(leafIndex%2?1:-1)*(f.flip?1:-1);
        const L=(.54-.14*u)*(.8+.27*rand(leafIndex+f.seed))*smooth((length-dist[k]-.04)/.31);
        leaf(mesh,p,direction,sign,L,f.seed+leafIndex*2.68+.23*sin(t*2.8+leafIndex)+f.sway*.54,leafIndex%2);
        next+=stride;leafIndex++
      }
    }
    corolla(mesh,f,nodes[end],direction,t)
  }

  window.createGarden3D=function createGarden3D(scene){
    const plants=[];
    let mesh=null,current=null,serial=0;
    function begin(point,colour,t){
      if(current)end(t);
      if(!mesh)mesh=batch(scene);
      if(plants.length===MAX)plants.shift();
      const seed=rand(++serial)*TAU;
      current={path:[point.clone()],total:0,seed,flip:serial%2,colour:((colour%3)+3)%3,
        born:t,released:Infinity,radius:.36+.075*rand(seed),sway:0,nod:0,
        vx:0,vz:0,dx:0,dz:0,last:t,automatic:false};
      plants.push(current)
    }
    function extend(point,t){
      if(!current)return;
      const f=current,path=f.path,last=path.at(-1),len=last.distanceTo(point);
      if(len<.012)return;
      const dt=max(.016,t-f.last);
      f.dx=mix(f.dx,(point.x-last.x)/dt,.46);f.dz=mix(f.dz,(point.z-last.z)/dt,.46);
      f.last=t;f.total+=len;
      // Keep the newest end point exact while bounding geometry for scribbles.
      const count=min(32,Math.ceil(len/.086));
      if(path.length+count>JOINTS){
        const tip=path.at(-1);f.path=path.filter((_,i)=>i%2===0);
        if(f.path.at(-1)!==tip)f.path.push(tip)
      }
      for(let k=1;k<=count;k++)f.path.push(new V().lerpVectors(last,point,k/count))
    }
    function end(t){
      if(!current)return;
      const f=current;
      if(f.total<.37){
        const base=f.path[0],h=1.26+.27*rand(f.seed);
        f.path=[base];f.total=h;f.automatic=true;
        for(let i=1;i<=19;i++){
          const u=i/19;
          f.path.push(new V(.135*sin(PI*u)*(f.flip?1:-1),h*u,-.12*u*u).add(base))
        }
      }
      f.released=t+(f.automatic?.22:0);
      const momentum=exp(-max(0,t-f.last)*9);
      f.vx=max(-2.3,min(2.3,f.dx*.19*momentum))+(f.flip?.48:-.48);
      f.vz=.91+max(-1.2,min(1.2,f.dz*.14*momentum));
      current=null
    }
    function update(t,dt,wind=0){
      if(!mesh)return;
      mesh.start();
      for(const f of plants)drawPlant(mesh,f,t,min(.1,max(0,dt)),max(-2,min(2,wind)));
      mesh.commit()
    }
    function clear(){
      if(mesh)mesh.dispose();
      mesh=current=null;plants.length=0;serial=0
    }
    return {begin,extend,end,update,clear}
  }
})();
