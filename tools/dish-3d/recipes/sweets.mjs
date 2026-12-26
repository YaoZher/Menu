import {
  T, V, C, R, noise, clamp, tau, frame, geom, add, branch, pebble,
  food, glaze, ceramic, herb, crust, plate, bowl, leaf
} from '../kitchen.mjs';

const { sin, cos, pow, sqrt, hypot, abs, PI } = Math;
const facing = Math.atan2(3.28, 5.77);
const local = (f, ...args) => f.clone().multiply(frame(...args));

// A small UV grid, also used for the carved petals and the glazed fish.
function surface(parent, material, color, nx, ny, sample, flip = false) {
  const p = [], uv = [], indices = [];
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / ny;
      p.push(...sample(u, v, i, j));
      uv.push(u, v);
      if (i < nx && j < ny) {
        const a = i + j * (nx + 1), b = a + nx + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  add(material, geom(p, flip ? indices.reverse() : indices, uv), color, parent);
}

// Each band has its own tint, preserving individual layers of pastry and glaze.
function rings(f, material, n, bands, radius = (x) => x) {
  for (let i = 1; i < bands.length; i++) {
    const [r0, h0] = bands[i - 1], [r1, h1, tint] = bands[i];
    surface(f, material, tint, n, 1, (u, v, ix) => {
      const r = radius(v ? r1 : r0, ix, i - 1 + v);
      return [r * cos(tau * u), v ? h1 : h0, -r * sin(tau * u)];
    });
  }
}

function stroke(parent, material, tint, points, radius, sides = 5) {
  let previous;
  for (const pos of points) {
    const p = V(...pos).applyMatrix4(parent);
    if (previous) branch(material, tint, previous, p, radius, radius, sides);
    previous = p;
  }
}

function tart(f, drizzled) {
  const toast = (x, y, z) => C(0xf69929).lerp(C(0x882e0c), clamp(1.7 * noise(x * 13, z * 13) - .39));
  rings(f, crust, 24, [
    [0, 0], [.396, 0, 0x95521c], [.446, .052, 0xae541c], [.484, .128, 0xea983e],
    [.506, .144, 0xfcc16c], [.49, .16, 0xaa491c], [.536, .221, 0xef963d],
    [.557, .233, 0xffc562], [.538, .246, 0x904212], [.578, .318, toast],
    [.602, .331, 0xffce7c], [.577, .347, 0x962e0c], [.618, .393, 0xf59b3f],
    [.609, .428, toast], [.567, .452, 0xffc361], [.527, .448, toast], [.49, .391, 0xa7430e]
  ], (radius, i, j) => radius * (1 + (i % 2 ? .013 : -.021) + .013 * sin(j * .8 + i * PI / 4)));
  // Soft golden custard and irregular caramelized islands.
  const height = (x, z) => .442 - .164 * (x * x + z * z);
  rings(f, glaze, 18, [
    [.523, .388], [.467, .406, 0xe38420], [.336, .423, 0xffbc22],
    [.19, .436, 0xffd24e], [0, .442, 0xffd657]
  ]);
  for (let i = 0; i < 12; i++) {
    const a = tau * i / 12 + R(-.15, .15), d = i % 3 ? R(.26, .39) : R(.09, .21);
    const x = d * cos(a), z = d * sin(a), w = R(.031, .098), k = R(.57, 1.02);
    const points = [x, height(x, z) + .007, z], faces = [];
    for (let j = 0; j < 7; j++) {
      const r = w * R(.68, 1.34), t = tau * j / 7;
      const xx = x + k * r * cos(t), zz = z - r * sin(t);
      points.push(xx, height(xx, zz) + .002, zz);
      faces.push(0, j + 1, (j + 1) % 7 + 1);
    }
    add(glaze, geom(points, faces), (xx, y, zz) =>
      C(i % 3 ? 0x752609 : 0xa23309).lerp(C(0xe87b09), clamp(.87 * hypot(xx - x, zz - z) / w)), f);
  }
  if (drizzled) {
    // A ribbon of dark vinegar, wider where the pour slows down.
    const path = t => [.301 * sin(5 * t * PI - .69), .612 * (t - .51)];
    surface(f, glaze, 0x661a10, 48, 1, (u, v) => {
      const [x, z] = path(u), [x1, z1] = path(u + .001);
      const r = (2 * v - 1) * (.006 + .023 * (1 - u)) / hypot(x1 - x, z1 - z);
      const xx = x + (z1 - z) * r, zz = z - (x1 - x) * r;
      return [xx, height(xx, zz) + .012, zz];
    });
    for (const u of [0, .144, .346]) {
      const [x, z] = path(u);
      pebble(glaze, 0x64150f, x, height(x, z) + .011, z, .04, .009, .033, 0, .12, f);
    }
  }
}

export function vinegarTarts() {
  plate(0xf8f2d7, 0x346997);
  const tray = frame(0, .163, 0, 0, facing - .155);
  tart(local(tray, -.63, 0, -.621, 0, .7), false);
  tart(local(tray, .645, 0, -.57, 0, 1.8), false);
  tart(local(tray, -.61, 0, .65, 0, .24), true);
  const dip = local(tray, .655, 0, .694);
  rings(dip, ceramic, 14, [
    [0, 0], [.299, 0, 0x467297], [.342, .054, 0x335177], [.418, .161, 0xf8f0cf],
    [.456, .233, 0x2e6385], [.493, .311, 0xfff1de], [.5, .326, 0x436ba1],
    [.481, .347, 0xd19f45], [.452, .344, 0xfff5e9], [.364, .117, 0xffedd5], [0, .101, 0xdac7aa]
  ]);
  rings(dip, glaze, 14, [[.428, .283], [.372, .257, 0x7b1d13], [0, .257, 0x39111a]]);
  for (let i = 0; i < 4; i++) {
    const a = i * .207;
    pebble(glaze, 0xf2ac76, -.314 * cos(a), .258, -.314 * sin(a), .012, .007, .04, 0, -a, dip);
  }
  for (let i = 0; i < 30; i++) {
    const a = R(0, tau), d = R(1.297, 1.417);
    pebble(food, i % 2 ? 0xe69834 : 0xb05219, cos(a) * d, .006, sin(a) * d,
      R(.016, .054), .023, .025, 0, R(0, tau), tray);
  }
  stroke(tray, herb, 0x426729, [[.019, .003, .218],[-.04, .077, -.033]], .019);
  for (let i = 0; i < 5; i++) {
    leaf(-.04, .079, -.033, .366, .176, -1.42 + 1.26 * i, [0x628e31, 0x457331, 0x84a846, 0x49612c, 0x567b27][i], tray);
  }
}

function kiwiSlice(f) {
  const lime = (x, y, z) => C(0xcae352).lerp(C(0x7aad22), clamp(.55 + .55 * sin(7 * x - 12 * z)));
  rings(f, crust, 18, [
    [0,-.07], [.354, -.07, 0x739d28], [.379, -.04, 0x6b8a1d], [.379, .042, 0x8daf2a],
    [.348, .074, 0xb9d537], [.267, .079, lime], [.172, .082, 0xb7df49],
    [.097, .084, 0xe9f298], [0, .086, 0xfffbc8]
  ]);
  for (let i = 0; i < 13; i++) {
    const a = tau * i / 13, d = R(.138, .195);
    const seed = new T.OctahedronGeometry(1).scale(.032, .014, .02)
      .translate(d, .083, 0).rotateY(a);
    add(food, seed, 0x26190c, f);
    const rib = new T.OctahedronGeometry(1).scale(.095, .008, .018)
      .translate(.19, .081, 0).rotateY(a + .221);
    add(glaze, rib, 0xe0ec6c, f);
  }
}

export function kiwiRice() {
  bowl(0xe6eff1, 0x207568);
  const base = frame(0, 0, 0, 0, facing);
  const mound = (x, z) => 1.032 - .146 * (x * x + z * z) + .074 * noise(4 * x, 4 * z);
  const kiwi = (x, y, z) => C(0xd4cc94).lerp(C(0x6e8632), clamp(1.8 * noise(x * 3.5, z * 4) - .35));
  surface(base, food, kiwi, 26, 8, (u, v) => {
    const d = 1.557 * (1 - v), x = d * cos(tau * u), z = -d * sin(tau * u);
    return [x, mound(x, z), z];
  });
  // Distinct piles of loose rice, diced fruit and fan-cut slices.
  for (let i = 0; i < 318; i++) {
    const a = R(0, tau), d = sqrt(R(0, 1)) * 1.466;
    const x = d * cos(a), z = d * sin(a), y = mound(x, z);
    const grain = new T.OctahedronGeometry(1).scale(R(.085, .142), .055, .054)
      .rotateZ(R(-.52, .52)).rotateY(R(0, tau)).translate(x, y + .033, z);
    if (x > .187 && x < .967 && z > -.29 && z < .295) continue;
    add(food, grain, C(0xfffce3).lerp(C(0xadc764), clamp(1.68 * noise(x * 3.5, z * 4) - R(.13, 1.08))), base);
  }
  for (let i = 0; i < 21; i++) {
    const a = tau * i / 21, d = i % 2 ? R(.46, .75) : R(.97, 1.295);
    const x = d * cos(a), z = d * sin(a);
    if (x > .12 && z > -.56 && z < .34) continue;
    const f = local(base, x, mound(x, z) + .039, z, R(-.39, .39), a, R(-.25, .25));
    const g = new T.IcosahedronGeometry(1, 0), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      p.setXYZ(j, p.getX(j) * .198, Math.min(.59, p.getY(j)) * .18, p.getZ(j) * .215);
    }
    add(glaze, g, (x, y) => C(i % 2 ? 0x97b827 : 0x6d922a).lerp(C(0xdbec53), clamp(y * 4)), f);
    for (const t of [0, 1, 2]) {
      const seed = new T.OctahedronGeometry(1).scale(.03, .016, .018)
        .rotateY(R(0, PI)).translate(-.045 + t * .051, .108, R(-.05, .05));
      add(food, seed, 0x31210e, f);
    }
  }
  kiwiSlice(local(base, -.591, 1.038, -.766, -.095, -.37, .15));
  kiwiSlice(local(base, -.932, 1.116, -.151, .24, .236, .38));
  kiwiSlice(local(base, -.761, 1.133, .518, .31, .15, .36));
  // Spoon with a concave scoop and tapered handle.
  const scoop = local(base, .527, 1.152, .072, .15, .26, .048);
  rings(scoop.clone().scale(V(1.33, 1, .93)), ceramic, 12, [
    [0, -.117], [.222, -.072, 0x1d292d], [.326, .038, 0x293539], [.319, .057, 0x586269],
    [.202, -.039, 0x213236], [0, -.082, 0x152327]
  ]);
  const h = new T.BoxGeometry(.823, .067, .16, 4, 1, 1), p = h.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setXYZ(i, x + .799, p.getY(i) + .072 + x * .085, p.getZ(i) * (1 + .69 * x));
  }
  add(ceramic, h, 0x23353b, scoop);
  pebble(ceramic, 0x31474c, 1.201, .106, 0, .088, .038, .109, 0, 0, scoop);
}

