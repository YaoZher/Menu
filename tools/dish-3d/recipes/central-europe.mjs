import {
  T, C, R, tau, noise, frame, geom, add, lathe, pebble, leaf,
  glaze, herb, food, crust, iron, ceramic, plate
} from '../kitchen.mjs';

const { cos, sin, sqrt, abs } = Math;
const layout = frame(0, 0, 0, 0, .515);

function parsley(x, y, z, yaw, size = .21, pose = layout) {
  for (let i = -2; i <= 2; i++) {
    leaf(x, y, z, size * (1 - abs(i) * .11), size * .46, yaw + i * .67,
      i % 2 ? 0x38751d : 0x649d25, pose);
  }
}

function fleck(mat, tint, x, y, z, size, pose) {
  add(mat, new T.OctahedronGeometry(size).scale(1, .58, .71)
    .rotateY(R(0, tau)).translate(x, y, z), tint, pose);
}

function lingonberries(x, z, size) {
  pebble(glaze, 0x800c20, x, .219, z, .38 * size, .09, .333 * size, 1, .7, layout);
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4, d = sqrt(i / 24), r = R(.065, .108) * size;
    const u = x + .31 * d * cos(a) * size, v = z + .28 * d * sin(a) * size;
    const h = .253 + .16 * (1 - d * d) * size + R(-.035, .025);
    pebble(glaze, [0xbc0d27, 0x8e0b21, 0xe42217][i % 3], u, h, v, r, .94 * r, r, 0, a, layout);
    if (i % 3 === 0) fleck(glaze, 0xf97852, u - .27 * r, h + .86 * r, v, .024, layout);
  }
}

// Diamond scoring follows the changing circumference of the joint.
// The dark inner surface remains visible in the cuts between raised tiles.
function crackling(pose) {
  const profile = [
    [-.92, .14, .13], [-.8, .251, .302], [-.66, .337, .444],
    [-.49, .448, .595], [-.315, .544, .715], [-.133, .59, .79],
    [.047, .618, .823], [.224, .627, .806], [.401, .582, .739],
    [.551, .505, .627], [.672, .393, .473], [.766, .244, .296], [.815, .075, .093]
  ];
  const rows = profile.length - 1, steps = 24;
  function surface(i, j, lift = 0) {
    const k = Math.min(Math.floor(i), rows - 1), w = i - k;
    const [u, h, d] = profile[k].map((v, axis) => v + w * (profile[k + 1][axis] - v));
    const a = j * tau / steps + .05 * i;
    return [u, .82 - .133 * u + (h + lift) * cos(a), (d + lift) * sin(a)];
  }
  const pts = [], idx = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j < steps; j++) {
    pts.push(...surface(i, j));
    const u = i * steps + j, v = i * steps + (j + 1) % steps;
    if (i) idx.push(u - steps, v - steps, u, u, v - steps, v);
    if (j > 1 && i === 0) idx.push(0, j, j - 1);
    if (j > 1 && i === rows) idx.push(u - j, u - 1, u);
  }
  add(crust, geom(pts, idx), 0x64210c, pose);
  for (let i = 1; i < rows; i++) for (let j = i % 2; j < steps; j += 2) {
    const xyz = [], faces = [], high = R(.044, .083);
    for (const [s, t] of [[1, -.017], [.88, high * .53], [.66, high]]) {
      for (const [a, b] of [[s, 0], [0, -s], [-s, 0], [0, s]]) {
        xyz.push(...surface(i + a, j + b, t));
      }
    }
    xyz.push(...surface(i, j, high + .013));
    for (let k = 0; k < 4; k++) {
      const l = (k + 1) % 4;
      for (const o of [0, 4]) faces.push(o + k, o + l, o + k + 4, o + l, o + l + 4, o + k + 4);
      faces.push(k + 8, l + 8, 12);
    }
    const brown = C(0x8d300d).lerp(C(0xd66918), R(.06, .98));
    add(glaze, geom(xyz, faces), (x, y, z) =>
      brown.clone().multiplyScalar(.56 + noise(x * 18 + y * 6, z * 20)), pose);
  }
}

