// Jingwei in flight. Coordinates are in 1/500 of one scene unit.
// +Y up, beak towards -Z. The two wings share one rest shape and flex independently.
(() => {
  'use strict';
  const {sin,cos,PI,max,min,abs,hypot}=Math;
  const ink=0x152839, night=0x213b50, sea=0x2f6268, jade=0x69a69b,
    white=0xfff3d3, ivory=0xfffbea, sand=0xdfb887, gold=0xffbd48,
    fire=0xea4827, red=0xa83225, orange=0xff7e38;
  const mix=(a,b,t)=>a+(b-a)*t, clamp=t=>max(0,min(1,t));
  const smooth=x=>(x=clamp(x),x*x*(3-2*x));
  // Emit contiguous indexed strips, splitting vertices only at pigment changes.
  function builder() {
    const pos=[],col=[],ids=[],palette=new Map();
    function vert(p,color){
      let c=palette.get(color);
      if(!c){c=new THREE.Color(color);palette.set(color,c)}
      pos.push(...p);col.push(c.r,c.g,c.b);return pos.length/3-1
    }
    function strip(points,colors,inside=false) {
      for(let i=0;i<colors.length;i++){
        let a,b,old;
        for(let j=0;j<points.length-1;j++){
          const row=points[j],next=points[j+1];
          const c=typeof colors[i]==='function'?colors[i](j,i):colors[i];
          if(c!==old){a=vert(row[i],c);b=vert(row[i+1],c);old=c}
          const u=vert(next[i],c),v=vert(next[i+1],c);
          if(inside)ids.push(a,v,u,a,b,v);else ids.push(a,u,v,a,v,b);
          a=u;b=v
        }
      }
    }
    function finish(group,label,single=false,dynamic=false){
      const mesh=new THREE.BufferGeometry();
      const array=new THREE.Float32BufferAttribute(pos,3);
      if(dynamic)array.setUsage(THREE.DynamicDrawUsage);
      mesh.setAttribute('position',array);
      mesh.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
      mesh.setIndex(ids);
      const obj=new THREE.Mesh(mesh,new THREE.MeshBasicMaterial({
        side:single?THREE.FrontSide:THREE.DoubleSide,vertexColors:true
      }));
      obj.name=label;
      if(dynamic)mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(),620);
      group.add(obj);return obj
    }
    return {strip,finish}
  }

  // Rounded sections along the spine. A second, reversed hull inks the contour.
  function loft(b,rows,paint,rim=2.4,segments=20,x0=0){
    function rings(extra){
      return rows.map(([z,y,w,h,x=x0])=>Array.from({length:segments+1},(_,i)=>{
        const a=i*2*PI/segments;
        return [x+sin(a)*(w+extra),y+cos(a)*(h+extra),z]
      }))
    }
    b.strip(rings(0),Array.from({length:segments},(_,i)=>
      typeof paint==='function' ? j=>paint(j,min(i,segments-1-i),i) : paint));
    if(rim)b.strip(rings(rim),Array(segments).fill(ink),true)
  }
  function bodyAndHead(body,head,stone){
    const b=builder(),h=builder(),p=builder();
    loft(b,[[-124,42,1,1],[-99,36,26,26],[-78,21,34,34],[-50,9,40,40],
      [-18,3,45,43],[6,1,45,42],[33,-1,42,39],[64,-3,35,29],[95,-6,21,19],[122,-8,1,1]],
      (j,k)=>{
        if(k>7)return k===11?sand:white;
        if(j<3)return k<3?night:k<6?fire:red;
        if(k===0)return j<6?fire:j===6?gold:night;
        if(k===1)return j<4?fire:j<6?red:sea;
        if(k===2)return j<5?white:jade;
        if(k===3)return j<7?white:sea;
        if(k===4)return j<6?ink:sea;
        return j>6?night:sea
      },3,24);
    for(const s of [-1,1]){
      // Feet trail tangent to the abdomen, with toes swept back.
      loft(b,[[25,-19,1,1,20*s],[55,-18,7,6,30*s],[86,-16,5,4,38*s],[107,-13,.3,.3,43*s]],fire,1.7,8);
      loft(b,[[77,-16,2,2,36*s],[89,-16,3.5,4,43*s],[98,-14,.2,.2,51*s]],orange,1.3,8)
    }
    b.finish(body,'Breast and tucked feet',true);
    loft(h,[[-46,0,.1,.1],[-39,0,17,17],[-27,1,31,31],[-12,2,37,37],
      [6,2,39,37],[22,0,36,32],[35,-4,30,24],[54,-9,6,8],[61,-10,.2,.2]],
      (j,k)=>k<2&&j>1?fire:k<3?ivory:k<6&&j<6?ink:k===11?sand:white,2.6,24);
    for(const s of [-1,1]){
      function spot(z,x,y,radius,depth,ry,color){
        const rows=[];
        for(let i=0;i<=9;i++){
          const a=i*PI/9;
          rows.push([z-radius*cos(a),y,depth*sin(a)+.03,ry*sin(a)+.03,x*s])
        }
        loft(h,rows,color,0,12)
      }
      spot(-6,35,13,12,4.5,11,gold);
      spot(-8,38,13,6.7,2.7,6.7,ink);
      spot(-10,40,16,2.7,1,2.6,ivory);
      // The white cheeks split into two pointed lappets.
      loft(h,[[4,-4,1,2,s*34],[23,-6,7,10,s*31],[47,-11,4,6,s*31],[68,-6,.3,.3,s*38]],ivory,1.8,10)
    }
    // The double crest trails behind the brow, with a narrow gold centre.
    loft(h,[[-33,24,1,1],[-21,31,13,7],[-5,36,18,9],[15,37,18,9],
      [37,30,16,6],[55,24,13,5],[79,21,10,4],[112,24,.25,.25]],
      (j,k)=>k===0&&j>1?gold:k<3?fire:red,2.2,14);
    loft(h,[[22,30,3,2],[55,19,10,6],[68,15,6,3],[86,12,.1,.1]],fire,1.8,10,-6);
    // Ivory beak and ochre mandible.
    loft(h,[[-91,-17,.1,.1],[-81,-10,5,5],[-66,-3,11,9],[-43,1,15,12],[-30,0,14,10]],
      (j,k)=>k<4?ivory:k===4?ink:sand,2.2,16);
    loft(h,[[-77,-15,.2,.2],[-61,-11,9,5],[-37,-8,13,7],[-30,-6,8,5]],sand,1.7,12);
    h.finish(head,'Crest, mask and beak',true);
    loft(p,[[-18,0,1,1],[-10,1,16,14],[6,1,18,17],[18,0,9,10],[20,0,.5,.5]],
      (j,k)=>k<1?0xe0b492:k<3?(j===2?0xae7861:0x9a7772):0x644e54,2.2,8);
    p.finish(stone,'Worn pebble',true);
    stone.position.set(0,-30,-85)
  }
  // Each feather is its own cambered blade with an inked perimeter and shaft.
  // Markings are contiguous faces of the blade, including on the underside.
  function wingShape(){
    const b=builder();
    function vane(x,z,tx,tz,bow,r,y0,y1,kind,i){
      const dx=tx-x,dz=tz-z,len=hypot(dx,dz),nx=-dz/len,nz=dx/len;
      const bands=kind===0?[0,.13,.26,.4,.49,.54,.59,.66,.8,.92,1]:[0,.19,.35,.51,.65,.74,.85,.94,1];
      const rows=bands.map(t=>{
        let edge=kind<1?sin(PI*t)**.76:sin(PI*t**1.7)**.55;
        const width=r*edge+.16;
        const curl=sin(PI*t)*bow;
        return [-1,-.86,-.15,-.02,.87,1].map(f=>{
          const q=width*f+curl;
          // Stagger the border between tip and pale inner web across the vane.
          const d=t+(t>.49&&t<.73?.045*f:0);
          const h=mix(y0,y1,t)+(1-abs(f))*edge*3+sin(t*PI)*1.6;
          return [x+dx*d+nx*q,h,z+dz*d+nz*q]
        })
      });
      function color(j,band){
        const t=bands[j];
        if(kind===0){
          if(band===2)return t<.59?ink:i===8?gold:jade;
          if(t<.59)return band===1?ivory:white;
          if(t===.59)return ink;
          return i===8?sea:night
        }
        if(kind===1){
          if(band===2)return t<.85?ink:sea;
          return t<.74?white:sea
        }
        if(kind===2)return band===2&&t>=.51?jade:i<2?night:sea;
        return band===2&&t<.65?red:fire
      }
      b.strip(rows,[ink,color,color,color,ink])
    }
    // Nine separate flight feathers fan out from the wrist.
    const tips=[[258,130],[302,114],[344,99],[383,81],[423,61],[454,36],[480,11],[495,-18],[500,-49]];
    tips.forEach(([x,z],i)=>vane(142+i*8,-23-i*5,x,z,-12-i*2,29,-4+i*2,-14+i*1.1,0,i));
    for(let i=9;i>=0;i--){
      const x=13+i*19;
      vane(x,-16-i*3,x+21+i*6,84+30*sin(i*.22),-10,21,11-i*.42,1-i*.36,1,i)
    }
    for(let i=9;i>=0;i--){
      const x=15+23*i;
      vane(x,-23-i*4,x+48+i*4,56+12*sin(i*.54)-.36*i*i,-13,21,17-i*.1,12-i*.25,2,i)
    }
    for(let i=7;i>=0;i--){
      const x=16+25*i;
      vane(x,-26-5*i,x+58+i*5,36-1.1*i*i,-7,19,21,19-i*.22,3,i)
    }
    // Leading-edge shield, painted in curved bands that follow the shoulder.
    const front=[[9,-31,28],[45,-32,28],[83,-38,26],[121,-48,18],[159,-60,9],
      [189,-71,0],[218,-79,-13],[244,-83,-26],[269,-86,-42],[307,-88,-69],[348,-87,-86]];
    const membrane=front.map(([x,z,end])=>[
      [x,3,z],[x,-6,mix(z,end,.25)],[x,-10,end],[x,6,end],[x,12,mix(z,end,.14)]
    ]);
    b.strip(membrane,[ink,sea,night,ink]);
    const shield=front.map(([x,z,end],j)=>{
      const shade=25-smooth((j-6)*.25)*11;
      const edge=.17+.18*cos(j*.37);
      return [0,.07,edge+.06,edge+.115,edge+.26,edge+.31,.94,1].map(f=>
        [x,shade+sin(f*PI)*7,z+(end-z)*f])
    });
    b.strip(shield,[ink,(j)=>j<4?ivory:j<7?red:sea,ink,
      (j)=>j<7?gold:sea,ink,(j)=>j<7?fire:sea,ink]);
    // The paired 'sun' emblems above the carpal joints.
    const sun=[[138,-16,0],[156,-25,11],[171,-33,16],[178,-37,18],[189,-42,19],[198,-46,17],[210,-50,12],[227,-57,0]];
    b.strip(sun.map(([x,z,r],j)=>[-1,-(j===4?.69:.48),j===4?.69:.48,1].map(q=>[x,34,z+r*q])),
      [ink,j=>j>=3&&j<=4?gold:ink,ink]);
    return b
  }

  // Sample the articulated arm as a curving spar. A table entry is a rigid
  // local frame for the cross section, so changing pitch never scales the chord.
  function wingUpdate(wing,side){
    const attr=wing.geometry.attributes.position,rest=attr.array.slice();
    const table=new Float32Array(520*6), spans=new Uint16Array(attr.count);
    for(let i=0;i<spans.length;i++)spans[i]=max(0,Math.round(rest[i*3]))*6;
    return (p,power,bank)=>{
      const turn=bank*side;
      const a=.09+power*.74*cos(p)+turn*.12;
      const b=.13+power*.83*cos(p-.43)+turn*.13;
      const c=.005+power*1.08*cos(p-.88)+turn*.1;
      const recover=power*max(0,-sin(p-.34));
      let dx=0,dy=0;
      for(let x=0,k=0;x<520;x++,k+=6){
        const elbow=smooth((x-83)/89),hand=smooth((x-196)/126);
        const angle=mix(mix(a,b,elbow),c,hand);
        const pitch=power*sin(p-.58)*(.04+hand*.26)+hand*.025;
        const sweep=(.04*max(0,x-110)+.28*max(0,x-244))*recover;
        const sn=sin(angle),cs=cos(angle);
        table[k]=dx;table[k+1]=dy;table[k+2]=sn;table[k+3]=cs;
        table[k+4]=pitch;table[k+5]=sweep;
        dx+=cs*(1-hand*recover*.075);dy+=sn
      }
      const out=attr.array;
      for(let i=0,v=0;i<out.length;i+=3,v++){
        const k=spans[v],z=rest[i+2],pitch=table[k+4];
        const rise=(z+28)*pitch+rest[i+1];
        out[i]=side*(table[k]-rise*table[k+2]);
        out[i+1]=table[k+1]+rise*table[k+3];
        out[i+2]=z+table[k+5]-pitch*(rest[i+1]+.5*pitch*(z+28))
      }
      attr.needsUpdate=true
    }
  }
  function streamers(body){
    const b=builder();
    for(const side of [-1,1]){
      for(let f=0;f<3;f++){
        const rows=[];
        for(let i=0;i<=14;i++){
          const t=i/14,len=[285,169,137][f];
          const width=(1+18*sin(PI*t)**.5)*(1-.43*t);
          const x=(6+[138,56,27][f]*(t*.16+t**2.7*.84));
          const z=47+t*len;
          rows.push([-1,-.83,-.23,.06,.84,1].map(q=>[
            side*(x+q*width),-10+f*6.5-23*t+3*sin(PI*t)-2*abs(q),z-.45*q*width*t
          ]))
        }
        b.strip(rows,[ink,j=>f===0?night:f===1&&j<10?white:sea,
          j=>f===0?(j<8?fire:gold):f===1?ink:jade,j=>f===0?(j<11?fire:night):f===1?sea:night,ink])
      }
    }
    const obj=b.finish(body,'Forked rudder feathers',false,true);
    const attr=obj.geometry.attributes.position,rest=attr.array.slice();
    return (p,u,turn)=>{
      const a=attr.array;
      for(let i=0;i<a.length;i+=3){
        const z=(rest[i+2]-47)/285,follow=sin(p-.5-z*2.7);
        a[i]=rest[i]*(.97+.05*u*follow)+z*z*(turn*66+10*u*follow);
        a[i+1]=rest[i+1]+z*(u*24*follow-7)-turn*rest[i]*.06
      }
      attr.needsUpdate=true
    }
  }

  window.createBird3D=function(){
    const root=new THREE.Group(),body=new THREE.Group(),head=new THREE.Group(),pebble=new THREE.Group();
    root.name='Jingwei';body.name='Flight rig';
    root.add(body);body.scale.setScalar(.002);body.add(head);head.add(pebble);
    bodyAndHead(body,head,pebble);
    const wing=wingShape();
    const left=wingUpdate(wing.finish(body,'Left wing',false,true),-1);
    const right=wingUpdate(wing.finish(body,'Right wing',false,true),1);
    const tail=streamers(body);
    function update(t,bank=0,flap=.55,stone=false){
      const power=clamp(flap),turn=max(-.7,min(.7,bank));
      const phase=t*7.5+.19*sin(t*2.8);
      body.position.y=-.019*power*cos(phase-.25)+.004*sin(t*2);
      body.rotation.set(-.04+.039*power*sin(phase-.55),0,-turn);
      // The neck stabilises the gaze while the shoulders roll.
      head.rotation.set(.065*power*sin(phase-.28),-turn*.4,turn*.75);
      head.position.set(0,43+2*power*cos(phase-.3),-104);
      pebble.visible=!!stone;
      left(phase,power,turn);right(phase,power,turn);tail(phase,power,turn)
    }
    update(0,0,0,false);
    return {root,update}
  }
})();