// The two sides of each carved sweet potato petal taper to a knife-thin lip.
function camellia(f, bud = false) {
  const core = new T.IcosahedronGeometry(1, 1).scale(.72, .385, .72).translate(0, .16, 0);
  add(crust, core, 0xe87918, f);
  const levels = bud ? [[5, .756, .837, .17, .55]] : [
    [4, 1.288, .513, .684, .55],
    [5, 1.082, .788, -.017, .71],
    [5, .696, .91, .713, .662],
    [5, .436, 1.019, .043, .63],
    [4, .223, 1.07, .793, .732]
  ];
  levels.forEach(([count, radius, height, start, coverage], ring) => {
    for (let j = 0; j < count; j++) {
      const center = start + tau * j / count + R(-.066, .066);
      const rise = height + R(-.033, .033);
      const shape = (u, v, back) => {
        const w = u * 2 - 1, edge = w * w;
        const width = coverage * tau / count * (.54 + .46 * sin(2.49 * v));
        const a = center + width * w + (.29 + ring * .109) * (v - 1);
        const taper = ring ? edge * .259 : abs(w) * .442;
        const d = radius * (.16 + .84 * v) * (1 - taper * pow(v, 2)) +
          (.108 + .016 * ring) * sin(v * PI) - .094 * w * v * Math.min(1, 1.92 * radius) + .037 * back * (1 - .7 * v);
        const y = .075 + v * (rise - .075) - .105 * edge * v + .06 * w * v +
          .119 * sin(v * PI) - .027 * sin(PI * u) * v - back * (.067 - v * .047);
        return [d * cos(a), y, -d * sin(a)];
      };
      const tone = (x, y, z) => C(ring > 2 ? 0xe57812 : 0xe67d15)
        .lerp(C(ring < 2 ? 0xffdf84 : 0xffd360), clamp((y / rise - .34) * 1.38))
        .multiplyScalar(.88 + .21 * noise(x * 9, z * 9));
      const width = bud ? 4 : 6;
      surface(f, crust, tone, width, 4, (u, v) => shape(u, v, 0), true);
      surface(f, crust, ring < 2 ? 0xf7a233 : 0xe48016, width, 4, (u, v) => shape(u, v, 1));
      surface(f, food, 0xffe49c, width, 1, (u, v) => shape(u, 1, v), true);
      for (const side of [0, 1]) {
        surface(f, food, 0xffcc68, 4, 1, (u, v) => shape(side, u, v), side === 0);
      }
    }
  });
  const center = new T.IcosahedronGeometry(1, 1).scale(.127, .2, .126).translate(0, .847, 0);
  add(crust, center, 0xee8b16, f);
}

