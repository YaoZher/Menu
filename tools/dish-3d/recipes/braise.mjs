import {
  T, V, C, R, tau, noise, frame, geom, add, lathe, pebble, branch,
  glaze, herb, ceramic, crust, plate
} from '../kitchen.mjs';

// Build each cut from irregular, bevelled horizontal rings. Potatoes have
// broad knife faces, the darker meat has a rippled edge and a streak of fat.
function chunk(x, y, z, w, h, d, yaw, potato) {
  const pose = frame(x, y, z, R(-.25,.25), yaw, R(-.23,.23));
  const rows = potato ? [[-.94,.64],[-.54,1],[.73,.93],[1,.71]]
    : [[-.94,.74],[-.55,.99],[.12,.94],[.67,1],[.98,.77]];
  const corners = [[-1,-.62],[-.72,-1],[.69,-1],[1,-.67],[1,.61],[.69,1],[-.63,1],[-1,.61]];
  const pts = [], indices = [], coords = [];
  const ox = R(0,4), bend = R(-.22,.22);
  const slant = potato ? .25*Math.cos(yaw*9) : .07;
  for (const [j,[level,scale]] of rows.entries()) {
    for (let i=0; i<=8; i++) {
      const [a,b] = corners[i%8];
      const jitter = noise(ox + a*3 + b, level*1.8);
      const k = scale * (.78 + .39*jitter);
      pts.push(w*(a*k + bend*level - slant*b),h*(level + .25*(jitter-.5)),
        d*b*k*(1 - slant*a + (potato ? .15 : .04)*b*level));
      coords.push(ox+i/4,level*.59);
      const l = j*9+i;
      if (j && i<8) indices.push(l-9,l,l+1, l-9,l+1,l-8);
    }
  }
  for (const [row,sign] of [[0,-1],[rows.length-1,1]]) {
    const centre = pts.length/3;
    pts.push(0, sign*h, 0);
    coords.push(.5,.5);
    for (let i=0; i<=8; i++) {
      const l = 3*(row*9+i);
      pts.push(...pts.slice(l,l+3));
      coords.push(.5+.43*pts[l]/w,.5+.43*pts[l+2]/d);
      if (i<8) indices.push(centre, centre+i+(sign>0?2:1), centre+i+(sign>0?1:2));
    }
  }
  const primary = potato ? 0xffb744 : 0x8b331a;
  const edge = potato ? 0xb35310 : 0x3e130d;
  add(crust, geom(pts,indices,coords), (u,v,t) => {
    const striation = noise(u*9+ox, v*13+t*5);
    return C(edge).lerp(C(primary),.26+.3*v/h+striation*.65);
  }, pose);
  if (!potato) {
    // Uneven ribbons of glaze where the sauce catches the light.
    for (let j=0; j<3; j++) {
      const a=R(-.55,.5), b=R(-.56,.56);
      pebble(glaze, j === 0 ? 0xc87a39 : 0x8a3518, w*a,h*.99,d*b,.09,.016,.026,0,-.28,pose);
    }
  }
  if (y>.65 || R(0,1)<.57) {
    const garnish = frame(w*.33*Math.cos(ox*6),h+.035,d*.16,.09,R(-1.7,1.7),.03).premultiply(pose);
    const tube = new T.CylinderGeometry(.038,.041,.185,6,1,true).rotateZ(1.57);
    add(herb,tube,(u,v) => C(v<0 ? 0x487128 : 0x96b935),garnish);
    for (const sign of [-1,1]) {
      add(herb,new T.RingGeometry(.018,.04,6).rotateY(sign*Math.PI/2).translate(sign*.0925,0,0),0xe8eba4,garnish);
    }
    if (ox<2.4) pebble(herb,0xc1cf59,-.064,.003,.112,.073,.025,.038,0,.83,garnish);
  }
}

export function potatoBeef() {
  plate(0xe6e6d7,0x183c59);
  lathe(ceramic,0x234564,[[1.813,.349],[1.785,.34]]);
  for (let i=0;i<16;i++) {
    const a=tau*(i+.5)/16;
    const pose=frame(0,0,0,0,a);
    for (const side of [-1,1]) {
      add(ceramic,new T.OctahedronGeometry(1).scale(.088,.012,.033)
        .rotateY(side*.24).translate(side*.086,.274,1.63),0x244962,pose);
    }
  }
  lathe(glaze,(x,y,z)=>C(0x571609).lerp(C(0xaa4219),noise(x*6,z*5)*.68),
    [[0,.172],[1.44,.168],[1.599,.247],[1.58,.255],[1.39,.244],[0,.236]]);
  const pieces = [
    [-1.06,.439,.18,.34,.25,.325,-.9,1],[-.72,.46,.873,.32,.275,.29,.38,0],
    [.014,.467,1.10,.43,.26,.295,-.39,1],[.84,.44,.81,.285,.28,.3,.45,0],
    [1.11,.47,.14,.286,.281,.37,-.27,0],[.942,.438,-.61,.272,.25,.33,-.467,1],
    [.27,.49,-1.04,.36,.29,.314,.03,0],[-.44,.435,-1.03,.32,.28,.29,-.01,1],
    [-1.02,.44,-.55,.28,.26,.35,-.16,0],
    [-.28,.44,.18,.39,.31,.49,.1,0],[.443,.423,-.05,.34,.24,.42,.2,1],
    [-.33,.443,-.57,.27,.26,.31,-.46,0],
    [-.445,.829,.362,.41,.232,.34,.053,1],[.34,.803,.44,.34,.26,.314,.38,0],
    [.58,.78,-.34,.32,.23,.298,-.31,1],[-.174,.83,-.42,.42,.28,.371,.038,0],
    [-.816,.803,-.28,.23,.21,.24,-.168,0],[.056,1.098,.004,.312,.20,.287,.36,0]
  ];
  for (const piece of pieces) chunk(...piece);
  for (let i=0;i<25;i++) {
    const a=R(0,tau), x=1.43*Math.cos(a), z=1.43*Math.sin(a);
    pebble(glaze,i%2 ? 0xc05618 : 0x8a2b0c,x,.252,z,.047,.014,.036);
  }
  branch(herb,0x659935,V(.025,1.30,-.09),V(-.205,1.37,-.19),.023,.034);
}