export function porkKnuckle() {
  plate(0xede2c6, 0x374d52);
  lathe(glaze, 0x8d3912, [[0, .162], [1.29, .163], [1.213, .18], [0, .207]], 24);
  const roast = frame(.304, 0, -.041, 0, -.315).premultiply(layout);
  crackling(roast);
  const bone = frame(-.792, .918, 0, 0, 0, 1.048).premultiply(roast);
  lathe(food, (x, y) => C(y > .33 ? 0xefd5ad : 0xba8153),
    [[0, 0], [.185, 0], [.118, .31], [.111, .525], [.14, .624], [.173, .698], [.142, .75], [0, .748]], 9, bone);
  for (const sign of [-1, 1]) {
    pebble(food, 0xffebc5, 0, .686, sign * .112, .171, .136, .142, 1, .4, bone);
  }

  // A tangle of crimped strips over a bed of sauerkraut.
  pebble(food, 0xe7bb6a, -.723, .334, .382, .642, .186, .478, 1, .325, layout);
  for (let i = 0; i < 31; i++) {
    const a = 2.4 * i, r = sqrt(i / 31), x = -.756 + .447 * r * cos(a), z = .4 + .343 * r * sin(a);
    const pose = frame(x, .352 + .194 * (1 - r * r), z, R(-.23, .24), R(0, tau)).premultiply(layout);
    const pts = [], idx = [], phase = R(0, tau);
    for (let j = 0; j <= 6; j++) {
      const u = (j - 3) * .08, h = .032 * cos(1.55 * j + phase), v = .046 * sin(j + phase);
      pts.push(u, h, v - .043, u, h + .028, v + .043);
      const k = j * 2;
      if (j) idx.push(k - 2, k - 1, k, k, k - 1, k + 1, k, k - 1, k - 2, k + 1, k - 1, k);
    }
    add(food, geom(pts, idx), [0xe6bd69, 0xffeda9, 0xf6db87][i % 3], pose);
  }
  for (let i = 0; i < 4; i++) {
    pebble(glaze, 0xd59819, -.221 + .125 * i, .245, 1.151, .134, .121, .142, 1, .2, layout);
  }
  parsley(-.762, .561, .375, .78, .29);
}

function lemon(pose) {
  for (const [radius, height, color] of [[.361, .152, 0xffb300], [.328, .157, 0xfff3bd]]) {
    add(food, new T.CylinderGeometry(radius, radius, height, 16), color, pose);
  }
  for (let i = 0; i < 9; i++) {
    add(glaze, new T.RingGeometry(.041, .294, 3, 1, i * tau / 9 + .032, tau / 9 - .064)
      .rotateX(-tau / 4).translate(0, .082, 0), i % 3 ? 0xffd535 : 0xffec56, pose);
  }
}

export function schnitzel() {
  plate(0xfff5df, 0x385d79);
  const cutlet = frame(-.238, .315, .011, 0, -.38).premultiply(layout);
  // A thin cutlet with a wavy rim and raised air pockets under the breading.
  function surface(a, r) {
    const radius = r * (1 + .13 * cos(3 * a + .7) + .065 * sin(7 * a) + .038 * cos(13 * a));
    const x = 1.228 * radius * cos(a), z = .853 * radius * sin(a);
    const h = .069 + .122 * noise(x * 3, z * 4) + .086 * r * sin(4 * a) + .038 * cos(8 * x + 3 * z);
    return [x, h, z];
  }
  const positions = [], indices = [], n = 40;
  for (let i = 0; i <= 11; i++) for (let j = 0; j < n; j++) {
    const [x, h, z] = surface(j * tau / n, Math.min(i / 9, i > 10 ? .955 : 1));
    const y = i === 11 ? -.131 + .04 * sin(j) : i === 10 ? -.035 : h;
    positions.push(x, y, z);
    const u = n * i + j, v = n * i + (j + 1) % n;
    if (i) indices.push(u - n, v - n, u, v - n, v, u);
    if (i === 11 && j > 1) indices.push(u - j, u - 1, u);
  }
  add(crust, geom(positions, indices), (x, y, z) => C(0xa6430a).lerp(C(0xffbb38),
    (y < .02 ? .12 : .34) + .61 * noise(x * 9, z * 9)), cutlet);
  for (let i = 0; i < 214; i++) {
    const [x, y, z] = surface(2.4 * i, .975 * sqrt(i / 214));
    fleck(crust, [0xfbaf36, 0xd17512, 0xb34e05, 0xffda68][i % 4], x, y + .012, z, R(.029, .075), cutlet);
  }
  for (const [x, z, r] of [[.039, -1.029, .312], [.643, -.878, .35], [1.093, -.431, .316]]) {
    pebble(food, 0xffd469, x, .393, z, r, r * .818, r * .93, 1, x, layout);
    for (let j = 0; j < 12; j++) {
      const a = j * 2.4, t = .73 * sqrt(j / 12);
      fleck(herb, 0x437a21, x + t * r * cos(a), .395 + .8 * r * sqrt(1 - t * t),
        z + t * .93 * r * sin(a), R(.032, .056), layout);
    }
  }
  lemon(frame(-.618, .248, .054, .26, .14, -.089).premultiply(cutlet));
  parsley(-.823, .498, -.476, 1.73, .283);
  lingonberries(1.056, .324, 1);
}

