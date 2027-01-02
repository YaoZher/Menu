import {
  T, C, R, tau, noise, frame, geom, add, lathe, pebble, leaf,
  glaze, food, crust, ceramic, plate
} from '../kitchen.mjs';

const { sin, cos, sqrt, hypot } = Math;

function basil(x, y, z, yaw, size, parent) {
  for (const [angle, len, tint] of [[-.99,.78,0x438d22],[.12,1,0x267229],[1.29,.65,0x6fad21]]) {
    leaf(x,y,z,size*len,size*len*.57,yaw+angle,tint,parent);
  }
}

function fleck(mat, color, x, y, z, w, h, d, yaw, parent) {
  add(mat,new T.OctahedronGeometry().scale(w,h,d).rotateY(yaw).translate(x,y,z),color,parent);
}

// The overlapping vegetable rounds lean against each other along each ring.
// Separate flesh and skin bands keep the stripes legible at card size.
export function ratatouille() {
  lathe(ceramic,0x1c5a5d,[[0,.022],[1.37,.022],[1.48,.056],[1.58,.36],
    [1.6,.44],[1.56,.48],[1.50,.46],[1.42,.17],[0,.13]],24);
  lathe(ceramic,0xeec182,[[1.588,.397],[1.61,.435],[1.57,.485],[1.512,.47]],24);
  for (const side of [-1,1]) {
    const handle = frame(0,0,0,0,-.51);
    add(ceramic,new T.TorusGeometry(.254,.068,5,12).rotateX(tau/4)
      .scale(1,1,1.26).translate(1.62*side,.38,0),0x1c5a5d,handle);
  }
  lathe(crust,0xbf3511,[[0,.15],[1.42,.15],[1.497,.41],[1.39,.422],[0,.44]],24);
  const produce = [
    [0x4b1b42,0xffd174], [0xdc270e,0xff4b1d],
    [0xfda310,0xffe25e], [0x31752c,0xb6d64c]
  ];
  for (const [radius,n,height] of [[1.11,32,.527],[.525,16,.574],[.104,4,.64]]) {
    for (let i=0; i<n; i++) {
      const a = tau*i/n + radius;
      const pose = frame(radius*sin(a),height+R(-.019,.019),radius*cos(a),0,a,-.92+R(-.09,.09));
      const kind = i%4, [skin,flesh] = produce[kind];
      const d = R(.319,.345);
      lathe(glaze,skin,[[0,-.054],[d*.935,-.054],[d,0],[d*.986,.064],[d*.808,.064]],9,pose);
      lathe(food,flesh,[[d*.808,.064],[0,.074]],9,pose);
      for (let j=0; j<2; j++) {
        const u = j*tau/2 + .22;
        fleck(food,kind===1 ? 0xffb434 : 0xffef9d,.171*cos(u),.071,.171*sin(u),.045,.012,.023,-u,pose);
      }
    }
  }
  for (let i=0; i<40; i++) {
    const a = 2.4*i, d = R(.53,1.27);
    fleck(food,i%3 ? 0x3c791b : 0xffedab,d*sin(a),.91-.091*d,d*cos(a),.052,.024,.026,a);
  }
  basil(.018,.967,.018,.83,.352);
  basil(-.029,.959,.035,-2.38,.294);
}

