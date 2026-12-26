// East Sea • ripples advect at the same speed as the islands.
// The two passes of penwork use derivatives to fade out before they alias.
(() => {
  'use strict';
  const vertexShader = `
    uniform float uTime;
    uniform float uDistance;
    varying vec2 vSea;
    varying float vRange;
    #include <fog_pars_vertex>
    void main(){
      vec3 p=position;
      vSea=vec2(p.x,p.z-uDistance);
      float wave=sin(vSea.y*2.2+vSea.x*.54+uTime*1.18);
      float swell=cos(vSea.x*1.1-vSea.y*1.48+uTime*1.52);
      p.y=.011*wave+.007*swell;
      vec4 mvPosition=modelViewMatrix*vec4(p,1.);
      vRange=-mvPosition.z;
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`;

  const fragmentShader = `
    uniform float uTime;
    varying vec2 vSea;
    varying float vRange;
    #include <fog_pars_fragment>
    float grain(vec2 p){
      vec3 k=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      k+=dot(k,k.yzx+33.33);
      return fract((k.x+k.y)*k.z);
    }
    float wash(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),
                 mix(grain(i+vec2(0,1)),grain(i+1.),f.x),f.y);
    }
    float stroke(float phase,float width){
      // A subpixel nib grows to one pixel as its coverage decreases.
      float fw=max(.00001,fwidth(phase));
      float d=abs(fract(phase)-.5);
      float radius=max(width,fw*.47);
      return (1.-smoothstep(radius-fw*.45,radius+fw*.45,d))*
        min(1.,width/radius)*(1.-smoothstep(.19,.49,fw));
    }
    void main(){
      float t=uTime;
      vec2 p=vSea;
      float ripple=wash(vec2(p.x*1.72,p.y*4.4+t*.42));
      float billow=wash(vec2(p.x*.46-t*.10,p.y*1.25+t*.28));
      float cloud=wash(vec2(p.x*.103,p.y*.136)-t*.008);
      float pool=cloud+.09*billow+.018*ripple;
      #ifdef AT_SHORE
        float sunPath=(p.x-cameraPosition.x)-.32*vRange-.32*sin(t*.37);
        float light=1.-smoothstep(0.,1.,abs(sunPath)/(.84+.095*vRange));
        vec3 water=mix(vec3(.056,.388,.403),vec3(.181,.610,.530),cloud);
        float shadow=smoothstep(.68,.72,pool);
      #else
        float sunPath=p.x-1.35*sin(.37*t)-.047*vRange;
        float light=1.-smoothstep(0.,1.,abs(sunPath)/(2.48+.054*vRange));
        vec3 water=mix(vec3(.094,.522,.502),vec3(.32,.727,.562),cloud);
        // Cooler eddies and broad cast shadows along the edges of the channel.
        float bank=smoothstep(3.8,9.2,abs(p.x)+2.7*(billow-.5));
        float shadow=smoothstep(.85,.885,pool+.29*bank);
        water=mix(water,vec3(.091,.436,.481),bank*.55);
      #endif
      water=mix(water,vec3(.052,.313,.371),shadow*.62);
      water+=vec3(.016,.026,.019)*smoothstep(.45,.51,pool);
      float bends=.34*billow+.12*ripple;
      float band=2.28*p.y+bends+.079*sin(p.x*4.05+t)+t*.28;
      float blue=stroke(band,.017)*smoothstep(.37,.56,billow+.19*(ripple-.5));
      float foam=stroke(band+.19,.023)*smoothstep(.58,.72,ripple+.23*(billow-.5));
      float flicker=wash(vec2(p.x*2.85-t*.24,p.y*7.7+t*.67));
      float fire=stroke(5.3*p.y+.54*ripple+.17*billow+t*.37,.042+.09*light);
      fire*=smoothstep(.655,.84,flicker+light*.27)*(1.-.82*shadow);
      water=mix(water,vec3(.018,.217,.287),blue*.74);
      water=mix(water,vec3(.83,.944,.782),foam*.72);
      water+=vec3(.089,.045,.007)*light*light*(1.-shadow);
      water=mix(water,vec3(1.,.909,.56),fire);
      float alpha=1.;
      #ifdef AT_SHORE
        alpha=.64*(1.-smoothstep(4.,22.,vRange));
      #endif
      gl_FragColor=vec4(water,alpha);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`;

  window.createSea3D=function createSea3D(scene,act){
    const shore=act===4;
    const uniforms={
      uDistance:{value:0},uTime:{value:0},
      fogColor:{value:new THREE.Color(0xffebd0)},
      fogNear:{value:28},fogFar:{value:80},fogDensity:{value:.01}
    };
    const material=new THREE.ShaderMaterial({
      uniforms,vertexShader,fragmentShader,defines:shore?{AT_SHORE:1}:{},
      transparent:shore,depthWrite:!shore,fog:true,toneMapped:false
    });
    // Concentrate vertices near the camera, where crests intersect the shore.
    const columns=72,rows=68;
    const geometry=new THREE.PlaneGeometry(2,2,columns,rows);
    const positions=geometry.attributes.position;
    for(let i=0;i<positions.count;i++){
      const u=positions.getX(i),v=.5*(1+positions.getY(i));
      const x=shore?u*(9+51*u*u):u*(16+181*u*u);
      const z=shore?10-34*v:12-v*(22+134*v*v);
      positions.setXYZ(i,x,0,z)
    }
    geometry.computeBoundingSphere();
    const sea=new THREE.Mesh(geometry,material);
    sea.name='East Sea • moving water';sea.renderOrder=-5;
    scene.add(sea);
    return {
      update(distance,t){
        uniforms.uDistance.value=distance;
        uniforms.uTime.value=t
      },
      clear(){
        scene.remove(sea);material.dispose();geometry.dispose()
      }
    }
  }
})();
