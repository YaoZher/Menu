import {
  T, V, C, R, tau, noise, frame, geom, add, lathe, pebble, branch, leaf,
  glaze, herb, food, crust, iron, ceramic, plate, bowl
} from '../kitchen.mjs';

const { cos, sin, sqrt } = Math;

function chip(mat, color, x, y, z, w, h, d, yaw = 0, pose) {
  add(mat, new T.OctahedronGeometry().scale(w,h,d).rotateY(yaw).translate(x,y,z), color, pose);
}

function dice(mat, color, x, y, z, w, h, d, yaw, pose) {
  add(mat, new T.BoxGeometry(w,h,d).rotateZ(R(-.25,.25)).rotateX(R(-.3,.3))
    .rotateY(yaw).translate(x,y,z), color, pose);
}

// Sweep a changing cross-section along the ingredient. The local up vector
// keeps bands of colour on the back of each prawn or the underside of an arm.
function strand(mat, color, path, radius, n, pose) {
  const pts = [], idx = [];
  for (let i=0; i<path.length; i++) {
    const forward = (path[i+1] ?? path[i]).clone().sub(path[i-1] ?? path[i]).normalize();
    const side = forward.clone().cross(V(0,1,0)).normalize();
    const up = side.clone().cross(forward);
    const [w,h] = radius(i);
    for (let j=0; j<n; j++) {
      const a = tau*j/n;
      pts.push(...path[i].clone().addScaledVector(up,h*cos(a)).addScaledVector(side,w*sin(a)).toArray());
      const u = n*i+j, v = n*i+(j+1)%n;
      if (i) idx.push(u-n,v-n,u, v-n,v,u);
      if (j>=2 && i===0) idx.push(0,j,j-1);
      if (j>=2 && i===path.length-1) idx.push(u-j,u-1,u);
    }
  }
  add(mat,geom(pts,idx),color,pose);
}

function sprig(x,y,z,angle,size) {
  for (const sign of [-1,0,1]) {
    leaf(x,y,z,size*(sign ? .78 : 1),size*.52,angle+sign*1.22,sign ? 0x599d24 : 0x367324);
  }
}

export function spicyOctopus() {
  bowl(0xb04e2b,0x643326);
  lathe(glaze,(x,y,z)=>C(0x7e1609).lerp(C(0xe54612),noise(x*6,z*6)),
    [[0,.49],[1.42,.50],[1.54,.69],[1.49,.716],[1,.72],[.5,.73],[0,.71]],24);
  for (let i=0; i<50; i++) {
    const a = i*2.4, d = sqrt((i+1)/50)*1.39;
    pebble(crust,i%3===0 ? 0xe63d11 : 0xb3230c,cos(a)*d,.71,sin(a)*d,.15,.09,.138,0,a);
  }
  for (const [x,z,yaw] of [[-.65,.26,.2],[.64,.37,-.6],[.05,-.63,2]]) {
    const pose = frame(x,.79,z,0,yaw);
    pebble(glaze,(u,y)=>C(y>.35 ? 0xc85444 : 0x8f2940),-.05,.215,-.11,.234,.313,.226,1,.4,pose);
    pebble(glaze,0xa03a45,0,.058,0,.28,.17,.25,1,0,pose);
    for (let i=0; i<8; i++) {
      const base = frame(0,0,0,0,i*tau/8).premultiply(pose);
      const h = R(.075,.195), len = R(.49,.57), bend = 1;
      const path = [[.09,.07,0],[.28,.035,0],[len-.112,h,.014],[len,h*.9,.044],
        [len+.077,h*.8,.13],[len+.062,h,.219],[len-.013,h+.052,.233],
        [len-.041,h+.106,.172],[len-.009,h+.096,.141]].map(([u,v,w])=>V(u,v,w*bend));
      strand(glaze,(u,v,w)=>C(v<.012 ? 0xf3ae85 : 0xad3944).lerp(C(0xeb8573),noise(11*u,12*w)*.55),
        path,j=>[.102-.01*j,.094-.009*j],5,base);
      if (i%2===0) for (let k=2; k<=5; k++) {
        const p = path[k];
        branch(food,0xffc8a2,p.clone().add(V(0,.075-k*.009,0)),
          p.clone().add(V(0,.112-k*.01,0)),.018,.036-k*.002,5,base);
      }
    }
  }
  for (let i=0; i<18; i++) {
    const t = tau*i/18;
    const x = 1.33*cos(t), z = 1.33*sin(t);
    if (i%3) leaf(x,.81,z,.2,.095,t*3,0x5d9c28);
    else pebble(food,0xffd88b,x,.768,z,.119,.066,.088);
  }
  sprig(0,.976,.016,.52,.32);
}

