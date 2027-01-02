import {
  T, C, V, R, tau, noise, clamp, frame, geom, add, lathe, pebble, branch, leaf,
  plate, bowl, food, glaze, herb, crust
} from '../kitchen.mjs';

const { cos, sin, sqrt, PI, abs } = Math;
const facing = frame(0, 0, 0, 0, .517);
const at = (x, y, z, yaw = 0, pitch = 0, roll = 0) =>
  facing.clone().multiply(frame(x, y, z, pitch, yaw, roll));

function mint(x, y, z, angle, size, pose) {
  for (const s of [-1, 0, 1]) {
    leaf(x, y, z, size * (s ? .8 : 1), size * .52, angle + s * 1.08,
      s ? 0x5b9820 : 0x388331, pose);
  }
}

function lemon(pose) {
  for (const [r, depth, tint] of [[.393,.166,0xf9ac04], [.358,.172,0xfff6ad]]) {
    const half = new T.CylinderGeometry(r, r, depth, 12, 1, false, -PI/2, PI);
    add(food, half.rotateX(-PI/2), tint, pose);
  }
  add(food, new T.BoxGeometry(.786,.01,.166), 0xffec8c, pose);
  for (const side of [-1,1]) for (let i=0; i<6; i++) {
    const pulp = new T.RingGeometry(.035,.327,3,1,i*PI/6+.023,PI/6-.046);
    add(glaze, pulp.rotateY(side < 0 ? PI : 0).translate(0,0,side*.088),
      i%2 ? 0xffd222 : 0xf9bf14, pose);
  }
}

// Sweep a rippled battered fillet, wider at the shoulder than at the tail.
function cod(pose) {
  const pts = [], idx = [], n = 16, length = 24;
  const point = (u, a) => {
    const x = (u-.5)*2.77;
    const scale = (.81+.47*(1-u)) * Math.pow(sin(PI*u),.34);
    const k = scale * (.93 + .24*noise(16*x,11*cos(a)+7*sin(a)));
    return [x, -.046*u + .284*k*cos(a), .089*sin(5*u) + .485*k*sin(a)];
  };
  for (let i=0; i<=length; i++) for (let j=0; j<n; j++) {
    pts.push(...point(i/length,tau*j/n));
    const a = i*n+j, b = i*n+(j+1)%n;
    if (i) idx.push(a-n,b-n,a, b-n,b,a);
  }
  add(crust, geom(pts,idx), (x,y,z) => C(0xa7480e).lerp(C(0xffbb42),
    noise(14*x,11*z)*.72 + y*.95), pose);
  for (let i=0; i<118; i++) {
    const [x,y,z] = point(R(.032,.97), R(-1.44,1.61));
    const k = R(.038,.106);
    pebble(crust,i%3 ? 0xf9aa32 : 0xb25610,x,y,z,k*1.41,k*.66,k*.86,0,R(0,PI),pose);
  }
}

export function fishChips() {
  plate(0xe1e7dd,0x155463);
  // Thick-cut chips have a pale cut face and darker bevels along the skin.
  for (let layer=0; layer<3; layer++) {
    for (let i=0; i<8-layer; i++) {
      const x = (i-(7-layer)/2)*.221 + .271;
      const len = R(.95,1.26) - x*x*.21, w = R(.086,.108);
      const shape = new T.Shape([[-w,-w*.63],[-w*.76,-w],[w*.68,-w],[w,-w*.67],
        [w,w*.72],[w*.66,w],[-w*.7,w],[-w,w*.71]].map(p=>new T.Vector2(...p)));
      const chip = new T.ExtrudeGeometry(shape,{depth:len,bevelEnabled:false}).translate(0,0,-len/2);
      const pose = at(x,.27+layer*.181,-.68+R(-.15,.15),R(-.24,.23)+(layer%2 ? .36 : -.32),
        R(-.14,.13),R(-.29,.29));
      add(crust,chip,(u,v,z)=>C(abs(u)<w*.8 && v>0 ? 0xffd666 : 0xe49128)
        .multiplyScalar(z>0 ? 1 : .78),pose);
    }
  }
  const peas = at(-1.02,.21,-.561);
  pebble(food,0x64912c,0,.09,0,.483,.236,.487,1,0,peas);
  for (let i=0; i<43; i++) {
    const a = i*2.4, r = .438*sqrt(i/43), h = .113 + .173*sqrt(1-(r/.44)**2);
    pebble(food,i%3 ? 0x86b733 : 0x427727,r*cos(a),h,r*sin(a),.109,.103,.117,0,a,peas);
  }
  cod(at(-.076,.477,.525,.161,.02,-.01));
  lemon(at(.835,.231,.999,-.44,-.408));
  mint(-.407,.742,.62,2.6,.313,facing);
}

