// Submerged shoals. X is the local heading, Z the thickness of the body.
// A shared indexed surface and a single line pass cover all fish.
(() => {
  'use strict';
  const {min,max,cos,sin,exp,sqrt,PI,atan2}=Math, TAU=PI*2;
  const sat=v=>min(1,max(0,v)), ease=v=>(v=sat(v),v*v*(3-2*v));
  const rand=n=>{const q=sin(n*561.46+157.2)*26816.48;return q-Math.floor(q)};
  const ink=0x112e3d,pearl=0xffefcc;
  const palettes=[
    [0x326775,0x45818b,0x70ada8,0x92bfa8,0x265564],
    [0x1c5968,0x397e86,0x72b4ad,0xffcf76,0x173e4f],
    [0xa93f34,0xf3623a,0xffca7a,0xffebaa,ink],
    [0xb25c32,0xf5a439,0xffdc79,0xfff4c2,ink]
  ];

  function buildFish(batch,shade){
    const [back,flank,belly,ribbon,edge]=palettes[shade],near=shade>1;
    const {xyz,rgb,indices,lines}=batch,first=xyz.length/3;
    const col=new THREE.Color(),depth=near?1:.87;
    function pt(x,y,z,color){
      xyz.push(x,y*depth,z);col.setHex(color);rgb.push(col.r,col.g,col.b);
      return xyz.length/3-1
    }
    const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
    const stroke=(a,b)=>lines.push(a,b);
    // The caudal peduncle, back and cheeks have separate cross sections.
    const rings=[[-.32,0,.026,.017],[-.24,.007,.044,.03],[-.095,.018,.098,.067],
      [.04,.024,.141,.089],[.17,.016,.129,.084],[.26,.01,.103,.074],
      [.335,.003,.066,.048],[.394,.003,.014,.009],[.4,.002,.001,.001]];
    for(const side of [-1,1]){
      const angle=[0,.62,1.26,1.48,2.08,2.68,PI];
      for(let a=0;a<angle.length-1;a++){
        let prev;
        for(let j=0;j<rings.length;j++){
          const [x,y,h,w]=rings[j];
          const tone=[back,flank,ribbon,flank,belly,belly][a];
          const point=k=>pt(x,y+h*cos(angle[k]),side*w*sin(angle[k]),tone);
          const row=[point(a),point(a+1)];
          if(j){
            quad(prev[0],prev[1],row[1],row[0]);
            if(!a)stroke(prev[0],row[0]);
            if(a===5)stroke(prev[1],row[1])
          }
          prev=row
        }
      }
      // Eye, iris and a single glint.
      if(shade>0){
        for(const [x,y,z,r,c] of [[.266,.039,.069,.036,edge],[.267,.04,.075,.027,ribbon],
          [.274,.04,.079,.017,ink],[.277,.046,.081,.006,pearl]]){
          const k=pt(x,y,z*side,c);
          for(let j=0;j<=10;j++){
            const t=j*TAU/10;
            const v=pt(x+r*cos(t),y+r*sin(t),side*(z-.42*r*cos(t)),c);
            if(j)indices.push(k,v-1,v)
          }
        }
        const gill=[[.193,.098,.069],[.161,.025,.089],[.175,-.038,.08],[.215,-.078,.049]];
        let prev;
        for(const [x,y,z] of gill){
          const v=pt(x,y,z*side,edge);if(prev)stroke(prev,v);prev=v
        }
      }
      // A forked tail, its rays narrowing toward the outer streamers.
      let prev;
      for(let j=0;j<=6;j++){
        const u=j/6,v=u*u;
        const baseX=-.29-.042*u-.017*v;
        const tipX=-.422-.19*v-(near?.045:0)*v;
        const reach=near?.24:.145;
        const pigment=j===0||j===6?back:flank;
        const row=[pt(baseX,side*u*.041,0,pigment),
          pt(baseX*.45+tipX*.55,side*(.048*u+.041*v),0,pigment),
          pt(tipX+.025,side*(reach-.023)*u,0,ribbon),
          pt(tipX,side*reach*u,0,back)];
        if(j){
          for(let i=0;i<3;i++)quad(prev[i],prev[i+1],row[i+1],row[i]);
          stroke(prev[3],row[3]);
          if(j===6||near&&j===3){stroke(row[0],row[1]);stroke(row[1],row[3])}
        }
        prev=row
      }
      if(!near)continue;
      // Pectoral and trailing ventral fins.
      const a=pt(.134,-.003,.091*side,flank),b=pt(-.056,-.079,.142*side,back),
        c=pt(.032,-.094,.123*side,ribbon),d=pt(.124,-.031,.092*side,belly);
      quad(a,b,c,d);stroke(a,b);stroke(b,c);stroke(c,d);
      const i=pt(.05,-.094,.015*side,back),j=pt(-.134,-.19,.073*side,ribbon),
        k=pt(-.082,-.141,.051*side,flank),l=pt(-.054,-.064,.031*side,back);
      quad(i,j,k,l);stroke(i,j);stroke(j,k)
    }
    if(near){
      const a=pt(.135,.122,0,flank),b=pt(-.1,.245,0,ribbon),c=pt(-.096,.183,0,flank),
        d=pt(-.21,.123,0,back),e=pt(-.212,.046,0,flank);
      indices.push(a,b,c,a,c,d,a,d,e);stroke(a,b);stroke(b,c);stroke(c,d);stroke(d,e);
    }
    const finish=xyz.length/3;
    let c0=col.setHex(edge);
    for(let i=first;i<finish;i++)batch.ink.push(c0.r,c0.g,c0.b);
    return {first,finish}
  }
  // Thin translucent shells: a Fresnel rim, a crescent and two pin highlights.
  function bubbles(parent){
    const count=94,ball=new THREE.SphereGeometry(1,12,8);
    const skin=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`
        varying vec3 n;
        void main(){
          n=normalize(normalMatrix*normal);
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 n;
        void main(){
          vec3 p=normalize(n);
          float rim=pow(1.-abs(p.z),2.);
          float glint=1.-smoothstep(.09,.23,length((p.xy-vec2(-.39,.57))*vec2(.8,1.4)));
          glint+=1.-smoothstep(.04,.105,length(p.xy-vec2(-.65,.28)));
          float ring=(1.-smoothstep(.01,.1,abs(length(p.xy)-.84)))*max(0.,-p.y);
          vec3 c=mix(vec3(.21,.72,.74),vec3(1.,.94,.69),min(1.,glint+.65*ring));
          gl_FragColor=vec4(c,min(1.,.033+.81*rim+.41*ring+.84*glint));
          #include <colorspace_fragment>
        }`
    });
    const shells=new THREE.InstancedMesh(ball,skin,count);
    shells.name='Rising air';shells.frustumCulled=false;
    shells.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    shells.renderOrder=3;parent.add(shells);
    const mat=new THREE.Matrix4(),state=[];
    for(let i=0;i<count;i++){
      const z=-8+rand(i+5)*10.5;
      state.push({z,u:rand(i*3+1)*2-1,v:rand(i+9),size:.00094+.011*rand(i*5+2)**4,
        rise:.038+.072*rand(i+84),jx:0,jy:0})
    }
    return function swim(t,dt,ratio,nx,ny,boost){
      const k=1-exp(-dt*4.1);
      for(let i=0;i<count;i++){
        const a=state[i];
        a.v=(a.v+a.rise*dt*(1+boost*1.22))%1;
        const h=(6.4-a.z)*.445,w=h*ratio;
        const x=a.u*1.06*w+.15*sin(t*1.33+i*4),y=(a.v*2.3-1.15)*h;
        const dx=x/w-nx,dy=y/h+ny;
        const f=sat(1-(dx*dx*ratio*ratio+dy*dy)*6);
        a.jx+=(dx*w*f-a.jx)*k;a.jy+=(h*.26*f-a.jy)*k;
        const r=max(.0001,h*a.size*(1+.24*sin(a.v*PI))*min(1,a.v*10,(1-a.v)*10));
        mat.makeScale(r,r*(1+.09*cos(i+t*3)),r);mat.setPosition(x+a.jx,y+a.jy,a.z);
        shells.setMatrixAt(i,mat)
      }
      shells.instanceMatrix.needsUpdate=true
    }
  }
  window.createShoal3D=function(scene){
    const group=new THREE.Group(),batch={xyz:[],indices:[],lines:[],rgb:[],ink:[]},fish=[];
    group.name='Beyond the reef';scene.add(group);
    const tmp=new THREE.Vector3(),swim=bubbles(group);
    // Two schools cross at different depths. Three larger fish keep to the edges.
    for(const [school,count] of [[0,13],[1,8],[2,3]]){
      for(let i=0;i<count;i++){
        const id=fish.length+1;
        const fishBody=buildFish(batch,school===2&&i===1?3:school);
        fish.push({...fishBody,id,school,i,phase:TAU*rand(id),span:rand(3*id+5),
          sx:0,sy:0,vx:0,vy:0,last:null,yaw:0,elevation:0,
          direction:i%2===0?1:-1,frequency:6.4+rand(id+3)*3})
      }
    }
    const moving=new THREE.Float32BufferAttribute(batch.xyz,3);
    moving.setUsage(THREE.DynamicDrawUsage);
    const bind=new Float32Array(batch.xyz),weight=new Float32Array(bind.length/3);
    for(let i=0;i<weight.length;i++)weight[i]=sat((.11-bind[3*i])/.76);
    for(const outline of [false,true]){
      const geom=new THREE.BufferGeometry();geom.setAttribute('position',moving);
      geom.setAttribute('color',new THREE.Float32BufferAttribute(outline?batch.ink:batch.rgb,3));
      geom.setIndex(outline?batch.lines:batch.indices);
      const obj=outline?new THREE.LineSegments(geom,new THREE.LineBasicMaterial({vertexColors:true}))
        :new THREE.Mesh(geom,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
      obj.frustumCulled=false;obj.name=outline?'Ink contours':'Fish scales';group.add(obj)
    }
    const pos=moving.array;
    let clock=0;
    function update(t,dt,camera,nx=0,ny=0,boost=0){
      dt=min(.08,max(0,dt));
      clock+=dt*(1+.47*boost);
      const aspect=camera.aspect;
      const turn=1-exp(-dt*6.1),damping=exp(-dt*7.5);
      for(const a of fish){
        const {phase,id,i,school}=a,near=school===2,far=school===0;
        const side=a.direction;
        const u=clock*(far?.177:near?.56:.227)+(far?-.48:near?i*2.1+.35:2.62);
        const z=near?.46+.87*cos(u):far?-7.25+1.09*cos(u)+sin(phase): -3.21+1.18*cos(u)+.38*sin(phase);
        const h=(6.4-(near?.46:far?-7.25:-3.21))*.445,w=h*aspect;
        // Paths are in world space. A direction change takes place on a
        // rounded arc so the head and tail turn continuously, even at the edge.
        let x,y;
        if(near){
          x=w*side*((i===2?.64:.57)+.21*sin(u));
          y=h*((i===2?.46:-.43)+.18*sin(u*1.42+phase))
        }else{
          const lag=i*(far?.043:.06);
          x=w*(.93*sin(u-lag)+.065*cos(phase));
          y=h*((far?.32:-.33)+.16*sin(u*1.4-lag)+.14*sin(phase)+.037*sin(clock*1.3+id))
        }
        tmp.set(x,y,z).project(camera);
        const dx=(tmp.x-nx)*aspect,dy=tmp.y+ny;
        const range=near?.48:.38,dist=sqrt(dx*dx+dy*dy);
        const scare=ease(1-dist/range);
        const force=scare*(near?.46:.58)*h;
        const inv=1/max(.07,dist);
        // Each fish has its own damped escape displacement.
        a.vx=(a.vx+dt*38*((dx+.029*cos(phase))*inv*force-a.sx))*damping;
        a.vy=(a.vy+dt*38*((dy+.04*side)*inv*force-a.sy))*damping;
        a.sx+=dt*a.vx;a.sy+=dt*a.vy;
        x+=a.sx;y+=a.sy;
        if(near){
          const radius=min(.67,.22/aspect+.13);
          x=side*max(w*radius,x*side)
        }
        let yaw=Math.sign(cos(u))>0?0:PI,pitch=0;
        if(a.last&&dt>0){
          const vx=x-a.last.x,vy=y-a.last.y,vz=z-a.last.z;
          yaw=atan2(vz,vx);pitch=atan2(vy,max(.45*dt,sqrt(vx*vx+vz*vz)));
          a.yaw+=atan2(sin(yaw-a.yaw),cos(yaw-a.yaw))*turn;
          a.elevation+=(max(-.54,min(.54,pitch))-a.elevation)*turn
        }else if(!a.last){
          a.last=new THREE.Vector3();a.yaw=near?atan2(-.87*sin(u),w*.21*side*cos(u)):yaw
        }
        a.last.set(x,y,z);
        const heading=a.yaw,cp=cos(a.elevation),sp=sin(a.elevation),cs=cos(heading),sn=sin(heading);
        const size=(near?.99:far?.51:.66)*(.78+.33*a.span)*min(1,.85+.24*aspect);
        const tail=phase+clock*a.frequency;
        const bend=.208*sin(tail),delay=.156*cos(tail),shorten=1.8*bend*bend;
        for(let j=a.first;j<a.finish;j++){
          const b=3*j,k=weight[j],kx=k*k;
          const length=bind[b]*(1-kx*shorten);
          const height=bind[b+1];
          const across=bind[b+2]+kx*(bend+delay*(.74-k)*2);
          const along=length*cp-height*sp;
          pos[b]=x+size*(cs*along-sn*across);
          pos[b+1]=y+size*(length*sp+height*cp);
          pos[b+2]=z+size*(sn*along+cs*across)
        }
      }
      moving.needsUpdate=true;
      swim(t,dt,aspect,nx,ny,boost)
    }
    function clear(){
      scene.remove(group);
      group.traverse(o=>{
        if(o.isInstancedMesh)o.dispose();
        o.geometry?.dispose();o.material?.dispose()
      });
      group.clear()
    }
    return {update,clear}
  }
})();
