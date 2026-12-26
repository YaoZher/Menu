import {
  T, V, C, R, noise, clamp, tau, frame, geom, add, lathe, pebble,
  food, herb, glaze, rim, iron, crust, plate, leaf
} from '../kitchen.mjs';

const { sin, cos, abs, PI } = Math;
// Arrange the food in the plane of the plate, with +Z facing the initial camera.
const front = frame(0, 0, 0, 0, .517);
const place = (...args) => front.clone().multiply(frame(...args));
const turn = (matrix, ...args) => matrix.clone().multiply(frame(...args));
const rounded = (v, exponent) => Math.sign(v) * abs(v) ** exponent;

function revolved(mat, tint, profile, sides, matrix = front) {
  lathe(mat, tint, profile, sides, matrix);
}

// Hand-cut sections [lengthwise position, centre height, side offset, height, width].
// Surface samples interpolate on the same triangles as the crust so that sesame,
// grated cheese and scored stripes follow the food from every camera angle.
function roast(matrix, sections, tint, exponent = .78, seam = 0) {
  const sides = 12, rows = sections.length, pos = [], idx = [], uv = [], rings = [];
  const start = R(0, 60);
  for (const [j, [x, y, z, h, w]] of sections.entries()) {
    const ring = [];
    rings.push(ring);
    for (let i = 0; i <= sides; ++i) {
      const t = tau * i / sides, k = pos.length / 3;
      const relief = 1 + .13 * (noise(j + start, cos(t) * 4 + sin(t) * 6) - .5);
      const p = V(x, y + h * (rounded(cos(t), exponent) * relief - seam * cos(t) ** 16),
        z + w * rounded(sin(t), exponent) * relief);
      ring.push(p);
      pos.push(...p.toArray());
      uv.push(j / (rows - 1), i / sides);
      if (i < sides && j < rows - 1) idx.push(k, k + 1, k + sides + 1, k + sides + 1, k + 1, k + sides + 2);
    }
  }
  for (const j of [0, rows - 1]) {
    const centre = pos.length / 3;
    pos.push(...sections[j].slice(0, 3));
    uv.push(.5, .5);
    for (let i = 0; i < sides; ++i) {
      const k = j * (sides + 1) + i;
      idx.push(...(j ? [centre, k, k + 1] : [centre, k + 1, k]));
    }
  }
  add(crust, geom(pos, idx, uv), tint, matrix);
  return (u, v) => {
    const a = clamp(u, 0, .99999) * (rows - 1), b = (v + sides) % sides;
    const j = Math.floor(a), i = Math.floor(b), t = a - j, s = b - i;
    const point = V();
    if (t + s <= 1) {
      point.addScaledVector(rings[j][i], 1 - t - s);
    } else {
      point.addScaledVector(rings[j + 1][i + 1], t + s - 1);
    }
    return point.addScaledVector(rings[j + 1][i], Math.min(t, 1 - s))
      .addScaledVector(rings[j][i + 1], Math.min(s, 1 - t));
  };
}

function flake(matrix, point, length, width, height, yaw, color, mat = food) {
  const g = new T.OctahedronGeometry(1).scale(length, height, width).rotateY(yaw);
  add(mat, g.translate(...point.toArray()), color, matrix);
}

function stripe(matrix, surface, tint, u, slope, width, reach = 1.85) {
  const pos = [], idx = [];
  for (let i = 0; i <= 8; i++) {
    const v = reach * (i / 4 - 1);
    for (const sign of [-1, 1]) {
      const p = surface(u + v * slope + width * sign, v);
      pos.push(p.x, p.y + .007, p.z);
    }
    const k = i * 2;
    if (i < 8) idx.push(k, k + 2, k + 1, k + 2, k + 3, k + 1);
  }
  add(glaze, geom(pos, idx), tint, matrix);
}