function dill(x,y,z,yaw,size) {
  const f = at(x,y,z,yaw).scale(V(size,size,size));
  branch(herb,0x548125,V(0,0,0),V(.644,.186,0),.018,.006,5,f);
  for (const s of [-1,1]) for (let i=0; i<4; i++) {
    const x0 = .083+i*.138, l = .301-i*.045;
    const p = frame(x0,x0*.284,0,0,s*.933).premultiply(f);
    leaf(0,0,0,l,.041,0,0x23602b,p);
    for (const side of [-1,1]) {
      leaf(l*.374,l*.042,0,l*.69,.029,side*.434,0x37762f,p);
    }
  }
}

export function salmonSoup() {
  bowl(0xe1eaf0,0x244a78);
  lathe(glaze,(x,y,z)=>C(0xffedc5).lerp(C(0xefba72),noise(5*x,5*z)*.401),
    [[1.57,.745],[1.49,.728],[1.16,.728],[.817,.734],[.386,.732],[0,.735]]);
  // Render fat lines both on the cut face and on the visible side of each piece.
  for (const [x,z,a] of [[-.818,-.45,.481],[.215,-.832,-.347],[.849,-.122,.96],
    [.473,.649,-.537],[-.551,.749,.312],[-.163,-.003,-.672]]) {
    const f = at(x,.761,z,a,R(-.21,.253),R(-.313,.229));
    const corner = new T.Shape([[-.313,-.148],[-.253,-.196],[.277,-.196],[.326,-.132],
      [.295,.159],[.211,.198],[-.249,.181],[-.309,.129]].map(p=>new T.Vector2(...p)));
    const chunk = new T.ExtrudeGeometry(corner,{depth:.346,bevelSize:.021,
      bevelThickness:.022,bevelSegments:1}).translate(0,0,-.173);
    add(crust,chunk,(_,y)=>C(y>.15 ? 0xff8955 : 0xd94723),f);
    for (let j=-1;j<=1;j++) {
      const x0 = j*.151;
      const points = [V(x0-.093,.141,-.177),V(x0+.021,.182-.005*j,-.055),
        V(x0-.034,.185+.004*j,.139),V(x0-.035,.162,.19),V(x0+.049,-.11,.192)];
      add(food,new T.TubeGeometry(new T.CatmullRomCurve3(points),7,.016,4),0xffdbad,f);
    }
  }
  for (const [x,z] of [[-.327,-.99],[.22,-.36],[1.02,.46],[-1.049,.172],[.025,1.075],[-.495,.29],[.78,-.766]]) {
    add(food,new T.BoxGeometry(.349,.286,.331),0xffdb8a,at(x,.741,z,R(0,PI),.213,-.192));
  }
  for (const [x,z] of [[-1.106,.711],[-.549,-.522],[.197,.32],[1.109,-.653],[-.174,-1.288],[.784,1.064]]) {
    const f = at(x,.767,z,R(0,PI),.339);
    add(food,new T.CylinderGeometry(.167,.172,.133,10),0xde6116,f);
    add(glaze,new T.CylinderGeometry(.104,.109,.014,9).translate(0,.069,0),0xff8620,f);
  }
  for (let i=0; i<61; i++) {
    const a = i*2.4, r = R(.38,1.413), w = R(.019,.073);
    pebble(glaze,i%3 ? 0xffedc8 : 0xe8a350,r*cos(a),.731,r*sin(a),w,.011,w*.79);
  }
  for (let i=0; i<27; i++) {
    const a = i*2.4, r = R(.57,1.41);
    add(herb,new T.BoxGeometry(.109,.048,.047),i%2 ? 0x5d9329 : 0x8eb836,
      at(r*cos(a),.751,r*sin(a),a*4));
  }
  dill(-.236,.965,.133,.737,1.245);
  dill(-.131,.957,.067,2.386,.935);
  dill(-.165,.972,.094,-.62,.869);
}

