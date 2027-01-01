import {
  T, V, C, tau, R, noise, clamp, frame, geom, add, lathe, pebble, branch, leaf, plate,
  food, glaze, crust, ceramic, iron, rim, herb
} from '../kitchen.mjs';

const { sin, cos, abs, PI } = Math;
const front = frame(0, 0, 0, 0, .517);
const pose = (parent, ...angles) => frame(...angles).premultiply(parent);
const around = (count, radius, fn, offset = 0) => {
  for (let i = 0; i < count; i++) {
    const a = offset + i * tau / count;
    fn(radius * cos(a), radius * sin(a), a, i);
  }
};

function sauce(color, highlight, radius, height) {
  lathe(glaze, (x,y,z) => C(color).lerp(C(highlight), noise(6*x,6*z) * .82),
    [[0,.169],[radius * .88,.169],[radius,height-.01],[radius*.97,height],[0,height]], 32);
}

function sprig(parent, x, y, z, size = .25) {
  const phase = R(0,tau);
  for (let j = 0; j < 5; j++) {
    leaf(x,y,z,size*R(.75,1.2),size*.57,phase+j*1.27,j%2 ? 0x78b829 : 0x398537,parent);
  }
}

// Consecutive cross-sections have their local Y and Z axes perpendicular to the path.
// Ends use a single point (zero radius), or extend into the sauce.
function sweep(parent, mat, n, rows, point, tint) {
  const pts = [], idx = [], uv = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i <= n; ++i) {
    const k = pts.length / 3;
    pts.push(...point(j, tau*i/n));
    uv.push(j/(rows-1),i/n);
    if (j && i < n) idx.push(k-n-1,k-n,k, k,k-n,k+1);
  }
  add(mat, geom(pts,idx,uv), tint, parent);
}

function pot(stone) {
  const black = stone ? 0x3c3c41 : 0x503331;
  lathe(iron, (x,y) => C(black).multiplyScalar(.55 + y*.8), [
    [0,.08],[.8,.08],[.88,0],[1.05,0],[1.12,.08],[1.47,.28],[1.68,.73],
    [1.7,.84],[1.66,.9],[1.55,.9],[1.51,.84],[1.43,.57],[0,.17]
  ], 28);
  lathe(stone ? iron : rim, stone ? 0x767379 : 0xde9849, [[1.68,.71],[1.693,.76]], 28);
  if (!stone) for (const sign of [-1,1]) {
    add(rim, new T.TorusGeometry(.3,.058,5,12).scale(1.13,1,1).rotateX(PI/2)
      .translate(sign*1.705,.77,0), 0xb46836, front);
  }
}

function chili(parent) {
  const path = [[-.23,0,.048],[-.16,.003,.073],[-.02,.01,.062],[.13,.051,.042],[.22,.125,0]];
  sweep(parent, glaze, 6, path.length, (j,a) => {
    const [x,y,r] = path[j];
    return [x,y+r*cos(a),r*sin(a)];
  }, (x,y,z) => C(0x8d140c).lerp(C(0xf03813), clamp(.4+5*y-abs(z))));
  branch(herb,0x735221,V(-.27,.03,0),V(-.215,0,0),.012,.057,5,parent);
}

function prawn(parent) {
  // Alternating ridges on the abdomen, then a pair of flattened tail fins.
  const shell = [[-.18,0],[.08,.115],[.55,.174],[1,.167],[1.1,.132],[1.31,.165],
    [1.64,.121],[1.88,.15],[2.19,.111],[2.39,.132],[2.68,.092],[2.92,.112],[3.22,.065],[3.42,.07],[3.63,0]];
  sweep(parent, crust, 7, shell.length, (j,a) => {
    const [t,r] = shell[j], d = .265 - r*sin(a);
    return [d*sin(t),r*cos(a),-d*cos(t)];
  }, (x,y,z) => {
    const t = Math.atan2(x,-z);
    const seam = t > 1 && [1.1,1.64,2.19,2.68].some(v => abs(t-v)<.03);
    return seam ? 0xffdb94 : C(0xb5260b).lerp(C(0xff7e20),clamp(.5+y*3));
  });
  for (const side of [-1,1]) {
    pebble(glaze,0x291308,.034,.091,-.265+side*.077,.03,.033,.029,0,0,parent);
    pebble(glaze,0xe73b0f,-.192,.012,.222+side*.044,.145,.039,.067,0,-.44+side*.44,parent);
    branch(food,0xe87d23,V(.002,.023,-.265),V(-.265,.055,-.263+side*.112),.014,.005,4,parent);
    branch(food,0xe87d23,V(-.265,.055,-.263+side*.112),V(-.4,.035,-.156+side*.14),.006,.002,3,parent);
  }
}