// A puffy, blistered cornicione surrounds the sauce. Small variations in the
// profile run continuously around the rim instead of using a perfect torus.
export function margheritaPizza() {
  plate(0xfbf2d5,0x2f6354);
  const dough = new T.LatheGeometry([[0,.165],[1.28,.165],[1.58,.252],
    [1.66,.314],[1.689,.439],[1.617,.556],[1.487,.598],[1.393,.513],
    [1.327,.395],[1.11,.349],[0,.323]].map(([x,y])=>new T.Vector2(x,y)),40);
  const p = dough.attributes.position;
  for (let i=0; i<p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (hypot(x,z)<1.33) continue;
    const scale = .982+.036*noise(x*3,z*3);
    p.setXYZ(i,x*scale,y+(y>.38 ? .132*(noise(x*5,z*5)-.46) : 0),z*scale);
  }
  add(crust,dough,(x,y,z)=>C(y<.36 ? 0x984411 : 0xad501a).lerp(C(0xffcc68),noise(6*x,7*z)));
  lathe(glaze,(x,y,z)=>C(0xad1e09).lerp(C(0xfb4110),noise(x*5,z*5)),
    [[0,.306],[1.35,.343],[1.37,.424],[1.22,.428],[.78,.416],[.3,.43],[0,.435]],32);
  for (let i=0; i<44; i++) {
    const a = tau*i/44;
    const x = 1.517*sin(a), z = 1.517*cos(a);
    const y = .578+.128*(noise(x*5,z*5)-.46);
    pebble(crust,i%4 ? 0x813714 : 0x502418,x,y,z,R(.049,.132),.04,R(.035,.08),0,a);
  }
  for (let i=0; i<59; i++) {
    const a = 2.4*i, r = sqrt(i/59)*1.243;
    pebble(glaze,i%3 ? 0xce1e0a : 0xf7460e,r*sin(a),.422,r*cos(a),.105,.055,.082,0,a);
  }
  for (let i=0; i<10; i++) {
    const a = i<7 ? tau*i/7 : tau*i/3+.29;
    const d = i<7 ? 1.02 : .427;
    const pose = frame(d*sin(a),.45,d*cos(a),0,a+R(-.47,.47));
    pebble(food,0xffefc8,0,0,0,.348,.076,.258,1,0,pose);
    pebble(food,0xfff6dc,-.214,0,.126,.174,.059,.141,0,.31,pose);
    for (let j=0; j<4; j++) {
      fleck(glaze,0xf4be66,R(-.179,.179),.06,R(-.136,.136),R(.02,.068),.022,.038,j,pose);
    }
    if (i%2===0) basil(-.29,.074,-.183,.594,.301,pose);
  }
  basil(.045,.522,.036,-2.01,.35);
}

// Keeping the curved skin separate from the two flat cuts makes it possible
// to see sliced potatoes and onion inside both portions of the omelette.
function omelettePart(start, span, segments, parent) {
  const edge = [[0,.161],[1.044,.161],[1.168,.205],[1.218,.298],
    [1.23,.581],[1.177,.691],[1.048,.769],[.791,.79],[.47,.81],[0,.815]];
  const shape = new T.LatheGeometry(edge.map(([x,y])=>new T.Vector2(x,y)),segments,start,span);
  add(crust,shape,(x,y,z)=>C(y<.66 ? 0xaa4912 : 0xc97012)
    .lerp(C(0xffde55),noise(7*x,5*z+4*y)),parent);
  for (const [theta,sign] of [[start,-1],[start+span,1]]) {
    const cut = frame(0,0,0,0,theta).premultiply(parent);
    const pos = [0,.48,.56,...edge.flatMap(([r,y])=>[0,y,r])], idx = [];
    for (let j=0; j<edge.length; j++) {
      const u = j+1, v = (j+1)%edge.length+1;
      if (sign<0) idx.push(0,u,v);
      else idx.push(0,v,u);
    }
    add(food,geom(pos,idx),0xf49a13,cut);
    for (let row=0; row<4; row++) {
      for (let j=0; j<4; j++) {
        const piece = new T.CylinderGeometry(1,1,.012,6)
          .rotateZ(tau/4).scale(1,R(.055,.088),R(.118,.163))
          .rotateX(R(-.29,.29)).translate(sign*.003,.271+row*.131,.161+j*.28+R(-.02,.02));
        add(food,j%3===0 ? 0xffdf80 : 0xffeda5,piece,cut);
      }
    }
  }
  for (let i=0; i<2*segments; i++) {
    const a = start+span*(i+.5)/(segments*2);
    const d = sqrt(R(.032,1))*1.04;
    const y = .818-.047*d*d;
    pebble(glaze,i%4 ? 0xe27d0f : 0x9c4116,d*sin(a),y-.024,d*cos(a),
      Math.min(.126,d*(a-start)+.01,d*(start+span-a)+.01),.036,R(.052,.134),0,a+.122,parent);
  }
}