// Each waffle cell descends from the toasted ridge to a darker recessed floor.
function waffle(f) {
  const corners = [[-1,-1],[-1,1],[1,1],[1,-1]];
  const pts = [], idx = [];
  function ring(x,y,z,w) {
    for (const [i,j] of corners) pts.push(x+i*w,y,z+j*w);
  }
  function bridge() {
    const end = pts.length/3;
    for (let i=0; i<4; i++) {
      const u = end-8+i, v = end-8+(i+1)%4;
      idx.push(u,v,u+4,v,v+4,u+4);
    }
  }
  ring(0,0,0,.765);
  idx.push(0,2,1,2,0,3);
  for (const [y,w] of [[.066,.821],[.287,.821],[.331,.793],[.331,.764]]) {
    ring(0,y,0,w);
    bridge();
  }
  for (let i=0; i<4; i++) for (let j=0; j<4; j++) {
    const x = (i-1.5)*.382, z = (j-1.5)*.382;
    ring(x,.331,z,.191);
    ring(x,.33,z,.149);
    bridge();
    ring(x,.243,z,.119);
    bridge();
    ring(x,.202,z,.077);
    bridge();
    const a = pts.length/3-4;
    idx.push(a,a+1,a+2,a,a+2,a+3);
  }
  add(crust,geom(pts,idx),(x,y,z)=>C(y>.325 ? 0xe3841d : y<.197 ? 0xd88728 : 0x91380a)
    .lerp(C(0xffbe54),noise(x*9,z*6)*.62),f);
}

// Rotate the flutes with height so the whipped cream curls into a point.
function whipped(pose) {
  const pts = [], idx = [];
  const layers = [[0,.242],[.102,.297],[.199,.239],[.249,.149],
    [.298,.19],[.371,.14],[.428,.076],[.501,.004]];
  const n = 24;
  for (let i=0; i<layers.length; i++) {
    const [y,w] = layers[i];
    for (let j=0; j<n; j++) {
      const a = -tau*j/n+i*.232, r = w*(j%2 ? 1.111 : .837);
      pts.push(r*cos(a)+.104*(y/.501)**4,y,r*sin(a));
      const u = i*n+j, v = i*n+(j+1)%n;
      if (i) idx.push(u-n,v-n,u,v-n,v,u);
    }
  }
  add(food,geom(pts,idx),(_,y)=>C(y<.125 ? 0xffebcd : 0xfffbef),pose);
}

function strawberry(pose) {
  lathe(glaze,(x,y)=>C(y<-.08 ? 0xda1f20 : 0xaf0620),[
    [0,-.238],[.078,-.167],[.169,.018],[.156,.093],[.084,.139],[0,.139]
  ],10,pose);
  for (const [r,y,n] of [[.105,-.105,7],[.146,-.029,9],[.157,.059,10]]) {
    for (let i=0; i<n; i++) {
      const a = tau*i/n+y*6;
      add(food,new T.OctahedronGeometry(1).scale(.014,.024,.012)
        .translate(cos(a)*r,y,sin(a)*r),0xffcc5a,pose);
    }
  }
  for (let i=0; i<5; i++) leaf(0,.135,0,.15,.076,tau*i/5,0x428727,pose);
}