export function dryPotShrimp() {
  pot(false);
  sauce(0x621d0a,0xa13309,1.48,.79);
  around(12,1.15,(x,z,a,i) => {
    add(crust, new T.CylinderGeometry(.319,.304,.136,9), i%3 ? 0xf6ac3a : 0xd76a17,
      pose(front,x,.817,z,.19,-a,.22));
    chili(pose(front,x*.97,.991,z*.97,.17,-a+.45,.2));
    branch(herb,0x85a433,V(x*.55,.84,z*.55),V(x*1.24,.9,z*1.24),.046,.074,5,front);
  },.43);
  around(7,1.005,(x,z,a,i) => prawn(pose(front,x,1.026,z,.17,-a+i*.027,.14)));
  pebble(crust,0xbb4715,0,.867,0,.79,.26,.76);
  around(3,.431,(x,z,a) => prawn(pose(front,x,1.19,z,-.07,-a+.63,-.26)),.26);
  sprig(front,0,1.31,0,.35);
}

// Bevels keep the square tofu distinct from the more irregular glazed chicken.
function cut(parent, color, w, h, d, tofu = false) {
  const points = [], idx = [], uv = [];
  const bevel = tofu ? .88 : .57;
  const outline = [[1,-bevel],[1,bevel],[bevel,1],[-bevel,1],[-1,bevel],[-1,-bevel],[-bevel,-1],[bevel,-1]];
  const rings = [[-1,.77],[-.64,1],[bevel,1],[1,bevel]];
  for (const [j,[height,r]] of rings.entries()) {
    for (const [i,[x,z]] of outline.entries()) {
      const k = j*8+i, next = j*8+(i+1)%8;
      const s = r * (tofu ? 1 : R(.89,1.12));
      points.push(x*w*s,h*height,d*z*s);
      uv.push(x*.45+height*.08,z*.44+height*.26);
      if (j) idx.push(k-8,k,next, k-8,next,next-8);
    }
  }
  for (let k = 1; k < 7; k++) idx.push(0,k,k+1, 24,25+k,24+k);
  add(crust, geom(points,idx,uv), (x,y,z) => C(tofu ? 0xb44412 : 0x72240b)
    .lerp(C(color),clamp(.52+y/h*.42+noise(x*7,z*7)*.16)), parent);
}

function scallion(parent, x, y, z, size) {
  const local = pose(parent,x,y,z,R(-.33,.33),R(0,tau),R(-.33,.33));
  add(herb,new T.CylinderGeometry(size,size,size*2.8,6,1,true).rotateZ(PI/2),
    (a,b) => b<0 ? 0x33832b : 0x8bc93b,local);
  for (const sign of [-1,1]) {
    add(herb,new T.RingGeometry(size*.52,size,6).rotateY(sign*PI/2)
      .translate(sign*size*1.4,0,0),0xe5eda6,local);
  }
}

export function mapoTofu() {
  plate(0xffefd3,0x2a5369);
  sauce(0x8d1603,0xf74908,1.56,.254);
  for (const [n,r,h] of [[14,1.21,.382],[8,.747,.452],[3,.284,.488],[5,.413,.734]]) {
    around(n,r,(x,z,a,i) => {
      const local = pose(front,x,h,z,R(-.21,.21),-a+R(-.25,.25),R(-.26,.23));
      cut(local,i%3 ? 0xffe7ac : 0xffcd87,.225,.191,.226,true);
      for (let j=0; j<3; j++) {
        pebble(glaze,j%2 ? 0x642314 : 0xb03c0e,R(-.17,.17),.195,R(-.18,.18),.071,.044,.056,0,j,local);
      }
      if (i%3 || h>.6) scallion(local,.031,.223,-.027,.038);
      if (r>1) {
        pebble(glaze,0xe8520c,.19,.036,.223,.093,.032,.065,0,0,local);
        pebble(glaze,0x701908,.04,.195,.173,.028,.023,.031,0,0,local);
      }
    },r*3);
  }
  sprig(front,0,.936,0,.28);
}