function cherry(pan, x, z, yaw, s) {
  const f = turn(pan, x, .426, z, R(-.36, .32), yaw, R(-.4, .39));
  revolved(glaze, 0xbf2514, [[0, -s], [.84*s, -.61*s], [s, .12*s],
    [.89*s, .29*s], [0, .29*s]], 9, f);
  revolved(food, 0xea5b29, [[s*.82, .3*s], [0, .33*s]], 9, f);
  for (let i = 0; i < 3; ++i) {
    const t = tau * i / 3;
    const p = V(s*.46*cos(t), s*.33, s*.46*sin(t));
    flake(f, p, s*.29, s*.24, .013, -t, 0xad2716, glaze);
    flake(f, p.add(V(.01, .011, 0)), s*.15, s*.09, .01, -t, 0xffcb67);
  }
}

export function tuscanChicken() {
  // Iron skillet with a pour lip and a short, riveted walnut grip.
  const pan = place(.102,0,.113).scale(V(.92,1,.92));
  revolved(iron, 0x384043, [[0, .01], [1.44, .01], [1.67, .16], [1.8, .558],
    [1.71, .558], [1.53, .193], [0, .193]], 14, pan);
  revolved(rim, 0x96998d, [[1.79, .527], [1.81, .56], [1.79, .589],
    [1.72, .589], [1.701, .542]], 14, pan);
  for (const yaw of [.74, PI + .74]) {
    const grip = turn(pan, 0, 0, 0, 0, yaw);
    add(iron, new T.BoxGeometry(.42, .13, .23).rotateX(-.29).translate(0, .5, 1.806), 0x364042, grip);
    if (yaw < PI) continue;
    add(crust, new T.CylinderGeometry(.155, .218, .48, 7).rotateX(1.28).translate(0, .59, 2.06), 0x784019, grip);
    pebble(rim, 0xaf956c, 0, .78, 2.1, .055, .023, .055, 0, 0, grip);
  }
  revolved(glaze, (x, y, z) => C(0xd39942).lerp(C(0xffe7a6), noise(x*5, z*5)),
    [[1.65, .406], [1.23, .388], [.62, .389], [0, .39]], 24, pan);
  const profile = [
    [-1.01,.012, .01, .11,.19],[-.87,.027, .02,.242,.395],[-.64,.051,-.01,.306,.514],
    [-.32,.052,-.01,.336,.541],[.03,.045,.006,.301,.514],[.40,.004,.026,.26,.447],
    [.71,-.021,.029,.203,.328],[.936,-.064,.053,.136,.228],[1.08,-.096,.105,.061,.092]
  ];
  for (const sign of [-1, 1]) {
    const f = turn(pan, .538*sign, .515, -.28*sign, -.02, -1.075 + sign*.057, -.02);
    const at = roast(f, profile, (x, y, z) =>
      C(0x823209).lerp(C(0xffb74c), clamp(.013 + y + noise(9*x, z*9)*.86))
        .multiplyScalar(.66 + .55*noise(x*6, z*4)));
    for (let i = 0; i < 5; i++) stripe(f, at, 0x9f4c1c, .195+i*.136, .035, .009, 1.55);
    for (let i = 0; i < 97; i++) {
      const p = at(R(.1,.82), R(-1.62,1.62));
      if (i < 30) flake(f, p, .018, .016, .015, i, i % 3 ? 0x53291a : 0x617227);
      else flake(f, p, R(.054,.149), .015, .019, R(0, PI), i % 3 ? 0xfff5d1 : 0xffdb91);
    }
  }
  for (let i = 0; i < 8; ++i) {
    const a = tau * i / 8 + .29 + .086*sin(5*i);
    const x = cos(a)*1.34, z = sin(a)*1.34;
    cherry(pan, x, z, a, R(.171,.211));
    const f = turn(pan, cos(a+.36)*1.35, .407, sin(a+.36)*1.35, .03, -a-1.91);
    for (let j = -1; j <= 1; ++j) {
      leaf(-.19,.004,.013, R(.35, .58), .244, .638*j, [0x295732,0x44712b,0x20482c][j+1], f);
    }
    for (let j = 0; j < 6; j++) {
      const t = a + R(-.22, .22), r = R(1.46, 1.568);
      flake(pan, V(cos(t)*r, .407, sin(t)*r), .044, .033, .022, i, j % 3 ? 0xffeba5 : 0xab691c);
    }
  }
  for(const d of [-1.11, .497, .854]) {
    const f=turn(pan,.53*d,.391,.849*d,0,-1.05);
    for(let j=0;j<5;j++) {
      leaf(0,0,0,R(.21,.38),.162,j*tau/5,j%2?0x396329:0x284d24,f);
    }
  }
  for(let i=0; i<52; ++i) {
    const a=2.396*i, r=R(.682,1.628), s=R(.012,.037);
    flake(pan,V(r*cos(a),.39+.016*r/1.628,r*sin(a)),s,.75*s,.016,a,
      [0xb07128,0xeead46,0xfff8c5,0x6d621b][i%4]);
  }
}