// Citrus cut into half moons, with both the rind and pith visible.
function citrus(x,y,z,yaw,lime=false) {
  const pose = frame(x,y,z,-.26,yaw);
  for (const [r,h,c] of [[.359,.137,lime?0x6a9b19:0xffb10d],[.326,.142,0xfff7bf]]) {
    add(food,new T.CylinderGeometry(r,r,h,12,1,false,-tau/4,tau/2)
      .rotateX(-tau/4),c,pose);
  }
  add(food,new T.BoxGeometry(.718,.005,.137),0xffe9a2,pose);
  for (const s of [-1,1]) for (let j=0; j<6; j++) {
    add(glaze,new T.RingGeometry(.035,.298,3,1,j*tau/12+.019,tau/12-.038)
      .rotateY(s<0 ? tau/2 : 0).translate(0,0,.073*s),lime ? 0xc1db43 : 0xffd628,pose);
  }
}

export function paella() {
  lathe(iron,0x292633,[[0,.04],[1.3,.04],[1.42,.07],[1.68,.47],[1.7,.54],
    [1.67,.575],[1.62,.56],[1.59,.44],[1.34,.145],[0,.145]],24);
  for (const s of [-1,1]) {
    const path = [];
    for (let i=0; i<=8; i++) path.push(V(s*(1.55+.52*sin(i*tau/16)),.43+.13*sin(i*tau/16),.38*cos(i*tau/16)));
    strand(iron,0xa12114,path,()=>[.07,.062],6);
  }
  lathe(crust,(x,y,z)=>C(0xcc6007).lerp(C(0xffc50b),noise(x*9,z*11)),
    [[0,.18],[1.38,.21],[1.573,.46],[1.51,.51],[1.08,.56],[.65,.603],[0,.623]],24);
  for (let i=0; i<193; i++) {
    const a = i*2.4, d = sqrt((i+1)/193)*1.48, x = d*cos(a), z = d*sin(a), y=.619-.046*d*d;
    if (i%12===0) pebble(glaze,0x7ca529,x,y+.022,z,.085,.08,.075);
    else if (i%8===0) dice(glaze,0xc3230d,x,y,z,.162,.11,.124,a);
    else chip(food,i%3 ? 0xffd343 : 0xf1900b,x,y,z,.102,.048,.044,R(0,tau));
  }
  for (let i=0; i<5; i++) {
    const a = i*tau/5+.2;
    const pose = frame(.91*cos(a),.628,.91*sin(a),0,-a+.3,.07);
    const path = [];
    for (let k=0; k<=12; k++) {
      const t = .3*k;
      path.push(V(.281*cos(t),.068*sin(t),.281*sin(t)));
    }
    strand(glaze,(x,y,z)=>C(y<.01 ? 0xffaf6b : 0xf65012),path,j=>[.156-.009*j,.135-.007*j],6,pose);
    for (const k of [2,4,6,8,10]) {
      const p = path[k];
      add(food,new T.TorusGeometry(.15-.008*k,.016,3,7)
        .rotateY(-.3*k).translate(p.x,p.y,p.z),0xffcd8d,pose);
    }
    for (const s of [-1,1]) chip(glaze,0xde390d,-.207,0,-.239,.137,.057,.076,1+s*.5,pose);
    const b = a+tau/10;
    const shell = frame(1.17*cos(b),.588,1.17*sin(b),0,.7-b);
    for (const s of [-1,1]) {
      const wing = frame(0,.083,.102*s,-s*.78,0,.18).premultiply(shell);
      pebble(glaze,0x213444,0,0,0,.298,.09,.191,1,0,wing);
      pebble(glaze,0x66848d,0,.033,0,.26,.076,.163,0,0,wing);
    }
    pebble(glaze,0xff9b22,0,.108,0,.209,.128,.115,0,0,shell);
  }
  citrus(.031,.649,-.039,-.42);
  sprig(-.06,.677,.09,-1.62,.37);
}