export function kungPao() {
  plate(0xe4eee4,0x24694d);
  sauce(0x50210c,0xb74511,1.51,.214);
  for (const [n,r,h] of [[14,1.21,.354],[10,.796,.408],[5,.375,.415],[8,.598,.675],[3,.196,.765]]) {
    around(n,r,(x,z,a,i) => {
      const local = pose(front,x,h,z,R(-.25,.25),-a+R(-.42,.42),R(-.29,.28));
      cut(local,i%3 ? 0xec7e25 : 0xc3561a,.201,.171,.195);
      const nut = pose(local,.096,.191,.128,.23,a,.079);
      for (const s of [-1,1]) pebble(glaze,0xffb653,.056*s,0,0,.096,.063,.072,0,0,nut);
      if (i%4===0) chili(pose(local,0,.211,-.09,.23,.36,.15));
      if (i%4===2) scallion(local,0,.18,-.083,.074);
    },r*2);
  }
}

function pineapple(parent) {
  const prism = new T.CylinderGeometry(.286,.252,.263,3);
  add(crust,prism,(x,y,z) => C(0xf68a08).lerp(C(0xffed5d),clamp(.58+y*3-z*.47)),parent);
}

export function sweetSourPork() {
  plate(0xfffae8,0xbe7223);
  sauce(0x911604,0xf4420b,1.534,.237);
  for (const [n,r,h] of [[12,1.15,.397],[7,.632,.446],[1,0,.53],[7,.717,.761],[3,.284,.854]]) {
    around(n,r,(x,z,a,i) => {
      const local = pose(front,x,h,z,.24,-a+R(-.33,.33),R(-.28,.28));
      const fruit = i%4===1 || (n===3 && i===0);
      if (fruit) {
        pineapple(local);
      } else {
        const seed = R(0,5);
        pebble(crust,(u,v,w) => C(0x9b1c08).lerp(C(0xff6716),noise(u*8+seed,v*7+w*4)),
          0,0,0,.355,.314,.34,1,.8,local);
        for (let j=0; j<3; j++) {
          pebble(glaze,0xe13509,R(-.15,.15),.21,R(-.154,.154),.115,.082,.135,0,j,local);
        }
      }
      if (i%2===0) {
        const pepper = pose(local,.052,fruit ? .12 : .223,.18,.16,R(-.8,.8),.26);
        const color = i%6===2 ? 0xeb220c : 0x7eae20;
        const arc = new T.TorusGeometry(.21,.057,5,5,1.88);
        add(glaze,arc.rotateZ(.63).scale(1,.71,1.9),color,pepper);
      }
    },r*4);
  }
  sprig(front,.146,1.13,.128,.227);
}

function oval(scaleX,scaleZ) {
  const mat = front.clone().scale(V(scaleX,1,scaleZ));
  lathe(ceramic,0xe4efe8,[[0,.06],[1.02,.06],[1.06,0],[1.17,0],[1.24,.105],[1.68,.17],
    [1.96,.333],[1.96,.393],[1.865,.413],[1.58,.191],[1.36,.17],[0,.17]],32,mat);
  lathe(ceramic,0x195069,[[1.968,.338],[1.968,.395],[1.884,.418],[1.827,.392]],32,mat);
  lathe(glaze,0x7c3611,[[0,.175],[1.53,.18],[1.596,.221],[1.5,.232],[0,.232]],32,mat);
}

function fin(parent, length, width, tint) {
  const outline = [[0,0],[1,-.57],[.81,-.154],[.795,.131],[1.01,.55],[.26,.28]];
  const vertices = outline.flatMap(([x,z]) => [length*x,.096*x,width*z]);
  vertices.push(.52*length,.118,0,.52*length,-.026,0);
  const idx = [];
  for (let j=0; j<6; ++j) idx.push(6,(j+1)%6,j, 7,j,(j+1)%6);
  add(food,geom(vertices,idx),tint,parent);
  for (const a of [-.43,-.235,0,.235,.43]) {
    branch(food,0xaf824e,V(.135,.048,0),V(length*.852,.094,a*width),.014,.005,4,parent);
  }
}