function dippingSauce() {
  const f = place(-.721,.169,-.829);
  revolved(iron, 0x343436, [[0,0],[.34,0],[.46,.22],[.492,.394],
    [.449,.406],[.37,.144],[0,.118]], 12, f);
  revolved(rim, 0x996c3e, [[.493,.386],[.496,.41],[.45,.412],[.446,.389]],12,f);
  revolved(glaze, 0x83260d, [[.432,.324],[0,.318]], 14, f);
  const spice = [0xcb3112,0xe39925,0x722321,0x589025,0xe77126,0xffcc60];
  for (let i=0;i<62;i++) {
    const a=R(0,tau), d=.37*Math.sqrt(R(0,1));
    flake(f, V(cos(a)*d,.326,sin(a)*d), R(.032,.063), .028, .025, i, spice[i%6]);
  }
  for (let i=0;i<2;i++) {
    const ring = new T.TorusGeometry(.102,.021,4,8).rotateX(1.57).translate(i*.27-.13,.342,i*.17-.092);
    add(food,ring,0xcf6c51,f);
  }
}

function lime() {
  const f = place(-1.253,.394,-.291,-.32,-.347,-.46);
  const outer = .325;
  const pos=[],idx=[];
  for (let i=0;i<=8;i++) {
    const t = PI * (i/8-.5);
    for(const [r,h] of [[.12,-.215],[outer,-.03],[outer,.065],[0,.065]]) {
      pos.push(-r*cos(t),h,r*sin(t));
    }
    for(let j=0;j<3;j++) {
      const k=i*4+j;
      if (i<8) idx.push(k,k+4,k+1,k+4,k+5,k+1);
    }
  }
  // The pale pith and sections sit inside the green rind.
  add(food,geom(pos,idx),(x,y)=>C(y<.048?0x719227:0xfff6bc),f);
  for(let i=0;i<8;++i) {
    const a=PI*(i/8-.5)+.028,b=a+PI/8-.056;
    const r = outer*.87;
    const pulp=[-.022,.07,0,-r*cos(a),.075,r*sin(a),-r*cos(b),.075,r*sin(b)];
    add(glaze,geom(pulp,[0,1,2]),i%2?0xddd749:0xffdb4c,f);
  }
  add(food,new T.BoxGeometry(.025,.251,.54).translate(.0,-.057,0),0xe9c43f,f);
}