function camelliaLeaf(f, length, width) {
  const shape = (u, v) => {
    const w = 2 * v - 1, t = pow(sin(PI * u), .75);
    return [length * u, .178 * t + .058 * u - .112 * abs(w) * t, width * w * t];
  };
  const veins = (x, y, z) => C(0x173518).lerp(C(0x638032), clamp(.58 * x / length + (z < 0 ? .21 : -.08)));
  surface(f, herb, veins, 8, 2, shape, true);
  surface(f, herb, 0x376126, 8, 2, shape);
  surface(f, herb, 0xaebc5e, 7, 1, (u, v) => {
    const [x, y, z] = shape(u, .473 + v * .054);
    return [x, y + .01, z];
  }, true);
  for (const v of [0, 1]) {
    for (const x0 of [.18, .36, .54, .72]) {
      surface(f, herb, 0x799044, 2, 1, (u, w) => {
        const [x, y, z] = shape(x0 + .157 * u + w * .012, .5 + (v - .5) * .878 * u);
        return [x, y + .008, z];
      }, true);
    }
  }
}

export function sweetPotatoRose() {
  const f = frame(.206, .421, -.063, .442, facing);
  const branchColor = 0x425924;
  stroke(f, herb, branchColor, [[-1.97, -.196, .658], [-1.22, -.123, .448], [-.38, -.022, .11], [0, 0, 0]], .066);
  stroke(f, herb, branchColor, [[-1.73, -.153, .574], [-1.59, -.086, .863], [-1.337, .022, 1.066]], .043);
  for (const [x, z, yaw, length, width] of [
    [-.86, .297, 2.96, 1.193, .373], [-.79, .248, 2.415, 1.457, .42],
    [-.71, .236, 1.851, 1.617, .398], [-.14, .027, .84, 1.627, .414],
    [-.175, .058, -.506, 1.792, .397], [-.554, .154, -1.679, 1.323, .398],
    [-1.582, .766, -1.497, .548, .197]
  ]) camelliaLeaf(local(f, x, -.067, z, .063, yaw, .173), length, width);
  camellia(f);
  const bud = local(f, -1.337, .019, 1.066, -.183, .545, -.11).scale(V(.385, .447, .385));
  camellia(bud, true);
}

