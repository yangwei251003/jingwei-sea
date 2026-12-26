// The East Sea • hand-composed reaches along the flight path.
// Each reach is baked into two batches: flat colours and pen strokes.
(() => {
  'use strict';
  const {sin,cos,PI,max,min,abs} = Math, tau=2*PI;
  const ink=0x41394d, rockInk=0x59475d, pineInk=0x214457;
  const coral=[0xffc899,0xffb78f,0xf4a48f,0xe28f89,0xd88c94,0xc38da3,0x9f829f,0x86789a];
  const blossom=[0xffd09e,0xf6ba98,0xf4ae9b,0xe49a96,0xd4949f,0xbe8dab,0xa58aad,0x9383a7];
  const pale=[0xffd7a5,0xf9c59f,0xeab197,0xe2a693,0xd99c9e,0xb594af,0x9e8daa,0x887ca6];
  const add=([x,y,z],dx,dy,dz)=>[x+dx,y+dy,z+dz];
  const mix=(a,b,u)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u];

  window.createIslands3D=function createIslands3D(scene){
    const parent=new THREE.Group();parent.name='East Sea • archipelago';
    const paint=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,
      polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
    const pen=new THREE.LineBasicMaterial({vertexColors:true});
    const colors=new Map(),batches=[];
    let seed=19643;
    const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    const vary=(a,b)=>a+(b-a)*random();
    function color(hex){
      if(!colors.has(hex))colors.set(hex,new THREE.Color(hex).toArray());
      return colors.get(hex)
    }
    // Reuse the same scratch buffers for each reach; keep only the filled slices.
    let pIndex=0,lIndex=0;
    const pos=new Float32Array(84000),fill=new Float32Array(84000),
      edge=new Float32Array(60000),stroke=new Float32Array(60000);
    function tri(a,b,c,col){
      const rgb=color(col);
      for(let j=0;j<3;j++){
        pos[pIndex+j]=a[j];pos[pIndex+3+j]=b[j];pos[pIndex+6+j]=c[j];
        fill[pIndex+j]=fill[pIndex+3+j]=fill[pIndex+6+j]=rgb[j]
      }
      pIndex+=9
    }
    function panel(a,b,c,d,col){tri(a,b,c,col);tri(c,d,a,col)}
    function line(a,b,col=ink){
      const rgb=color(col);
      for(let j=0;j<3;j++){
        edge[lIndex+j]=a[j];edge[lIndex+3+j]=b[j];
        stroke[lIndex+j]=stroke[lIndex+3+j]=rgb[j]
      }
      lIndex+=6
    }
    function ring(p,col=ink){
      for(let i=0;i<p.length;i++)line(p[i],p[(i+1)%p.length],col)
    }
    function belt(a,b,palette,outline){
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length;
        panel(a[i],a[j],b[j],b[i],palette[i%palette.length]);
        if(outline)line(a[i],b[i],outline)
      }
    }
    function fan(pts,center,col){
      for(let i=0;i<pts.length;i++)tri(pts[i],pts[(i+1)%pts.length],center,col)
    }
    function circle(o,rx,rz,n=8,angle=0){
      return Array.from({length:n},(_,i)=>add(o,rx*cos(i*tau/n+angle),0,rz*sin(i*tau/n+angle)))
    }
    // The pine canopy is a scalloped, flattened crown on a set of bent boughs.
    function crown(p,w){
      const n=9,lo=circle(p,w,.76*w,n);
      for(let i=0;i<n;i++)lo[i]=mix(p,lo[i],vary(.76,1.15));
      const mid=lo.map(a=>add(mix(p,a,.86),0,w*vary(.17,.31),0));
      const hi=lo.map(a=>add(mix(p,a,.52),0,w*vary(.37,.5),0));
      fan(lo,add(p,0,-.12*w,0),pineInk);
      belt(lo,mid,[0x236477,0x205364,0x387485]);
      belt(mid,hi,[0x40918c,0x287e81,0x53a593]);
      fan(hi,add(p,0,.54*w,0),0x7ab895);
      ring(lo,pineInk);ring(mid,0x325d68);
      for(let i=0;i<n;i+=2)line(hi[i],mix(hi[i],mid[i],.55),0x3b7475)
    }
    function pine(p,h,dir){
      const at=(u,v,w=0)=>add(p,u*dir*h,v*h,w*h);
      const trunk=[at(0,-.035),at(.04,.28),at(.33,.52),at(.36,.78),at(.6,.94)];
      let lower;
      trunk.forEach((o,j)=>{
        const r=h*(.067-j*.012),upper=circle(o,r,r,4,.5);
        if(lower)belt(lower,upper,[0x974d46,0xbd7854,0x76414a,0x554053],ink);
        lower=upper
      });
      for(const [base,x,y,z,r] of [[1,.78,.43,-.12,.42],[2,-.10,.65,.03,.39],[3,.85,.74,.25,.3],[4,.54,1,0,.48]]){
        const a=trunk[base],b=at(x,y,z),c=add(mix(a,b,.47),0,.065*h,.02*h);
        tri(add(a,0,.049*h,0),a,c,0x875147);line(a,c,ink);line(c,b,ink);
        crown(b,h*r)
      }
    }
    // Square temple with curled eaves. Each roof has separate ridges at the four hips.
    function temple(base,s,levels){
      const tile=0x944938,ivory=0xffdfa0,rafter=0x853932;
      const at=(y)=>add(base,0,s*y,0);
      const sq=(y,r)=>circle(at(y),s*r*1.4142,s*r*1.4142,4,.42);
      const foot=sq(-.02,.56),plinth=sq(.12,.56);
      belt(foot,plinth,[0xdcab71,0xffdc95,0xf7bd72,0xc69269],ink);ring(plinth);
      let y=.12,scale=1;
      for(let level=0;level<levels;level++){
        const bottom=sq(y,.41*scale);y+=.53*scale;
        const top=sq(y,.41*scale);
        belt(bottom,top,[0xffc16e,ivory,0xffce8c,0xc98e62],rafter);ring(bottom);
        for(let f=0;f<4;f++){
          const j=(f+1)%4;
          const a=bottom[f],b=bottom[j],c=top[j],d=top[f];
          const wall=(u,v)=>{
            const pt=mix(mix(a,b,u),mix(d,c,u),v);
            return add(pt,(pt[0]-base[0])*.016,0,(pt[2]-base[2])*.016)
          };
          for(const x of [.13,.39,.65]){
            const A=wall(x,.18),B=wall(x+.17,.18),C=wall(x+.17,.82),D=wall(x,.82);
            panel(A,B,C,D,0x623d40);line(A,D,ink);line(B,C,ink);line(mix(A,B,.5),mix(D,C,.5),0xf3b261)
          }
          line(wall(0,.86),wall(1,.86),rafter)
        }
        const roof=(h,r,lift)=>{
          const corners=sq(y+scale*h,r*scale),out=[];
          for(let i=0;i<4;i++){
            const a=corners[i],b=corners[(i+1)%4];
            out.push(add(a,0,s*scale*lift,0),mix(a,b,.2),mix(a,b,.5),mix(a,b,.8))
          }
          return out
        };
        const edge0=roof(-.06,.7,.12),edge1=roof(.014,.7,.12),waist=roof(.114,.39,.04);
        const tip=roof(.38,level===levels-1?.04:.28,0);
        belt(edge0,edge1,[tile]);fan(edge0,at(y-.05*scale),0x833e3c);
        belt(edge1,waist,[0xe68339,0xf3ad44,0xffcc58,0xdf783b]);belt(waist,tip,[0xec9038,0xffc458,0xf3b253,0xeb9743]);
        ring(edge0);ring(edge1,0x743437);ring(tip);
        for(let i=0;i<16;i+=4){line(edge1[i],waist[i]);line(waist[i],tip[i])}
        y+=.37*scale;scale*=.79
      }
      const ridge=circle(at(y+.035),s*.07,s*.07,5);
      fan(ridge,at(y+.28),tile);ring(ridge);line(at(y+.06),at(y+.4))
    }


    function foam(x,z,r,stretch,profile){
      for(let i=0;i<2;i++){
        const pts=profile.map(([dx,dz])=>[x+dx*r*(1.015+i*.13),.057+i*.006,z+dz*r*stretch*(1.015+i*.13)]);
        for(let j=0;j<pts.length;j++){
          const a=pts[j],b=pts[(j+1)%pts.length],c=[x,a[1],z];
          if(i===1&&random()<.38)continue;
          panel(a,b,mix(c,b,1.017),mix(c,a,1.036),0xffefd1);
          line(a,b,0xfff7dd)
        }
      }
    }
    // A fluted sea stack is lofted between successively eroded contours.
    function crag(x,z,r,h,kind=0){
      const n=kind?12:9,phase=random()*tau,stretch=vary(.88,1.22);
      const profile=Array.from({length:n},(_,j)=>{
        const a=phase+tau*j/n,scale=vary(.80,1.09);
        return [cos(a)*scale,sin(a)*scale]
      });
      const taper=kind?(kind===1?.58:.66):vary(.32,.57);
      const stages=[[0,1],[.13,.89],[.61,taper+.15],[.89,taper+.068],[1,taper]];
      const shift=vary(-.17,.17)*r,slant=vary(-.16,.16)*r;
      const layers=stages.map(([height,size],i)=>profile.map(([dx,dz])=>{
        const w=r*size*(i===0?1:vary(.92,1.06)),y=i===0?-.22:i===4?h:h*(height+vary(-.05,.05));
        return [x+shift*height+dx*w,y,z+slant*height+dz*w*stretch]
      }));
      const tones=[coral,blossom,pale][Math.floor(random()*3)];
      for(let j=0;j<n;j++){
        const k=(j+1)%n;
        const [xx,zz]=profile[j],[u,v]=profile[k];
        const facing=(v-zz)*(-.88)-(u-xx)*.46;
        const tone=min(7,max(0,Math.round(3.5-5.6*facing+vary(-.72,.72))));
        const mark=tone<3?0xa05b58:0x644a68;
        for(let i=0;i<layers.length-1;i++){
          const a=layers[i][j],b=layers[i][k],c=layers[i+1][k],d=layers[i+1][j];
          const face=tones[min(7,max(0,tone+(i===0?1:i===3?-1:0)))];
          panel(a,b,c,d,face);
          // Interpolate inside the actual split triangles so short strokes lie on the surface.
          const p=(s,t)=>[0,1,2].map(axis=>a[axis]*(1-max(s,t))+b[axis]*max(0,s-t)+
             c[axis]*min(s,t)+d[axis]*max(0,t-s));
          if(i===3||i===0||j%2===0||!kind)line(a,d,rockInk);
          else line(a,mix(a,d,vary(.16,.48)),mark);
          if(i!==0&&random()<.65){
            const dx=vary(.20,.70),dy=vary(.14,.60),mid=p(dx,dy);
            line(mid,p(dx-.08,dy+.13),mark);
            line(mid,p(dx+.12,dy-.06),mark)
          }
          if(kind||i===1){
            const m=(tone>=4?5:3),x0=vary(.1,.43),dy=vary(.23,.65);
            if(i===1||i===3||random()<.4){
              for(let f=0;f<m;f++){
                const sx=x0+f*.078;
                line(p(sx,dy+f*.025),p(sx+.095,dy-vary(.05,.17)+f*.025),mark)
              }
            }
          }
        }
      }
      const top=[x+shift,h,z+slant],rim=layers[4],grass=rim.map(p=>add(mix(top,p,.91),0,.055*r,0));
      belt(rim,grass,[0xe6a85f,0xeec37b,0xdea074]);ring(rim,rockInk);
      fan(grass,add(top,0,.055*r,0),kind?0xf2d78a:0xf0c38b);ring(grass,0x7b5d5b);
      for(let i=0;i<n;i+=2){
        const a=grass[i],b=grass[(i+1)%n],c=grass[(i+2)%n];
        const ledge=mix(b,top,.14);
        tri(a,b,ledge,0x8fac80);tri(b,c,ledge,0x72a18b)
      }
      foam(x,z,r,stretch,profile);
      return add(top,0,.055*r,0)
    }
    function span(a,b,count){
      const x=b[0]-a[0],z=b[2]-a[2],length=Math.hypot(x,z);
      const at=(u,h,w)=>{
        const p=mix(a,b,u);
        return add(p,-w*z/length,h,w*x/length)
      };
      const road=u=>.13+sin(u*PI)*length*.066;
      const wide=.32,arcHeight=length/count*.69;
      for(let i=0;i<count;i++){
        let prev;
        for(let j=0;j<=10;j++){
          const v=j/10,u=(i+v)/count,h=road(u);
          const depth=.29+arcHeight*(1-Math.sqrt(max(0,1-(2*v-1)**2)));
          const left=at(u,h,-wide),right=at(u,h,wide),lo=at(u,h-depth,-wide),ro=at(u,h-depth,wide);
          const rail=at(u,h+.19,wide),back=at(u,h+.19,-wide);
          if(prev){
            panel(prev.left,prev.right,right,left,0xffedb4);
            panel(prev.left,left,lo,prev.lo,0xad8699);
            panel(prev.right,right,ro,prev.ro,0xf7c889);
            panel(prev.lo,prev.ro,ro,lo,0xb98888);
            line(prev.rail,rail,0x9b5239);line(prev.back,back,0x9b5239);
            line(prev.left,left);line(prev.right,right);
            line(prev.lo,lo);line(prev.ro,ro);
            if(j===1||j===10){line(left,lo,rockInk);line(right,ro,rockInk)}
          }
          if(j%2===0){line(left,back);line(right,rail)}
          if(j===0&&i>0){
            const pier=circle(at(u,-a[1]*(1-u)-b[1]*u-.15,0),.24,.45,6);
            const capital=circle(at(u,h-depth+.23,0),.17,.365,6);
            belt(pier,capital,[0xd4a694,0xffce93,0xe9ad81,0xb7898e,0x978099,0xc7989a]);
            line(pier[0],capital[0]);line(pier[3],capital[3]);ring(capital);
            ring(circle(at(u,-a[1]*(1-u)-b[1]*u+.055,0),.36,.57,9),0xfaf2d0)
          }
          prev={left,right,lo,ro,rail,back}
        }
      }
    }


    // A reach spans fourteen metres. The closer and taller bank alternates.
    // [absolute x, local z, radius, height, temple floors, outer bridge span]
    const route=[
      [[7.7,-1,2.36,5.2,0,0],[8.5,-5.4,2.48,6.8,2,8.5]],
      [[8.4,-3.2,2.45,7.5,1,10],[6.95,1,1.70,3.7,0,0]],
      [[7.3,1.3,1.98,3.6,0,0],[9.6,-3.4,2.8,9.5,3,0]],
      [[6.94,-4.7,1.86,6.4,0,0],[8.6,1.9,2.54,4.5,1,9.3]],
      [[10,1.4,2.77,10.1,2,8],[7.02,-4,1.8,6.6,0,0]],
      [[7.2,-3,1.98,5.3,1,0],[10.4,2.8,3.06,8.1,2,9.7]],
      [[8.4,-4.9,2.6,7.5,0,0],[7.1,.4,1.85,4.4,0,0]],
      [[7.8,-1,2.2,4.9,1,10.4],[8.3,-4.5,2.32,8.3,2,0]],
      [[10.6,2,3.02,9.2,0,0],[7.05,-1.5,1.92,6.0,1,7.8]]
    ];
    function bank(side,[x,z,r,h,floors,gap]){
      const o=crag(side*x,z,r,h,floors?2:1);
      if(floors)temple(o,min(r*.67,1.55),floors);
      const hTree=1.02+random()*.36;
      const branch=add(o,-side*r*(floors?.29:.20),0,r*.22);
      pine(branch,hTree*(floors?.7:1.20),-side);
      if(!floors)pine(add(o,side*r*.3,0,-r*.15),.85,side);
      for(let i=0;i<3;i++){
        const rockR=r*vary(.29,.56);
        const x1=max(4.72+rockR*1.18,x+vary(-.86,.46)*r);
        const z1=z+(i===0?-1:1)*(i===2?1.85:.89)*r;
        const o1=crag(side*x1,z1,rockR,h*(i===2?.23:vary(.38,.74)));
        if(i===1||i===0&&h>7)pine(o1,min(.93,rockR*.82),-side)
      }
      if(gap){
        const o2=crag(side*(x+gap),z+(z<0?4.6:-4.9),r*.88,h*vary(.73,1.07),2);
        span(o,o2,3);temple(o2,1.03,1);
        pine(add(o2,.45*side,0,.58),.73,side)
      }else{
        const o2=crag(side*(x+vary(6,10)),z*.5+vary(-2,2),vary(2.6,3.2),vary(7.3,13.0),1);
        pine(o2,vary(1,1.5),-side)
      }
      for(let i=0;i<3;i++){
        const rockR=vary(.63,1.55),x1=vary(10.5,20.3);
        crag(x1*side,vary(-6.6,6.6),rockR,vary(1.2,5.1))
      }
    }
    function geometry(coords,rgba,length){
      if(length>coords.length)throw new Error('Island batch overflow');
      const buffer=new THREE.BufferGeometry();
      buffer.setAttribute('position',new THREE.BufferAttribute(coords.slice(0,length),3));
      buffer.setAttribute('color',new THREE.BufferAttribute(rgba.slice(0,length),3));
      buffer.computeBoundingSphere();
      return buffer
    }
    route.forEach(([left,right],index)=>{
      pIndex=lIndex=0;
      bank(-1,left);bank(1,right);
      const batch=new THREE.Group();
      batch.name='Reach '+(index+1);
      const body=new THREE.Mesh(geometry(pos,fill,pIndex),paint);
      const marks=new THREE.LineSegments(geometry(edge,stroke,lIndex),pen);
      marks.renderOrder=1;
      batch.add(body,marks);parent.add(batch);batches.push(batch)
    });
    scene.add(parent);
    const period=14*route.length;
    function update(distance,t){
      // Wrap only behind the camera. The recycled reach starts beyond the far fog.
      for(let i=0;i<batches.length;i++){
        const z=distance-14*i;
        batches[i].position.z=z-period*Math.ceil((z-21)/period)
      }
    }
    function clear(){
      scene.remove(parent);
      parent.traverse(obj=>obj.geometry?.dispose());
      paint.dispose();pen.dispose();batches.length=0;parent.clear()
    }
    update(0,0);
    return {update,clear}
  }
})();