function lemongrass() {
  for (let i=0;i<3;i++) {
    const f=turn(place(0,0,0,0,-1.03),[.066,-.062,-.138][i],
      [.361,.292,.304][i],-1.281+i*.188,0,-.032+i*.039,.049);
    const length=1.298+i*.064;
    const stem = new T.CylinderGeometry(.104,.048,length,7,1,false).rotateZ(-PI/2);
    add(crust,stem,(x,y)=>C(x>.1?0xf8ce76:0xb0aa3b).multiplyScalar(.67+noise(x*11,y*25)),f);
    for (const sign of [-1,1]) {
      const strip=new T.BoxGeometry(length*.87,.021,.033).rotateZ(.042).translate(-.06,.07,sign*.025);
      add(herb,strip,sign>0?0xe7ce68:0xc08e2b,f);
    }
    for (let j=0;j<5;j++) {
      const x = .13*j-.324;
      flake(f,V(x,.081+.042*x,.028*sin(5*j)),.048,.023,.007,-.22,0x924c15);
    }
    for(const size of [1,.67,.34]) {
      add(food,new T.CylinderGeometry(.09*size,.09*size,.012,8).rotateZ(-PI/2)
        .translate(length*.5+(1-size)*.006,0,0),size===.67?0xd1a45b:0xffde8b,f);
    }
  }
}

function coriander(f) {
  for (const [i,t] of [-.29,.22,.81,1.708,2.37,2.714,3.49].entries()) {
    const root=turn(f,0,0,0,0,t,R(-.085,.19));
    const len=R(.127,.292);
    add(herb,new T.BoxGeometry(len,.018,.018).translate(len*.5,0,0),0x9ab336,root);
    for(const j of [-1,0,1]) {
      leaf(len-.075,.0,0,j?.151:.188,.125,j*.79,[0x448124,0x719d21,0x538a29][(i+j+1)%3],root);
    }
  }
}

export function lemongrassPork() {
  plate(0x403936,0x9a754d);
  dippingSauce();
  lime();
  lemongrass();
  const fan = place(-.143,0,.103,0,-1.03);
  const sections = [
    [-.85,.921],[-.721,1.18],[-.48,1.264],[-.418,1.431],[-.421,1.407],
    [-.468,1.353],[-.53,1.188],[-.358,.984],[-.283,.733]
  ];
  for(const [i,[lo,hi]] of sections.entries()) {
    const mid=(hi+lo)/2, half=(hi-lo)/2;
    const f=turn(fan,mid,.385+.043*sin(i*.69),.251*(i-4)+.043,-.41+.036*i,.022*(i-3),R(-.074,.065));
    const profile=[
      [-1,-.02,.01,.093,.068],[-.916,-.015,0,.172,.12],[-.683,.009,-.004,.208,.129],
      [-.25,.029,.01,.226,.125],[.16,.024,.03,.24,.126],[.58,-.01,.021,.22,.126],
      [.92,.018,-.007,.175,.125],[1,.016,.01,.112,.083]
    ].map(([x,...rest])=>[x*half,...rest]);
    const at=roast(f,profile,(x,y,z)=>{
      const edge=Math.max(abs(x)/half-1,(y-.166)*3.8);
      const caramel=C(0x4e1407).lerp(C(0xd76a1d),noise(x*11+i,z*17));
      const meat=C(0xdf9164).lerp(C(0xf8c196),noise(3*x,16*y+i));
      if (y>.048 && y<.144) meat.lerp(C(0xffd799),.82);
      return meat.lerp(caramel,clamp(edge*14+1.12)).multiplyScalar(.68+.39*noise(x*8,34*y));
    },.52);
    for(let j=0;j<16;j++){
      const p=at(R(.084,.923),R(-1.05,1.24));
      flake(f,p,R(.024,.068),.029,.023,R(0,PI),[0x4b1d03,0xe68b31,0x341005,0xba480f][j%4]);
    }
    if(i%2) {
      const p=at(.48,.9);
      flake(f,p,.057,.034,.031,-.45,0xc5321b);
      flake(f,at(.523,1.27),.061,.027,.019,.48,0x669131);
    }
  }
  coriander(place(-.095,.647,.222));
}