export function pestoPasta() {
  plate(0xfff4e0,0x166867);
  lathe(glaze,0x95a129,[[0,.165],[1.39,.172],[1.32,.184],[0,.21]]);
  lathe(crust,0x647823,[[0,.18],[1.21,.18],[1.23,.34],[1.04,.58],[.76,.855],[.49,.97],[0,.997]]);
  // Interleave loops with varying pitch so separate strands show at the edge.
  for (let i=0; i<20; i++) {
    const path = [], phase = i*2.4;
    for (let j=0; j<=20; j++) {
      const a = j*tau/20+phase, t = (i+j/20)/20;
      const d = 1.27-.13*t-1.044*t*t+.109*sin(a*3+phase)+.061*cos(a*7+phase);
      const y = .273+.813*t+.094*sin(2*a+phase)+.037*cos(5*a-phase);
      path.push(V(d*cos(a),y,d*sin(a)));
    }
    const color = C(i%3===0?0xc8cc51:0x94b035);
    strand(glaze,(x,y,z)=>C(0x426213).lerp(color,noise(7*x+y,8*z)),
      path,j=>[.07,.055+.011*sin(2*j+phase)],5);
  }
  for (let i=0; i<68; i++) {
    const a = i*2.4, t = R(.038,.98);
    const d = 1.27-.13*t-1.044*t*t;
    const x = d*cos(a), z = d*sin(a), y = .352+.813*t;
    if (i%6===0) dice(food,0xffedb5,x,y,z,.251,.026,.143,a);
    else if (i%4===0) pebble(food,0xffdea0,x,y,z,.096,.041,.052,0,a);
    else chip(herb,0x366220,x,y,z,.067,.03,.043,a);
  }
  sprig(-.013,1.133,.028,.74,.51);
  leaf(-.013,1.122,.028,.37,.22,3.45,0x69ad24);
}

function cucumber(pose) {
  for (const [r,h,c] of [[.267,.186,0x236a29],[.238,.19,0xb4da68],[.168,.195,0xe6eda0]]) {
    add(food,new T.CylinderGeometry(r,r,h,8),c,pose);
  }
  for (let i=0; i<6; i++) {
    const a = i*tau/6;
    chip(glaze,0xb9c878,.108*cos(a),.098,.108*sin(a),.05,.012,.023,-a,pose);
  }
}

function tomato(pose) {
  add(glaze,new T.SphereGeometry(.313,10,5,0,tau,0,tau/4)
    .scale(1,.84,1).rotateX(tau/2),0xcc2112,pose);
  add(food,new T.CircleGeometry(.313,10).rotateX(-tau/4),0xf34320,pose);
  for (let j=0; j<3; j++) {
    const a = j*tau/3;
    pebble(glaze,0xb91f0d,.148*cos(a),.012,.148*sin(a),.071,.021,.11,0,-a,pose);
    for (const s of [-1,1]) chip(food,0xffb849,.15*cos(a+s*.31),.034,.15*sin(a+s*.31),.042,.009,.019,-a,pose);
  }
}