export function steamedFish() {
  oval(1.14,.744);
  const body = pose(front,-.094,.249,0);
  const sections = [
    [-1.695,.134,0,0],[-1.605,.137,.085,.162],[-1.41,.202,.166,.29],
    [-1.149,.213,.23,.388],[-1.055,.222,.221,.406],[-.925,.228,.251,.449],
    [-.685,.236,.274,.484],[-.423,.248,.287,.511],[-.157,.24,.277,.486],
    [.134,.225,.249,.45],[.389,.211,.207,.365],[.628,.166,.178,.32],
    [.873,.134,.137,.243],[1.201,.109,.081,.134],[1.41,.139,0,0]
  ];
  sweep(body,crust,18,sections.length,(i,a) => {
    const [x,y,h,w] = sections[i];
    return [x,y+h*cos(a),w*sin(a)];
  }, (x,y,z) => {
    const spine = clamp(.59 - z*1.21);
    const skin = C(0xffefc7).lerp(C(0x5f6964),spine**1.8);
    return skin.multiplyScalar((abs(x+1.055)<.01 ? .59 : .88) + noise(23*x,25*z)*.32);
  });
  fin(pose(body,1.154,.109,0),.75,.94,0x806942);
  for (const sign of [-1,1]) {
    fin(pose(body,-.94,.198,.28*sign,-.039,-.73*sign),.577,.269,0xaca176);
    fin(pose(body,.33,.151,.26*sign,.011,-.33*sign),.43,.24,0x87734d);
  }
  for (let j=0;j<11;j++) {
    const t = j/11;
    const z = -.467+.244*t*t;
    branch(food,0x777351,V(-.79+t*1.53,.182,z),V(-.6+t*1.53,.246,z-.157),.046,.012,5,body);
  }
  pebble(food,0xffe4a4,-1.365,.377,.046,.112,.035,.111,1,0,body);
  pebble(glaze,0x251818,-1.361,.408,.046,.076,.028,.075,1,0,body);
  pebble(glaze,0xffffff,-1.331,.432,.068,.022,.014,.022,0,0,body);
  for (let j=0;j<5;j++) {
    const idx = j+6, [x,y,h,w] = sections[idx];
    const [nx,ny,nh,nw] = sections[idx+1];
    const mid = V(x,y+h,.005);
    branch(food,0xf8e1bf,V(x-.063,y+h*.63,-w*.748),mid,.021,.036,5,body);
    branch(food,0xffedca,mid,V(nx,ny+nh*.63,nw*.748),.036,.022,5,body);
  }
  for (let j=0;j<35;j++) {
    const x = R(-.74,.51), z = R(-.222,.23);
    const y = .536-.15*(x+.29)**2-.64*z*z+R(.006,.079);
    const local = pose(body,x,y,z,R(-.33,.33),R(-1.25,1.25),-.23*(x+.29));
    const color = [0x2a8c38,0xffdd74,0xe72e11,0x8bc82f][j%4];
    branch(herb,color,V(-.367,-.089,0),V(0,0,.014),.008,.02,4,local);
    branch(herb,color,V(0,0,.014),V(.341,-.036,.043),.02,.012,4,local);
  }
  for (const sign of [-1,1]) {
    sprig(front,-1.177,.237,sign*.602,.37);
    sprig(front,.89,.239,sign*.548,.298);
  }
}

export function bibimbap() {
  pot(true);
  lathe(crust,0xfff3d7,[[0,.64],[1.455,.68],[1.509,.841],[1.396,.895],[.59,.944],[0,.952]],24);
  // Each sector is a separate topping, with the yolk and gochujang in the middle.
  around(7,0,(x,z,a,i) => {
    const local = pose(front,0,0,0,0,-a);
    const tint = [0xe4621c,0x236631,0x8e4624,0xadca52,0x684337,0xffe697,0x31713e][i];
    pebble(crust,tint,.955,.919,0,.618,.146,.437,1,0,local);
    for (let j=0; j<15; j++) {
      const b = R(-.31,.31);
      const pile = pose(local,R(.812,1.171),1.075-1.085*b*b+R(-.015,.036),b,R(-.16,.16),-b+R(-.27,.27),R(-.134,.041));
      if (i===1) {
        leaf(-.234,0,0,.518,.197,.18,j%2 ? 0x3a9034 : tint,pile);
      } else if (i===2 || i===4) {
        pebble(crust,j%2 ? tint : i===2 ? 0xb76431 : 0x855a41,0,0,0,.226,.079,.092,0,0,pile);
      } else {
        const color = j%2 ? tint : [0xff9023,0,0,0xdfed89,0,0xfff3d7,0x76ad28][i];
        branch(food,color,V(-.327,0,.022),V(.322,-.019,-.018),.034,.046,4,pile);
        if (i===5) pebble(food,0xffbb2e,.29,0,0,.077,.046,.051,0,0,pile);
      }
    }
  },.12);
  pebble(glaze,0xab1d0a,.191,1.087,.202,.551,.134,.49,1,0,front);
  const egg = pose(front,-.062,1.146,-.045);
  around(8,.391,(x,z,a) => pebble(food,0xfff8df,x,0,z,R(.25,.363),.084,.26,0,-a,egg));
  pebble(food,0xfff8df,0,.022,0,.599,.103,.537,1,0,egg);
  pebble(glaze,0xff9b07,0,.085,0,.345,.235,.34,2,0,egg);
  around(32,.91,(x,z,a,j) => {
    const u = R(.87,1.15);
    pebble(food,j%2 ? 0xffe494 : 0x271e1c,x*u,1.115,z*u,.041,.017,.026,0,a*9,front);
  });
}

