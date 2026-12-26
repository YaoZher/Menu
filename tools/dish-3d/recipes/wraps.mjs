import {
  T, C, R, tau, noise, frame, geom, add, lathe, pebble, food, glaze, herb,
  ceramic, crust, plate
} from '../kitchen.mjs';

const { sin, cos } = Math;

// The seam, inside curl and toasted blisters follow the same rolled pancake.
function pancake(pose, offset) {
  const rings = [[-1.07,0],[-1.07,.26],[-.96,.39],[-.6,.45],[.14,.496],[.67,.526],[.684,.48],[.06,.445]];
  const n = 15, pos = [], uv = [], idx = [];
  for (const [j,[z,radius]] of rings.entries()) {
    for (let i=0;i<=n;i++) {
      const a = tau*i/n;
      const rad = radius * (1 + .019*cos(3*a+offset));
      pos.push(rad*cos(a),rad*sin(a),z + (j>=5 ? .073*cos(2*a+offset) : 0));
      uv.push(i/n*3,j*.27);
      const k = j*(n+1)+i;
      if (i<n && j<rings.length-1) idx.push(k,k+1,k+n+1,k+n+1,k+1,k+n+2);
    }
  }
  add(crust,geom(pos,idx,uv),(x,y,z)=>C(0xffe9ad).lerp(C(0xca813e), .05+.29*noise(x*9,z*7)+.22*(.5-y)),pose);
  for(let i=0;i<42;i++) {
    const a=R(-.19,Math.PI+.1),z=R(-.91,.55),r=.443+z*.085+.018;
    const s=R(.02,.078);
    const g=new T.IcosahedronGeometry(1).scale(s,.016,s*R(.56,1.3))
      .rotateZ(a-Math.PI/2).translate(r*cos(a),r*sin(a),z);
    add(food,g,[0xcc873d,0xde9f5a,0xb96a2f,0xe3b471][i%4],pose);
  }
  const fold = new T.CylinderGeometry(.493,.453,.95,14,1,true,.62,.09)
    .rotateX(Math.PI/2).translate(0,0,-.045);
  add(food,fold,0xbf853d,pose);
}

// Pleated lettuce flares out beyond the cut end.
function lettuce(pose, start, arc, size) {
  const pts=[],idx=[];
  for(let i=0;i<=12;i++) {
    const a=start + arc*i/12;
    for(let j=0;j<3;j++) {
      const wave=i%2?.048:-.038;
      const r=[.29,.42,size][j] + wave*(j/2);
      const z=[.26,.63,.94][j]+(j===2 ? R(-.09,.12):0);
      pts.push(r*cos(a),r*sin(a),z);
      const k=i*3+j;
      if(i<12&&j<2) {
        idx.push(k,k+3,k+1,k+1,k+3,k+4,k,k+1,k+3,k+1,k+4,k+3);
      }
    }
  }
  add(herb,geom(pts,idx),(x,y,z)=>C(0x36651d).lerp(C(0xacca36),.86*z+.14*sin(19*x)),pose);
}

function wrap(x,z,yaw,offset) {
  const pose=frame(x,.676,z,-.13,yaw,-.06);
  pancake(pose,offset);
  lettuce(pose,.34,2.34,.578);
  lettuce(pose,2.36,1.93,.454);
  add(glaze,new T.CylinderGeometry(.434,.429,.11,13).rotateX(Math.PI/2).translate(0,0,.549),0x73291b,pose);
  for (const [dx,dy,t] of [[-.128,-.125,.1],[.18,-.047,-.15]]) {
    const base = frame(dx,dy,dx<0 ? .62 : .695,0,t,.34).premultiply(pose);
    const cut = new T.CylinderGeometry(.19,.223,.88,8).rotateX(Math.PI/2);
    add(crust,cut,(a,b,c)=>C(0xac4714).lerp(C(0xffb425),noise(a*13,b*16+c*12)),base);
    add(crust,new T.CircleGeometry(.136,7).translate(0,0,.445),0xffdd9c,base);
    for (let i=0; i<21; i++) {
      const a=tau*i/10.5;
      pebble(crust,i%3?0xea8320:0xc2590c,.175*cos(a),.175*sin(a),R(.15,.41),.064,.055,.066,0,a,base);
    }
    add(glaze,new T.TorusGeometry(.181,.025,4,9).translate(0,0,.307),0x853518,base);
  }
  for (const [u,v,tone,length,angle] of [
    [-.205,.158,0x86ba41,1.23,.11],[.094,.221,0xd7e481,1.17,-.14],[.212,.176,0xd8cc71,1.05,.04],
    [-.02,.279,0xe9efcc,1.16,-.11],[-.31,-.037,0x7aa334,1.09,.07]
  ]) {
    const local=frame(u,v,length/2,-.054,angle*.47,angle*3.9).premultiply(pose);
    const w=tone===0xe9efcc?.05:.109;
    add(food,new T.BoxGeometry(w,.107,length),tone,local);
    if (tone===0x86ba41 || tone===0x7aa334 || tone===0xd7e481)
      add(herb,new T.BoxGeometry(w,.022,length).translate(0,.052,0),0x206332,local);
  }
}

export function chickenWraps() {
  plate(0x233c3c,0xc48f4a);
  lathe(ceramic,0xae7540,[[1.805,.346],[1.78,.339]]);
  wrap(-.593,-.205,.06,1.3);
  wrap(.557,.034,-.055,.03);
  // Pickled radishes and toasted crumbs.
  for (const [x,z] of [[1.187,.38],[-1.297,.18],[-1.17,.49],[1.265,-.39]]) {
    const pose = frame(x,.206,z,0,R(0,6),-.12);
    add(food,new T.CylinderGeometry(.182,.167,.089,10),0xc7283c,pose);
    add(food,new T.CircleGeometry(.148,10).rotateX(-Math.PI/2).translate(0,.048,0),0xffdcca,pose);
  }
  for(let i=0;i<18;i++) {
    const a=R(0,tau);
    pebble(food,i%2?0xd28431:0xe9a748,cos(a)*1.4,.17,sin(a)*1.4,.036,.024,.031);
  }
}