export function greekSalad() {
  bowl(0xf8f4df,0x23548f);
  for (let i=0; i<20; i++) {
    const a = i*tau/20;
    chip(ceramic,0x225b99,1.639*cos(a),.674,1.639*sin(a),.043,.069,.146,-a);
    const x = 1.06*cos(a), z = 1.06*sin(a);
    pebble(herb,i%2 ? 0x719826 : 0x53832b,x,.591,z,.351,.252,.335,0,a);
    leaf(x,.743,z,.455,.368,-a+.3,0x94b73e);
  }
  pebble(herb,0x718627,0,.631,0,1.17,.393,1.17,1);
  for (let i=0; i<21; i++) {
    const a = i*2.4, d = sqrt(i/21)*1.265;
    const x = d*cos(a), z = d*sin(a), y = 1.119-.167*d*d;
    const pose = frame(x,y,z,R(-.61,.65),a,R(-.56,.57));
    if (i%3===1) cucumber(pose);
    else if (i%3===2) tomato(pose);
    else {
      dice(crust,0xfffada,x,y,z,.384,.31,.361,a);
      for (let k=0; k<4; k++) {
        chip(herb,0x656323,x+R(-.115,.115),y+.153,z+R(-.11,.11),.043,.018,.022,k);
      }
    }
  }
  for (let i=0; i<9; i++) {
    const a = i*2.4, d = i%3===0 ? .557 : 1.042;
    const x = d*cos(a+.67), z = d*sin(a+.67), y = 1.231-.18*d*d;
    pebble(glaze,0x322035,x,y,z,.157,.143,.173,1,a);
    chip(food,0x110e1e,x,y+.126,z,.052,.019,.053);
    const pose = frame(d*cos(a-.6),y+.024,d*sin(a-.6),-1.46,a,.19);
    add(food,new T.TorusGeometry(.247,.036,4,10,4.38),
      (x,y)=>C(Math.hypot(x,y)>.245 ? 0x9b3870 : 0xf9cbda),pose);
  }
  sprig(-.092,1.301,-.045,.34,.302);
}

// The tortilla has an uninterrupted folded bottom and wavy upper edges.
// Cross-sections shorten towards both ends to preserve the round outline.
function tortilla(pose) {
  const pts = [], idx = [];
  const arc = [[-.326,1],[-.26,.45],[-.19,.11],[-.126,.035],[0,0],
    [.126,.035],[.19,.11],[.26,.45],[.326,1]];
  const n = arc.length, segments = 14;
  for (let i=0; i<=segments; i++) {
    const t = 2*i/segments-1;
    const height = .146+.784*sqrt(1-t*t);
    for (const [j,[z,y]] of arc.entries()) {
      const h = y*height*(1+.047*sin(2*i+.29*j));
      pts.push(1.068*t,h,z*(1-.19*t*t)+.023*sin(i+z*4));
      const u = n*i+j;
      if (i && j) idx.push(u-n-1,u-n,u,u-n-1,u,u-1, u,u-n,u-n-1,u-1,u,u-n-1);
    }
  }
  add(crust,geom(pts,idx),(x,y,z)=>C(0xcb6c10).lerp(C(0xffdc59),.34+.64*noise(x*8,y*13+z)),pose);
  for (const sign of [-1,1]) {
    const edge = Array.from({length:segments+1},(_,k)=>V().fromArray(pts,3*(k*n+(sign<0 ? 0 : n-1))));
    strand(food,0xffd069,edge,()=>[.024,.02],4,pose);
  }
}