// A flash of hard sugar and sesame seeds follow the surface of each hawthorn.
function candiedFruit(f, size, color) {
  const pose = f.clone().scale(V(size, size, size));
  add(glaze, new T.IcosahedronGeometry(1, 1), (x, y, z) => C(color)
    .multiplyScalar(.73 + .38 * y + .23 * noise(x * 3, z * 3)), pose);
  for (let i = 0; i < 6; i++) {
    const a = i * tau / 6, radius = R(.24, .89);
    const p = V(radius * cos(a), sqrt(1 - radius * radius), radius * sin(a));
    const g = new T.OctahedronGeometry(1).scale(.048, .055, i % 3 ? .097 : .158)
      .applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), p)).translate(...p.multiplyScalar(.96).toArray());
    add(glaze, g, i % 3 ? 0xffc67c : 0xffedcf, pose);
  }
  pebble(glaze, 0xffc9a4, -.472, .797, .287, .144, .055, .104, 0, -.51, pose);
}

function glazedFish(f) {
  // The fish lies on its flank, with a dark back and a golden belly.
  const profile = [
    [-1.031,.047,.052],[-.915,.151,.115],[-.773,.244,.186],[-.56,.337,.237],
    [-.404,.395,.257],[-.212,.41,.262],[.04,.381,.246],[.323,.286,.189],
    [.56,.164,.119],[.731,.087,.078],[.839,.075,.067]
  ];
  const coords = (a, j) => {
    const [z, w, h] = profile[j];
    return [w * cos(a) - .057 * sin((z + 1) * 2.9), h * sin(a), z];
  };
  surface(f, crust, (x, y, z) => C(0xffb425).lerp(C(0x4e200b), clamp(1.85 * x + .35 + .72 * (noise(9 * x, 12 * z) - .5)))
    .multiplyScalar(.76 + .38 * noise(x * 23, z * 18) + .68 * y), 12, profile.length - 1, (u, v, i, j) => coords(u * tau, j));
  for (let j = 4; j < 9; j++) {
    for (let i = 0; i < 7; i++) {
      const a = i * .384 + .374 + (j % 2) * .144;
      const [x, y, z] = coords(a, j);
      const marker = new T.OctahedronGeometry(1).scale(.047, .016, .073)
        .rotateZ(a - PI / 2).translate(x, y, z);
      add(glaze, marker, [0xf4ab34, 0xa34e0e, 0xffda68, 0xe88011][(i + j) % 4], f);
    }
  }
  // Forked tail fins.
  for (const side of [-1, 1]) {
    const fin = (u, v) => [side * (.069 + .302 * v) * u, .01 * sin(5 * u) + .072 * v, .751 + v * (.21 + .207 * u)];
    surface(f, crust, 0xa54b10, 5, 2, fin, side === 1);
    surface(f, glaze, 0xc86d17, 5, 2, fin, side === -1);
    for (const t of [.31,.61,.93]) stroke(f, glaze, 0xe48b19, [fin(t, .02), fin(t, .96)], .014, 4);
  }
  const gill = [V(-.31, .116, -.597), V(-.216, .222, -.516), V(-.059, .246, -.468),
    V(.109, .222, -.505), V(.197, .157, -.611)];
  stroke(f, glaze, 0x75320e, gill.map(v => v.toArray()), .021);
  pebble(glaze, 0x67260e, .008, .198, -.746, .123, .038, .13, 1, 0, f);
  pebble(food, 0xffde7e, .008, .219, -.746, .10, .044, .107, 1, 0, f);
  pebble(glaze, 0x211726, .006, .252, -.753, .065, .027, .067, 1, 0, f);
  pebble(glaze, 0xfff4bf, -.016, .279, -.726, .021, .013, .024, 0, 0, f);
  const fin = (u, v) => [.243 + v * (.319 - .164 * u), .037 + .072 * u, -.361 + .525 * v + u * .269];
  surface(f, crust, 0xaa4411, 5, 2, fin);
  surface(f, glaze, 0xc87518, 5, 2, fin, true);
  for (const t of [.05,.35,.65,.94]) stroke(f, glaze, 0xe3912a, [fin(t, .165), fin(t, .958)], .015, 4);
  const sideFin = (u, v) => [-.072 + v * (.097 + .164 * u), .237 + .109 * v, -.361 + .389 * v + u * .137];
  surface(f, crust, 0xc06112, 4, 2, sideFin);
  surface(f, glaze, 0xe08c1f, 4, 2, sideFin, true);
}