export function belgianWaffles() {
  plate(0xffeee0,0x742c44);
  waffle(at(-.335,.199,-.298,.164));
  waffle(at(.303,.53,.272,-.239));
  whipped(at(.183,.845,.096));
  whipped(at(-.217,.526,-.694,2.61).scale(V(.91,.84,.91)));
  for (const [x,y,z,a] of [[.681,.991,.014,1.85],[-.747,.673,-.676,2.92],
    [-.57,.339,.984,-.541],[.98,.318,-.691,-.218]]) {
    strawberry(at(x,y,z,a,-.812,.37));
  }
  for (const [x,y,z] of [[-.184,.95,.246],[.426,.954,.472],[.721,.944,.308],[-.092,.93,.453],
    [-.518,.62,-.939],[-.78,.628,-.281],[-.851,.256,.893],[.73,.262,-.881],[1.137,.261,-.494]]) {
    const f = at(x,y,z,R(0,PI),R(-.5,.48));
    pebble(glaze,0x28325e,0,0,0,.112,.107,.114,1,0,f);
    lathe(food,0x555785,[[.057,.087],[.046,.116],[.022,.096]],6,f);
  }
  mint(.069,1.041,-.059,2.447,.394,facing);
  mint(-.721,.306,.933,3.352,.331,facing);
  for (let i=0; i<67; i++) {
    const [x,z] = R(0,1)<.5 ? [R(-.764,.756),R(-.71,.721)] : [R(-.747,-.627),R(-.737,.698)];
    add(food,new T.OctahedronGeometry(R(.009,.021)).translate(x,.334,z),
      0xfff5de,at(.303,.53,.272,-.239));
  }
}

// The filling ends before the edge of the wrapper. Shape the last two folds
// separately to keep the alternating crimps distinct along the outside arc.
function dumpling(pose) {
  const pts = [], idx = [], n = 24;
  for (let j=0; j<=n; j++) {
    const a = PI*j/n, u = cos(a), scale = sin(a);
    const fold = j%2 ? -.038 : .046, lift = .072*u*u;
    const line = [
      [.476,-.064,.011],[.51,-.032,.108],[.526,.152,.304],
      [.552,.359,.277],[.591,.453,.134],[.63,.522,.11+fold],
      [.645+fold*.5,.64+fold,.088+fold*.53],[.64+fold*.5,.628+fold,.03+fold*.3],
      [.603,.477,.027],[.498,.312,-.066],[.48,.104,-.057]
    ];
    const m = line.length;
    for (let k=0; k<m; k++) {
      const [x,z,y] = line[k];
      pts.push(x*u, y*scale+lift+.017, z*scale);
      const p = j*m+k, q = j*m+(k+1)%m;
      if (j) idx.push(p-m,p,q-m,q-m,p,q);
    }
  }
  add(crust,geom(pts,idx),(x,y,z)=>{
    const toast = clamp((noise(12*x,14*z)-.393)*2.34) * clamp((y-.112)*7.5);
    return C(0xffdb89).lerp(C(0xae4c13),toast);
  },pose);
}

export function pierogi() {
  plate(0xfff5e7,0x24397e);
  for (let i=0; i<6; i++) {
    const a = i*tau/6+.086;
    const f = at(.905*sin(a),.237,.905*cos(a),a+R(-.06,.067),-.031,.128);
    dumpling(f);
    for (let j=0; j<3; j++) {
      const x = R(-.304,.315), y = .305-.494*x*x, z = R(.162,.298);
      pebble(glaze,j%2 ? 0xb35514 : 0x894513,x,y,z,.102,.047,.05,0,R(0,PI),f);
    }
    for (let j=0; j<4; j++) {
      add(herb,new T.BoxGeometry(.096,.042,.035),j%2 ? 0x43802c : 0x819d27,
        frame(R(-.213,.226),.313,R(.168,.278),0,j*2).premultiply(f));
    }
  }
  // Sour cream in a blue central cup, topped with chopped chives.
  lathe(glaze,0x385498,[[0,.175],[.508,.177],[.669,.426],[.654,.473],[.607,.469],
    [.596,.423],[.466,.214],[0,.214]]);
  lathe(food,0xfff9e5,[[.608,.428],[.532,.527],[.262,.595],[.182,.629],[0,.638]]);
  for (let i=0; i<13; i++) {
    const a = i*2.4, r = R(.065,.358);
    add(herb,new T.BoxGeometry(.117,.046,.047),i%2 ? 0x377230 : 0x638719,
      at(r*cos(a),.654-.224*r,r*sin(a),i*.66));
  }
}
