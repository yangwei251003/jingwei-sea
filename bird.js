// Jingwei • projected wing joints and overlapping, individually drawn flight feathers.
(() => {
  'use strict';
  const ink = '#182838', deep = '#23394c', sea = '#326268', blue = '#68a09b';
  const paper = '#fff1cf', light = '#fffbe8', shade = '#dcae83';
  const vermilion = '#e5482d', red = '#a6322b', coral = '#ff8142', gold = '#f9bf54';
  const {max, min, sin, cos} = Math;
  const flat = (x, y) => [x, y];
  const wings = new Map();
  // A path is expressed in a wing's local plane. Its anchors and handles
  // pass through the same articulated projection, including over the wrist.
  function pen(c, span, project = flat) {
    return (fill, width, x, y, ...segs) => {
      c.beginPath();
      c.moveTo(...project(x,y));
      for(const p of segs) {
        if(p.length === 2) c.lineTo(...project(...p));
        else if(p.length === 4) c.quadraticCurveTo(...project(p[0],p[1]), ...project(p[2],p[3]));
        else c.bezierCurveTo(...project(p[0],p[1]), ...project(p[2],p[3]), ...project(p[4],p[5]));
      }
      if(fill) {
        c.closePath();
        c.fillStyle = fill;
        c.fill();
      }
      if(width) {
        c.lineWidth = min(6,max(width, (width > 1 ? 600 : 280)/span));
        c.stroke();
      }
    };
  }

  function drawWing(c, span, phase, power, bank, sign, side) {
    const near = side && sign === 1;
    const lift = (side ? .35 : .12) + bank * sign * .13;
    const upper = lift + power * .82 * cos(phase);
    const lower = lift + .06 + power * .90 * cos(phase - .33);
    const out = lift - .12 + power * 1.03 * cos(phase - .77);
    const flex = power * max(0,-sin(phase - .34));
    const ax = cos(upper), az = sin(upper), bx = cos(lower), bz = sin(lower);
    const cx = cos(out) * (1 - .10 * flex), cz = sin(out);
    const cam = 1 - bank * sign * .10;
    const project = (x, y) => {
      // Shoulder → elbow → wrist → primaries. The hand sweeps back
      // and the trailing edge twists on recovery.
      const u = min(x,109), v = max(0,min(x-109,128)), w = max(0,x-237);
      const s = u*ax + v*bx + w*cx;
      const h = u*az + v*bz + w*cz;
      const chord = y + flex*(.08*v + .26*w)
        - power * .13 * sin(phase-.6) * (y+40);
      if(side) {
        return [8 - .88*chord + (near ? -.64 : -.18)*s - .21*max(0,h),
          (near ? .04 : -.46)*s - .84*h + .17*chord];
      }
      return [sign * s * cam, (chord - .74*h) * cam];
    };
    const rim = (side && !near) ? deep : sea;
    const detail = span < 128 ? 0 : span <= 210 ? 1 : span <= 270 ? 2 : 3;
    // Store the ink drawing in local coordinates. A frame need only
    // project the vertices and paint them, not rebuild every feather.
    const key = rim + detail;
    if (!wings.has(key)) {
      const paths = [];
      wingDrawing((...p) => paths.push(p), detail, rim);
      wings.set(key, paths);
    }
    const d = pen(c,span,project);
    for(const path of wings.get(key)) d(...path);
  }

  function wingDrawing(d,detail,rim) {
    if(!detail){
      d(deep,3,12,-23,[93,-24,101,-35,193,-64],[280,-95,400,-87,500,-75],
        [449,-52],[483,-34],[432,-18],[452,-5],[398,14],[411,25],
        [350,49],[358,57],[294,89],[297,99],[239,85],
        [167,102,87,103,10,55]);
      d(paper,0,38,15,[157,-36,222,-11,378,-79],[337,15,281,62,195,66],
        [106,74,53,55,38,15]);
      d(rim,1.5,20,-20,[155,-52,202,-79,320,-79],[266,-48,252,32,170,43],
        [131,57,34,30,20,-20]);
      d(vermilion,0,16,-23,[93,-19,160,-61,274,-70],[221,6,105,46,16,9]);
      d(gold,0,142,-18,[184,-67,230,-51],[185,-7,142,-18]);
      return;
    }
    // Membrane under the feathers, visible in the small gaps on upstroke.
    d(deep,2.6, 9,-21,[63,-27,95,-11,168,-52],[234,-89,310,-75,410,-63],
      [372,41],[298,87],[192,78],[84,85],[19,55]);
    // The hand: each primary has its own curved rachis, dark tip and
    // pale inner web. Paint inside out so the leading edge is on top.
    const primaries = [
      [269,105],[311,98],[351,83],[386,65],[421,44],[454,16],
      [479,-15],[497,-46],[500,-75]
    ];
    for(let i=0;i<primaries.length;i++) {
      const [tx,ty]=primaries[i], x=177+i*8, y=-17-i*6;
      const a=tx-x, b=ty-y, l=Math.hypot(a,b);
      const f = (r,k) => [x+a*r-b*k/l,y+b*r+a*k/l];
      const bow = -10-i*1.9;
      d(i===8?rim:deep,2.2,x,y, [...f(.25,bow-13),...f(.73,bow-23),tx,ty],
        [...f(.93,5),...f(.81,7),...f(.74,10)],
        [...f(.55,24),...f(.18,19),x,y]);
      d(i===8 ? gold : blue,0,...f(.42,bow*.5),[...f(.72,bow*.7),...f(.92,-3),...f(.98,0)],
        [...f(.77,-7),...f(.51,-2),...f(.42,bow*.5)]);
      d(paper,1.35,...f(.15,-6),[...f(.35,bow-14),...f(.58,bow-10),...f(.60,bow*.69)],
        [...f(.57,bow*.50),...f(.67,1),...f(.72,10)],
        [...f(.47,21),...f(.25,18),...f(.15,-6)]);
      d(null,1,...f(.34,-4),[...f(.60,-8),...f(.73,-3)]);
      if(detail>2) {
        for(let k=0;k<4;k++) {
          const r = .52-k*.023;
          d(null,.73,...f(r,-4),[...f(r+.08,3),...f(r+.105,12)]);
        }
      }
    }
    // Secondaries and a graduated row of overlapping coverts.
    for(let i=8;i>=0;i--) {
      const x=15+20*i, y=69+27*sin(i*.36), reach=26+i*5;
      d(rim,2.25,x,-13-i*2,[x+28,-5,x+reach+17,y-25,x+reach,y],
        [x+reach-13,y+6,x+reach-31,y-7],[x-8,y-39,x,-13-i*2]);
      d(paper,1.5,x,4,[x+23,1,x+reach+5,y-37,x+reach+3,y-21],
        [x+reach-16,y-18,x+reach-30,y-31],[x+5,y-41,x,4]);
      d(null,1,x+8,13,[x+reach-13,y-34,x+reach-4,y-9]);
    }
    d(rim,2.5, 11,-20,[75,-32,74,-8,165,-53],[253,-97,323,-91,386,-77],
      [328,-74,301,-62,278,-32],[298,-15,305,-2,303,9],
      [283,11,260,2],[278,13,275,27],[248,28,232,13],[244,34,241,39],
      [225,43,201,30],[175,53,121,63,66,53],[6,44]);
    for(let i=0;i<8;i++) {
      const x=12+22*i,y=48+12*sin(.55*i);
      d(i<2?deep:rim,1.6,x,-11,[x+27,-17,x+61,y-8,x+51,y],
        [x+29,y+1,x+19,y-11],[x+6,y-21,x,-11]);
      d(blue,0,x+20,10,[x+44,y-22,x+46,y-5],[x+31,y-20,x+20,10]);
    }
    // Vermilion mantle with a split ivory stripe and golden sun.
    d(vermilion,2.25,11,-24,[88,-31,99,-20,167,-57],[203,-74,241,-83,287,-83],
      [253,-69,224,-57,217,-42],[238,-43,263,-36,271,-29],
      [258,-23,233,-25],[257,-14,266,0],[247,5,213,-8],
      [227,3,228,14],[202,15,188,6],[195,13,192,23],
      [174,26,148,15],[154,27,151,31],[122,31,107,20],
      [114,30,109,36],[77,31,60,22],[11,25]);
    d(red,0,15,-19,[96,-17,115,-32,174,-57],[136,-24,92,-3,16,5]);
    d(gold,1.3,30,4,[117,6,166,-43,198,-53],[164,-26,116,14,30,11]);
    d(paper,1.6,11,-23,[58,-33,90,-16,146,-48],[77,11,51,-11,11,4]);
    d(ink,1.5,162,-29,[181,-58,207,-53,224,-52],[203,-24,182,-23,162,-29]);
    d(gold,1.4,181,-39,[183,-54,201,-54,201,-42],[199,-30,183,-28,181,-39]);
    d(light,0,188,-47,[191,-49,194,-46,194,-44],[190,-41,187,-43,188,-47]);
    if(detail>1) {
      for(let i=0;i<7;i++) {
        const x=98+i*18, y=11-2.0*i-0.50*i*i;
        d(null,1,x,y,[x+5,y+8,x+13,y+11]);
        d(null,.7,x+5,y,[x+12,y+6,x+17,y+8]);
      }
    }
  }

  function tail(c, span, phase, power, bank, side) {
    const drift = .025*sin(phase*.42)+.08*power*sin(phase-1.5)-.34*bank;
    for(const s of [-1,1]) {
      const d = pen(c, span, (x,y)=>{
        const z=(y-40)/230;
        const w=s*x*(.94+.07*sin(phase-1)*power)+drift*z*z*240;
        return side ? [-y-21, .22*y+.52*w+12*power*z*sin(phase-1.2)] : [w,y];
      });
      d(deep,2.5,0,42,[35,52,33,124,55,179],
        [77,246,104,266,123,279],[58,258,36,198,21,174],
        [11,136,-4,99,0,42]);
      d(vermilion,1.7,5,73,[33,108,32,161,58,197],
        [48,193,42,185],[68,244,100,260,114,274],
        [39,235,15,147,5,73]);
      d(gold,0,20,133,[41,192,61,229,84,251],
        [51,228,34,193,20,133]);
      d(sea,2.3,0,60,[28,47,38,156,53,211],
        [26,198,1,136,0,60]);
      d(paper,1.2,2,86,[24,93,25,139,37,171],
        [21,168,4,130,2,86]);
      d(deep,2.1,0,57,[23,62,23,135,23,176],[7,169,-7,125,0,57]);
      d(blue,0,5,93,[16,117,17,154],[8,137,5,93]);
    }
  }

  function stone(d,x,y) {
    d('#927c77',2.7,x-17,y-3,[x-8,y-15],[x+7,y-16],[x+20,y-4],
      [x+16,y+11],[x,y+16],[x-18,y+8]);
    d('#d3aa89',1.2,x-17,y-3,[x-8,y-15],[x+7,y-16],[x+11,y-7],[x-3,y+6]);
    d('#5a4c56',1,x-3,y+6,[x+11,y-7],[x+20,y-4],[x+16,y+11],[x,y+16]);
    d(null,1.5,x-10,y+1,[x-7,y-8],[x,y-10]);
  }

  function backBody(c, span, phase, power, bank, rock) {
    const d=pen(c,span);
    for(const s of [-1,1]) {
      const g=pen(c,span,(x,y)=>[x*s,y]);
      g(vermilion,2,22,38,[22,54,39,72,46,88],
        [41,92,35,85],[40,95,35,96],[19,69,16,47]);
      g(null,1.5,28,76,[32,73,36,74]);
      g(null,1.5,30,80,[34,77,39,78]);
    }
    d(deep,2.8,0,-56,[47,-57,45,56,25,87],
      [17,97,10,117,0,121],[-14,110,-20,90,-27,84],
      [-47,49,-46,-58,0,-56]);
    for(const s of [-1,1]) {
      const f=pen(c,span,(x,y)=>[x*s,y]);
      f(paper,1.5,0,-29,[30,-44,40,5,35,38],
        [30,62,18,76,7,88],[20,43,9,-8,0,-29]);
      f(sea,1.7,0,8,[21,22,31,57,14,82],
        [13,76,7,71],[10,84,0,99]);
      f(blue,0,0,60,[7,62,7,71],[0,77]);
    }
    d(vermilion,2,-21,-26,[2,-14,6,-15,21,-26],[22,7,18,39,0,58],
      [-12,42,-26,17,-21,-26]);
    d(gold,1,-12,21,[1,34,12,21],[4,45,1,48],[-9,39,-12,21]);
    c.save();
    c.translate(0,-41-3*power*cos(phase-.6));
    c.rotate(-bank*.40);
    if(rock)stone(d,0,-72);
    d(paper,2.2,-13,-32,[-8,-62,0,-69],[11,-55,13,-32]);
    d(light,2.6,0,-49,[25,-49,33,-23,30,-9],
      [29,5,35,12,40,22],[21,19,15,13],[21,22,20,30],
      [4,22,0,14],[-13,22,-16,28],[-19,19,-15,12],
      [-28,21,-41,21],[-32,9,-30,-4],[-33,-26,-24,-49,0,-49]);
    for(const s of [-1,1]) {
      const g=pen(c,span,(x,y)=>[s*x,y]);
      g(ink,1.4,4,-30,[19,-46,32,-27,33,-12],
        [31,-5,38,6],[19,3,9,-15,4,-30]);
      g(gold,1.4,21,-27,[29,-31,32,-19,27,-17],[22,-15,17,-24,21,-27]);
      g(ink,0,23,-25,[27,-28,29,-22,26,-20],[23,-18,21,-22,23,-25]);
    }
    d(vermilion,2,0,-44,[12,-42,21,-30,14,-13],
      [13,2,11,23,5,32],[3,23,0,19],[-1,38,-9,46],[-5,14,-15,-10],
      [-22,-31,-11,-42,0,-44]);
    d(coral,0,-4,-40,[8,-33,4,-20,7,5],[-6,-6,-10,-27,-4,-40]);
    c.restore();
  }

  function sideBody(c,span,phase,power,bank,rock) {
    const d=pen(c,span);
    d(vermilion,2.2,-35,22,[-62,31,-104,43],
      [-113,48,-118,47],[-117,42,-111,40],[-120,39,-122,36],
      [-115,31,-101,35],[-63,23,-42,11]);
    d(null,1.3,-98,34,[-95,40]);
    d(null,1.3,-92,33,[-89,39]);
    d(paper,3,85,-40,[102,-9,82,22,45,34],
      [-12,51,-61,26,-119,31],[-105,14,-65,-10,-27,-16],
      [27,-27,65,-51,85,-40]);
    d(shade,0,71,2,[35,42,-44,9,-90,28],[-14,26,38,59,71,2]);
    d(sea,2,-119,31,[-100,3,-47,-22,-8,-23],[41,-21,46,-38,69,-44],
      [56,-2,42,0,23,10],[18,2,22,-1],[7,14,-9,17],[-5,11,-1,6],
      [-45,22,-88,17,-119,31]);
    d(blue,0,-113,26,[-70,-13,0,-4,12,-22],[-13,4,-70,2,-113,26]);
    d(vermilion,2,54,-37,[74,-22,89,-14,89,-4],
      [85,13,68,23,54,29],[70,12,68,8],[59,17,44,20],
      [51,11,52,0],[42,9,33,12],[41,-21,54,-37]);
    for(let j=0;j<6;j++) {
      d(null,.86,38-6*j,23,[34-6*j,29,30-6*j,30]);
    }
    c.save();
    c.translate(73,-32-2*power*cos(phase-.6));
    c.rotate(0.07-bank*.40);
    if(rock)stone(d,68,18);
    d(light,2.8,28,-8,[44,-11,64,-6,72,8],[57,6,47,12,24,10]);
    d(shade,1.5,30,6,[52,3,72,8],[52,8,41,17,25,15]);
    d(paper,2.65,37,-8,[30,-37,-1,-41,-21,-27],
      [-39,-13,-38,-4,-65,-2],[-57,3,-45,3],[-49,8,-57,11],
      [-42,12,-24,8],[-28,18,-34,21],[-13,16,-4,9],
      [1,15,9,30],[29,28,36,16,37,8],[32,1,37,-8]);
    d(ink,1.5,37,-8,[11,-18,5,-9,-8,-9],[-21,-10,-27,-5,-42,-5],
      [-29,6,-12,1],[-6,13,9,12],[23,12,37,6]);
    d(vermilion,1.9,33,-13,[11,-42,-18,-32,-31,-23],
      [-55,-8,-76,-21,-102,-18],[-83,-14,-73,-3,-48,-5],
      [-58,0,-64,2],[-35,3,-14,-18,11,-15],[24,-13,33,-13]);
    d(gold,1,-75,-14,[-36,-9,-28,-28,5,-27],[-19,-25,-39,-3,-75,-14]);
    d(gold,1,6,-3,[7,-15,26,-13,25,-3],[25,11,4,7,6,-3]);
    d(ink,0,11,-3,[10,-10,22,-10,22,-3],[22,4,10,4,11,-3]);
    d(light,0,16,-6,[19,-10,22,-6,20,-4],[18,-2,15,-4,16,-6]);
    d(ink,0,45,-5,[49,-4,52,-2],[45,-2,45,-5]);
    c.restore();
  }

  window.drawJingwei = function drawJingwei(ctx,x,y,span,t,options={}) {
    if(!(span>0))return;
    const bank=max(-.7,min(.7,options.bank??0));
    const power=max(0,min(1,options.flap??.58)), side=options.view==='side';
    const phase=t*7.5+.19*sin(t*2.8);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(bank);
    ctx.scale(span/1000,span/1000);
    ctx.translate(0,10*power*cos(phase-.2)+2*sin(t*2));
    ctx.lineCap='round';
    ctx.lineJoin='round';
    ctx.strokeStyle=ink;
    tail(ctx,span,phase,power,bank,side);
    drawWing(ctx,span,phase,power,bank,-1,side);
    if(side)sideBody(ctx,span,phase,power,bank,options.stone);
    drawWing(ctx,span,phase,power,bank,1,side);
    if(!side)backBody(ctx,span,phase,power,bank,options.stone);
    ctx.restore();
  };
})();