export function candiedSkewers() {
  plate(0x293d4b, 0xd2a161);
  const tray = frame(0, .423, 0, 0, facing - .555);
  const fish = local(tray, .584, .007, 0, 0, -.083);
  const ruby = local(tray, -.198, -.018, -.044, 0, .02);
  const plum = local(tray, -.876, .046, .054, 0, .088);
  for (const [f, start, end] of [[fish, -1.506, 1.727], [ruby, -1.583, 1.745], [plum, -1.344, 1.472]]) {
    branch(crust, 0xffcf82, V(0, 0, start), V(0, 0, end), .022, .036, 6, f);
  }
  glazedFish(fish);
  candiedFruit(local(fish, 0, 0, -1.181), .206, 0xd82310);
  candiedFruit(local(fish, 0, 0, 1.16), .14, 0xb52a09);
  for (let i = 0; i < 5; i++) {
    candiedFruit(local(ruby, 0, 0, -1.211 + i * .5, 0, R(0, PI)), .258,
      [0xc01b19, 0xe12012, 0xb60d18, 0xd31921, 0xc4210b][i]);
  }
  candiedFruit(local(plum, 0, .032, -.822), .359, 0x441224);
  candiedFruit(local(plum, 0, .032, -.116), .354, 0x671329);
  candiedFruit(local(plum, 0, 0, .523), .314, 0x961525);
  for (let i = 0; i < 30; i++) {
    const x = R(-1.295, 1.295), z = R(-.571, .861);
    if (hypot(x, z) > 1.44) continue;
    pebble(glaze, i % 3 ? 0xffdf86 : 0xefa127, x, -.257, z, .018, .012, .038, 0, R(-PI, PI), tray);
  }
}