function wing(matrix, size, sesame) {
  const f = matrix.clone().scale(V(size, size, size));
  // The paired humps run down the two bones, then taper into the joint.
  const profile = [
    [-.627,.04,.009,.068,.146],[-.577,.043,.02,.139,.251],[-.498,.022,.024,.192,.294],
    [-.38,.024,.033,.212,.347],[-.225,.021,.023,.233,.356],[-.016,.014,-.01,.235,.343],
    [.204,.016,-.021,.193,.294],[.39,-.014,-.013,.146,.206],[.493,-.004,-.007,.17,.229],
    [.558,.008,-.002,.121,.202],[.602,.0,.0,.057,.112]
  ];
  const at = roast(f, profile, (x,y,z)=>{
    const caramel = C(0x551305).lerp(C(0xd64e18), noise(8*x+z*5, 15*z));
    const shade = .521 + y*1.37 + .49*noise(x*16+y*10,z*28);
    return caramel.multiplyScalar(shade);
  }, .928, .27);
  for (const sign of [-1,1]) {
    pebble(glaze, sign === 1 ? 0x973612 : 0xa54616, .587, .021, .096*sign,
      .093,.112,.094,0,0,f);
    stripe(f,at,0x71220d,.415+sign*.109,.044,.012,1.43);
  }
  // Glints broken up by the irregular caramel lacquer.
  for (let i=0;i<7;i++) {
    const p=at(R(.18,.734),i%2?R(.75,1.11):R(-1.42,-.82));
    flake(f,p,R(.036,.08),.02,.019,R(-.29,.25),i%3?0xef8d43:0xffdb91,glaze);
  }
  for(let j=0;j<sesame;j++) {
    const p=at(R(.152,.822),R(-1.65,1.65));
    flake(f,p,.043,.021,.019,R(0,PI),j%4?0xffedbd:0xffcf76);
  }
}

export function colaWings() {
  plate(0xe9e7de,0xdbccc0);
  revolved(glaze, (x,y,z)=>C(0x6a170b).lerp(C(0xad3712),noise(7*x,z*4)),
    [[1.267,.202],[1.214,.22],[0,.195]],19);
  for (let i=0;i<5;i++) {
    const yaw = i*tau/5+.262;
    const f=turn(place(0,0,0,0,yaw),0,.382,.94,R(-.145,.164),.12,
      R(-.079,.062));
    wing(f,.993,14);
  }
  wing(place(0,.395,0,.14,-.48,-.023),1.032,9);
  wing(place(.138,.757,-.341,-.124,.345,.074),.97,17);
  wing(place(-.152,.788,.418,.186,.428,-.09),1.063,24);
  for (let i=0;i<16;i++) {
    const a = i*2.39, d = R(1.337,1.444);
    flake(front,V(sin(a)*d,.171,cos(a)*d),.039,.019,.018,i,0xeaba74);
  }
}

// Closed crescent of poached apple. The thin outer facet is the red peel.
function appleWedge(angle, radius, y, pitch, roll, size) {
  const f = turn(place(0,0,0,0,angle),0,y,radius,pitch,0,roll).scale(V(size,size,size));
  const pos=[], skin=[], pulp=[];
  const steps=9;
  for (let i=0;i<=steps;i++) {
    const s = i/steps*2-1;
    const x = .525*s, z = .175-.307*s*s;
    const h = .147-.087*s*s;
    const core = -.212+.058*s*s;
    const ring = [[-.48*h,core],[.64*h,core],[h,z-.028],[.76*h,z],[-.74*h,z],[-h,z-.028]];
    for (const [j,[height,d]] of ring.entries()) {
      pos.push(x,height,d);
      const a=i*6+j, b=i*6+(j+1)%6;
      if(i<steps)(j>=2&&j<=4?skin:pulp).push(a,b,a+6,a+6,b,b+6);
      if(i===0&&j>0&&j<5) pulp.push(0,b,a);
      if(i===steps&&j>0&&j<5) pulp.push(steps*6,a,b);
    }
  }
  add(glaze,geom(pos,skin),(x,y,z)=>C(0x8f2610).lerp(C(0xe34817),noise(8*x,z+y*4)),f);
  add(food,geom(pos,pulp),(x,y,z)=>C(0xffda76).lerp(C(0xb25313),
    clamp(.23+.64*abs(x)-1.34*y+.41*noise(x*6,z*14))),f);
  for(let i=0;i<6;i++) {
    const x=R(-.267,.267);
    flake(f,V(x,.124-.18*x*x,-.016),.028,.014,.012,i,i%2?0xc5681d:0xf9c158);
  }
}