function fillet(parent) {
  // A chevron in each cross section makes the thin fat seams follow the cut.
  const pattern = [[0,.184],[.306,.161],[.418,.098],[.433,-.109],[.411,-.182],[.371,-.222],
    [-.37,-.222],[-.411,-.184],[-.408,.115],[-.313,.174]];
  const rows = [[-1.029,0],[-1.018,.86],[-.93,1]];
  for (let i=0;i<8;i++) {
    const x = -.87+.224*i;
    rows.push([x,1],[x+.037,1],[x+.135,1]);
  }
  rows.push([.946,.98],[1.002,.86],[1.014,0]);
  const shape = (x,k,z,y) => {
    const size = 1-.139*x-.136*x*x;
    return [x+k*.29*abs(z),y*k*size+.215*(size-1),z*k*(1-.158*x)];
  };
  sweep(parent,crust,10,rows.length,(j,t) => {
    const [z,y] = pattern[Math.round(t*10/tau)%10];
    return shape(...rows[j],z,y);
  }, (x,y,z) => {
    const u = x-.29*abs(z)/(1-.158*x);
    const seam = rows.some(([s],j) => j>=3 && j<27 && j%3===1 && abs(s-u)<.022);
    if (y<-.165) return 0x483e33;
    if (seam) return y>.119 ? 0xffc578 : 0xffdab2;
    return y>.135-.06*x ? C(0x8a2a0c).lerp(C(0xf08024),noise(x*6,z*5)) : 0xf98753;
  });
  for (let j=0;j<39;j++) {
    const x = R(-.903,.913), z = R(-.287,.273);
    const [u,v,w] = shape(x,1,z,.196-.072*abs(z));
    pebble(glaze,j%5 ? 0xffdd90 : 0x482417,u,v,w,.045,.016,.023,0,R(0,tau),parent);
  }
}

export function teriyakiSalmon() {
  plate(0x384347,0xb79256);
  sauce(0x5f230d,0xab4510,1.503,.226);
  fillet(pose(front,-.148,.443,.468,0,.014,.008));
  fillet(pose(front,.081,.507,-.305,.181,.2,-.055));
  for (const [x,z] of [[-.89,-.821],[-1.262,-.43],[-1.31,.019]]) {
    branch(herb,0xa7ca53,V(x+.305,.235,z+.037),V(x,.441,z),.075,.127,7,front);
    around(6,.151,(u,v,a,i) => {
      pebble(crust,i%2 ? 0x528423 : 0x277333,x+u,.484,z+v,.168,.163,.147,1,a,front);
    });
    pebble(crust,0x639131,x,.594,z,.194,.183,.182,1,0,front);
  }
  const lemon = pose(front,1.236,.361,.154,-.241,.58,-.401);
  lathe(food,0xffc129,[[0,-.101],[.397,-.101],[.403,.093],[.387,.11],[0,.11]],18,lemon);
  lathe(food,0xfff2b9,[[.388,.111],[.363,.122],[0,.122]],18,lemon);
  around(9,0,(x,z,a) => {
    add(glaze,new T.RingGeometry(.045,.338,4,1,a,.632).rotateX(-PI/2).translate(0,.126,0),0xffdb3e,lemon);
  });
  sprig(front,.8,.252,.981,.296);
  sprig(front,-.24,.746,-.27,.224);
}