export function swedishMeatballs() {
  plate(0xfff7e3, 0x214d74);
  lathe(glaze, (x, y, z) => C(0x965528).lerp(C(0xdca568), noise(3 * x, 3 * z)),
    [[0, .163], [1.364, .165], [1.34, .21], [1.308, .251], [.79, .274], [0, .278]], 24);
  const balls = [
    [.027, -.47], [.51, -.727], [.973, -.493],
    [.168, .056], [.653, -.18], [1.092, .066],
    [.055, .607], [.617, .4], [.522, .915],
    [.56, -.383], [.461, .191]
  ];
  for (let i = 0; i < balls.length; i++) {
    const [x, z] = balls[i], r = R(.264, .308), y = i >= 9 ? .825 : R(.425, .478);
    const pose = frame(x, y, z, 0, i * 1.1).premultiply(layout);
    pebble(crust, (u, h, v) => C(0x542212).lerp(C(0xca6c28), noise(u * 8 + i, v * 10 + h * 3)),
      0, 0, 0, r, r, r * .933, 1, 0, pose);
    if (i % 3 !== 2) {
      // A thin glossy ribbon hugs each seared meatball.
      const pts = [], idx = [];
      for (let j = 0; j <= 7; j++) {
        const a = (j - 3) * .378;
        for (const s of [-1, 1]) {
          const u = s * .056 + .019 * sin(2 * a), d = sqrt((r + .01) ** 2 - u * u);
          pts.push(u, cos(a) * d, sin(a) * d * .933);
        }
        const k = j * 2;
        if (j) idx.push(k - 2, k, k - 1, k, k + 1, k - 1);
      }
      add(glaze, geom(pts, idx), 0xc88846, pose);
    }
    for (let j = 0; j < 4; j++) {
      const a = j * 2.4, d = R(.11, .175);
      fleck(food, j % 2 ? 0x542010 : 0xf4b25c, d * cos(a), sqrt(r * r - d * d) * .98,
        .933 * d * sin(a), .03, pose);
    }
  }
  const mash = frame(-.735, .243, -.073).premultiply(layout);
  lathe(food, 0xffdf85, [[0, 0], [.573, .015], [.604, .164], [.552, .29],
    [.436, .453], [.216, .592], [0, .635]], 18, mash);
  // A butter-yellow spiral follows the taper of the mash.
  for (let i = 0; i < 55; i++) {
    const t = i / 55, a = tau * 3.37 * t, d = .529 * sqrt(1 - t * t);
    pebble(food, i % 5 ? 0xffe8a6 : 0xffde8d, d * sin(a), .124 + .488 * t, d * cos(a),
      .181, .109, .114, 0, a, mash);
  }
  parsley(0, .714, 0, .82, .221, mash);
  for (let i = 0; i < 4; i++) {
    const pose = frame(-.891 + .232 * i, .303 + .046 * i, -.832 - .088 * i, .13, 0, -.23).premultiply(layout);
    for (const [r, h, c] of [[.255, .072, 0x2a621b], [.226, .079, 0xc6e380]]) {
      add(food, new T.CylinderGeometry(r, r, h, 10), c, pose);
    }
    for (let j = 0; j < 3; j++) {
      const a = j * tau / 3;
      fleck(glaze, 0xfff0ae, .083 * cos(a), .044, .083 * sin(a), .052, pose);
    }
  }
  lingonberries(-.585, .838, 1.09);
}