export function beefTacos() {
  plate(0xc9e2d4,0x146264);
  for (let i=-1; i<=1; i++) {
    const pose = frame(.035*i,.194,.769*i,0,-.082*i);
    tortilla(pose);
    for (let k=0; k<15; k++) {
      const x = (k-7)*.134, h = .232+.662*sqrt(1-x*x);
      pebble(crust,k%2 ? 0x7a3317 : 0xa54818,x,h-.084,R(-.085,.081),.172,.171,.158,0,k,pose);
      if (k%2) {
        for (const s of [-1,1]) leaf(x,h-.046,.084*s,.247,.141,-s*1.28+k*.035,k%3 ? 0x8eb122 : 0x54901a,pose);
      }
      dice(glaze,k%3 ? 0xf13611 : 0xd6799e,x,h+.071,R(-.159,.164),.106,.091,.119,k,pose);
      chip(food,0xffc732,x+.026,h+.126,R(-.115,.123),.139,.021,.033,k,pose);
      if (k%3===1) pebble(food,0x91b82c,x-.042,h+.129,.056,.147,.089,.109,0,k,pose);
    }
  }
  citrus(-1.293,.201,-.118,1.373,true);
  citrus(1.314,.204,.135,-1.511,true);
  sprig(1.042,.20,.47,-.83,.339);
}

// A sliced block of tiramisu exposes the espresso-soaked fingers between
// alternating layers of mascarpone. Finish each piped tip with cocoa dust.
export function tiramisu() {
  plate(0xf4ebe1,0x553832);
  const pose = frame(0,.161,0,0,-.24);
  for (const layer of [0,1]) {
    const base = .386*layer;
    add(food,new T.BoxGeometry(2.065,.197,1.482).translate(0,base+.099,0),0x804124,pose);
    for (let i=0; i<6; i++) {
      const x = (i-2.5)*.34;
      add(crust,new T.CylinderGeometry(1,1,1.502,10).scale(.186,1,.109).rotateX(tau/4)
        .translate(x,base+.101,0),(u,v)=>C(0x7c3617).lerp(C(0xdf9050),noise(u*10,v*26)),pose);
      for (let j=0; j<4; j++) chip(crust,0x6e371b,x+R(-.121,.121),base+R(.055,.156),.755,.021,.018,.012,0,pose);
    }
    add(food,new T.BoxGeometry(2.081,.206,1.493).translate(0,base+.288,0),
      (x,y,z)=>C(0xd6a572).lerp(C(0xffecc7),.43+.56*noise(x*5,z*4)),pose);
  }
  add(crust,new T.BoxGeometry(2.077,.026,1.49).translate(0,.797,0),0x74341e,pose);
  for (let i=0; i<6; i++) for (let j=0; j<4; j++) {
    const dollop = frame(.342*(i-2.5),.80,.366*(j-1.5),0,i+j,.053).premultiply(pose);
    lathe(crust,(x,y,z)=>C(y<.077 ? 0xffedcc : y<.139 ? 0xd1a376 : 0x68321d),
      [[.156,0],[.184,.065],[.168,.124],[.118,.175],[.052,.205],[.024,.246],[0,.251]],8,dollop);
    for (let k=0; k<3; k++) {
      chip(crust,0x532410,.139*cos(k),.149,.139*sin(k),.038,.019,.025,k,dollop);
    }
  }
  for (let i=0; i<55; i++) {
    const a = i*2.4, d = R(1.08,1.45), x = d*cos(a), z = d*sin(a);
    chip(crust,i%2 ? 0x572615 : 0x945336,x,.165,z,R(.013,.046),.018,.022,a);
  }
  for (const [x,y,z] of [[-.476,1.221,-.042],[-.212,1.209,-.185],[.284,.271,1.116]]) {
    pebble(glaze,0xb31829,x,y,z,.151,.148,.149,1);
    for (let j=0; j<17; j++) {
      const u = 1-2*j/17, d = sqrt(1-u*u)*.129;
      pebble(glaze,j%3 ? 0xc2182c : 0xe33138,x+d*cos(j*2.4),y+.122*u,z+d*sin(j*2.4),.052,.054,.052);
    }
  }
  sprig(-.464,1.202,-.141,2.62,.409);
  sprig(.243,.207,1.067,3.6,.324);
}