function thyme(matrix, length) {
  add(herb,new T.BoxGeometry(length,.02,.021).translate(length*.5,0,0),0x687339,matrix);
  for (let j=0;j<8;j++) {
    for (const side of [-1,1]) {
      leaf(j*length/8,0,0,R(.115,.186),.051,side*.73,j%2?0x7ca03b:0x4b762f,matrix);
    }
  }
}

export function appleSteak() {
  plate(0x225950,0xf6c46f);
  revolved(glaze,(x,y,z)=>C(0x772408).lerp(C(0xb76722),noise(3*x,4*z)),
    [[1.38,.185],[1.26,.21],[.93,.214],[0,.205]],20);
  const profile=[
    [-.947,-.009,0,.104,.206],[-.857,-.006,-.062,.194,.39],[-.658,-.021,-.05,.244,.485],
    [-.337,.03,-.022,.238,.51],[-.016,.01,.03,.22,.51],[.321,.022,.02,.257,.48],
    [.598,.014,-.022,.223,.447],[.824,.012,0,.176,.338],[.936,.04,.011,.11,.127]
  ];
  for (const [i,f] of [place(-.144,.423,.431,.047,.33,.005),
    place(.105,.574,-.369,.146,.051,.092)].entries()) {
    const at=roast(f,profile,(x,y,z)=>{
      const c = C(0x78290f).lerp(C(0xc15b25),noise(x*5+i,z*8+y));
      if(y<.151&&y>.07)c.lerp(C(0xf49043),.39);
      return c.multiplyScalar(.864+noise(y*15,z*5)*.25);
    },.54);
    for(const side of [-1,1]) {
      for(let j=0;j<6;j++) stripe(f,at,0x5d260e,.167+j*.134,side*.077,.009+.002*sin(j),1.575);
    }
    for(let j=0;j<38;j++) {
      flake(f,at(R(.09,.9),R(-1.83,1.83)),R(.022,.042),.02,.016,j,
        [0xffbd72,0x683115,0xdd7d30,0x401808][j%4]);
    }
  }
  for (const [angle,r,y,pitch,roll,s] of [
    [.01,1.146,.353,-.092,-.076,.966],[.804,1.297,.39,-.39,.16,1.04],
    [1.572,1.168,.342,.06,-.15,.94],[2.39,1.222,.366,-.246,-.09,.92],
    [3.343,1.18,.342,-.07,.17,1.026],[4.395,1.284,.353,-.205,-.18,.946],
    [5.33,1.215,.417,-.362,-.053,1.1]
  ]) appleWedge(angle,r,y,pitch,roll,s);
  // Onion curls and whole butter-roasted cloves around the apple.
  for(const a of [.485,1.916,2.884,3.90,4.886,5.824]) {
    const f=turn(place(0,0,0,0,a),0,.303,1.346,0,a);
    pebble(food,0xe9b465,0,0,0,.139,.112,.096,0,a,f);
    for(let i=0;i<2;i++) {
      const arc = new T.TorusGeometry(.183-.053*i,.024,4,10,4.52)
        .rotateZ(a).rotateX(1.31).translate(.042,.045,-.032);
      add(glaze,arc, i ? 0xe1973f : 0xfbd285,f);
    }
  }
  add(food,new T.BoxGeometry(.326,.113,.28),0xffd56e,place(.238,.895,-.403,.121,-.31,.062));
  thyme(place(-.467,.808,-.334,-.102,.25,.061),.586);
  thyme(place(-.41,.807,-.322,-.043,-.07,.038),.468);
}