function stewChunk(mat, color, pose, w, h, d) {
  const xyz = [], idx = [];
  const corners = [[1, .61], [.67, 1], [-.65, 1], [-1, .69],
    [-1, -.64], [-.66, -1], [.59, -1], [1, -.69]];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) {
    const [x, z] = corners[j], scale = i === 0 || i === 3 ? .762 : 1;
    xyz.push(x * w * scale * R(.93, 1.07), [-1, -.63, .587, 1][i] * h * R(.91, 1.08),
      z * d * scale * R(.94, 1.06));
    const u = 8 * i + j, v = 8 * i + (j + 1) % 8;
    if (i) idx.push(u - 8, u, v - 8, v - 8, u, v);
    if (j > 1 && i === 0) idx.push(0, j - 1, j);
    if (j > 1 && i === 3) idx.push(24, u, u - 1);
  }
  add(mat, geom(xyz, idx), (x, y, z) => C(color).multiplyScalar(.72 + .6 * noise(x * 9, z * 12 + y)), pose);
}

export function goulash() {
  lathe(iron, 0x16474b, [[0, .056], [1.03, .056], [1.227, .092], [1.361, .213],
    [1.47, .444], [1.51, .851], [1.507, .952], [1.464, .955], [1.405, .782],
    [1.316, .362], [1.033, .184], [0, .181]], 24);
  lathe(ceramic, 0x112730, [[1.51, .884], [1.545, .93], [1.526, .988],
    [1.468, .99], [1.443, .935]], 24);
  lathe(ceramic, 0xefce87, [[1.505, .77], [1.512, .809]], 24);
  for (const s of [-1, 1]) {
    add(iron, new T.TorusGeometry(.325, .082, 5, 14).rotateX(tau / 4).scale(1.177, 1, 1.13)
      .rotateZ(.171 * s).translate(1.535 * s, .717, 0), 0x174349, layout);
  }
  lathe(glaze, (x, y, z) => C(0x8a1b09).lerp(C(0xe7430b), noise(x * 6, z * 4)),
    [[0, .53], [1.394, .54], [1.442, .88], [1.32, .877], [.923, .889],
      [.55, .921], [0, .951]], 24);
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4, r = 1.291 * sqrt(i / 34);
    const x = r * cos(a), z = r * sin(a), h = .997 - .093 * r * r;
    const pose = frame(x, h, z, R(-.51, .55), R(0, tau), R(-.46, .43)).premultiply(layout);
    if (i % 5 === 1) {
      add(glaze, new T.CylinderGeometry(.174, .172, .145, 9), 0xe6540a, pose);
      add(food, new T.CylinderGeometry(.092, .08, .148, 9), 0xff922b, pose);
    } else if (i % 5 === 2) {
      stewChunk(food, 0xffcd71, pose, .189, .166, .198);
    } else if (i % 5 === 3) {
      stewChunk(glaze, 0xc3240a, pose, .202, .061, .112);
    } else {
      stewChunk(crust, i % 3 ? 0x994423 : 0x803113, pose, .201, .167, .191);
    }
  }
  for (let i = 0; i < 57; i++) {
    const a = 2.4 * i, r = sqrt((i + 1) / 57) * 1.36;
    const radius = R(.028, .089);
    pebble(glaze, i % 5 ? 0xf07813 : 0xffbd50, r * cos(a), .924 - .024 * r * r,
      r * sin(a), radius, .016, radius * .82, 0, a, layout);
  }
  parsley(.036, 1.216, .014, .648, .344);
  parsley(.036, 1.205, .014, 3.475, .29);
  parsley(-.772, 1.048, -.137, 1.47, .17);
  parsley(.67, 1.079, .388, .78, .18);
}