export function tortillaEspanola() {
  plate(0xfff5dd,0xa6381a);
  const corner = -.57, wedge = 1.13;
  omelettePart(corner+wedge,tau-wedge,26,frame(0,0,-.172));
  omelettePart(corner,wedge,6,frame(-.073,.01,.233,0,-.122));
  for (let i=0; i<29; i++) {
    const a = .86+i*2.3%4.59, r = R(.271,1.01);
    fleck(food,0x3f711c,r*sin(a),.828-.047*r*r,r*cos(a)-.172,.049,.012,.025,a);
  }
  basil(.108,.828,-.41,.79,.357);
  for (const [x,z] of [[1.185,.682],[1.35,.365],[-1.245,.597]]) {
    pebble(glaze,0xea3410,x,.337,z,.188,.183,.177,1);
    basil(x,.501,z,.1,.109);
  }
  basil(1.24,.191,.69,-1.73,.383);
  basil(-1.19,.187,.64,-.73,.297);
}

// An inset top and bottom bevel on each stratum preserves the visible layers
// of roasted aubergine, potato, braised mince and baked bechamel.
function layer(base, depth, w, d, tint, pose) {
  const points = [], idx = [];
  const outline = [[-w+.078,-d],[w-.078,-d],[w,-d+.078],[w,d-.078],
    [w-.078,d],[-w+.078,d],[-w,d-.078],[-w,-d+.078]];
  for (const [y,s] of [[0,.97],[depth*.2,1],[depth*.84,1],[depth,.973]]) {
    for (const [x,z] of outline) points.push(x*s,base+y,z*s);
  }
  for (let i=0; i<8; i++) {
    for (let j=0; j<3; j++) {
      const a = 8*j+i, b = 8*j+(i+1)%8;
      idx.push(a,a+8,b,b,a+8,b+8);
    }
    if (i>0 && i<7) idx.push(0,i,i+1,24,i+25,i+24);
  }
  add(crust,geom(points,idx),tint,pose);
}

export function moussaka() {
  plate(0xfffaff,0x24529c);
  const pose = frame(-.048,.162,-.04,0,-.071);
  layer(0,.163,1.007,.746,0xffc05d,pose);
  for (let i=0; i<2; i++) {
    const y = .156+.291*i;
    layer(y,.132,1.034,.769,0x4e2937,pose);
    layer(y+.029,.069,1.043,.773,0xc7893d,pose);
    layer(y+.115,.184,1.019,.748,0xa6360d,pose);
    for (const sign of [-1,1]) {
      for (let j=0; j<13; j++) {
        pebble(crust,j%3 ? 0x873510 : 0xdc5017,(j-6)*.153,y+R(.17,.237),
          .74*sign,.129,.092,.073,0,0,pose);
      }
      for (let j=0; j<10; j++) {
        pebble(crust,j%3 ? 0xd0551a : 0x7c270d,1.005*sign,y+R(.17,.237),
          (j-4.5)*.142,.087,.093,.131,0,0,pose);
      }
    }
  }
  layer(.734,.24,1.045,.769,0xffebb5,pose);
  for (let i=0; i<9; i++) {
    const x = (i-4)*.217;
    for (let j=0; j<7; j++) {
      const z = (j-3)*.207;
      const color = [0xa84a12,0xe68920,0xf7ad36,0xffd06d][Math.floor(R(0,4))];
      pebble(crust,color,x,.974,z,.196,R(.067,.112),.181,0,R(0,tau),pose);
      if (j===6 && i%3===1) pebble(food,0xffe4a6,x,.829,.751,.11,.196,.068,0,0,pose);
    }
  }
  for (let i=0; i<20; i++) {
    fleck(glaze,0x995510,R(-.921,.921),1.037,R(-.7,.7),.054,.022,.043,i,pose);
  }
  basil(-.017,1.071,.062,.53,.392,pose);
  basil(-.027,1.066,.047,-2.84,.325,pose);
  for (const [x,z] of [[.775,1.052],[1.187,.831],[-1.223,-.617]]) {
    pebble(glaze,0xe5340d,x,.314,z,.16,.162,.16,1);
    basil(x,.45,z,1.71,.112);
    basil(x,.187,z,-.393,.369);
  }
}
