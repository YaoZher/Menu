import {
  T, V, C, R, noise, clamp, tau, frame, geom, add, lathe, pebble,
  food, herb, glaze, rim, iron, ceramic, crust, bowl, leaf
} from '../kitchen.mjs';

const { sin, cos, PI, hypot } = Math;
// Local +Z faces the default camera. All garnishes remain volumetric from the reverse side.
const facing = frame(0, 0, 0, 0, .517);
const at = (x, y, z, yaw = 0, pitch = 0, roll = 0) =>
  facing.clone().multiply(frame(x, y, z, pitch, yaw, roll));
const ring = (profile, n) => new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), n);
const chip = (mat, col, x, y, z, w, h, d, yaw = 0, parent = facing) =>
  pebble(mat, col, x, y, z, w, h, d, 0, yaw, parent);

// Variable cross-section sweep. Transport a frame along the path, including through tight curls.
function sweep(mat, tint, path, sides = 6, parent = facing) {
  const pts = [], uv = [], idx = [];
  let normal = V(0, 1, 0);
  for (let i = 0; i < path.length; i++) {
    const [x, y, z, radius] = path[i];
    const next = V(...path[Math.min(i + 1, path.length - 1)]);
    const dir = next.sub(V(...path[Math.max(i - 1, 0)])).normalize();
    if (Math.abs(normal.dot(dir)) > .98) normal = V(1, 0, 0);
    const across = normal.clone().cross(dir).normalize();
    normal = dir.clone().cross(across);
    for (let j = 0; j < sides; j++) {
      const a = tau * j / sides;
      pts.push(...V(x, y, z).addScaledVector(across, radius * cos(a))
        .addScaledVector(normal, radius * sin(a)).toArray());
      uv.push(i / (path.length - 1), j * .5 / sides);
      const p = i * sides + j, q = i * sides + (j + 1) % sides;
      if (i) idx.push(p - sides, q - sides, p, p, q - sides, q);
    }
    for (let j = 1; j < sides - 1; j++) {
      const k = sides * i;
      if (i === 0) idx.push(0, j + 1, j);
      if (i === path.length - 1) idx.push(k, k + j, k + j + 1);
    }
  }
  add(mat, geom(pts, idx, uv), tint, parent);
}

function chilli(x, y, z, yaw, size = 1) {
  const f = at(x, y, z, yaw, .07, .08).scale(V(size, size, size));
  sweep(glaze, (u, v) => C(v > .02 ? 0xea2a11 : 0x9b1408), [
    [-.32, 0, 0, .059], [-.23, 0, .05, .092], [-.07, .02, .07, .076],
    [.13, .01, .03, .056], [.25, .05, -.05, .034], [.31, .08, -.11, .006]
  ], 6, f);
  sweep(herb, 0x715122, [[-.42, .034, -.02, .017], [-.32, .01, 0, .055]], 5, f);
}

function shiitake(x, y, z, yaw, radius) {
  const f = at(x, y, z, yaw, .21, .1).scale(V(radius, radius, radius));
  add(crust, ring([[0, -.4], [.9, -.22], [1, .12], [.88, .42], [.56, .62], [0, .74]], 10),
    (u, v, w) => C(0x80391c).lerp(C(0x3d160e), clamp(.6 - .3 * v - .38 * noise(u * 11, w * 7))), f);
  // Angled knife cuts fan out from the centre of the cap.
  for (let j = 0; j < 6; j++) {
    const a = j * tau / 6;
    const cut = geom([0, .754, 0, .33, .685, .095, .33, .685, -.095, .542, .645, .07,
      .542, .645, -.07, .804, .487, 0], [0, 1, 2, 1, 3, 4, 1, 4, 2, 3, 5, 4]).rotateY(a);
    add(food, cut, 0xffebc4, f);
  }
}

function carrotFlower(x, y, z, a, size) {
  const f = at(x, y, z, a, .22, -.14);
  const shape = new T.CylinderGeometry(size, size, .119, 20);
  const p = shape.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getZ(i);
    const scale = .93 - .23 * Math.pow(Math.max(0, cos(5 * Math.atan2(u, v))), 2);
    p.setXYZ(i, u * scale, p.getY(i), v * scale);
  }
  add(crust, shape, (u, v) => C(v > 0 ? 0xff851e : 0xc94a0e), f);
  chip(food, 0xffc85d, 0, .062, 0, size * .45, .015, size * .45, a, f);
}

function chives(x, y, z, count) {
  for (let i = 0; i < count; i++) {
    const a = R(0, tau), r = R(.02, .18);
    add(herb, new T.BoxGeometry(.046, .041, R(.072, .135)).rotateY(R(0, PI))
      .translate(x + r * cos(a), y, z + r * sin(a)), [0x419436, 0x9ec734, 0xe3e881][i % 3], facing);
  }
}

function broth(light, dark, height = .71) {
  add(crust, ring(Array.from({ length: 7 }, (_, j) => [1.58 * (1 - j / 6), height + (j ? 0 : .025)]), 20),
    (x, y, z) => C(light).lerp(C(dark), clamp(.94 * noise(5 * x, 5 * z) + .4 * (hypot(x, z) - 1.1))));
}

// Pale marbling on the outside of a rolled beef strip, with a spiral cut face on both ends.
function beefRoll(x, y, z, yaw) {
  const f = at(x, y, z, yaw, .09, -.24);
  add(crust, new T.CylinderGeometry(.222, .222, .74, 10).rotateX(PI / 2),
    (u, v, w) => C(0xd33c32).lerp(C(0xffbb99), .62 * noise(11 * u + v, w * 14)), f);
  for (const sign of [-1, 1]) {
    const pts = [], idx = [];
    for (let i = 0; i <= 20; i++) {
      const a = sign * i * .61;
      for (const r of [.005 + i * .0085, .039 + i * .0085]) {
        pts.push(r * cos(a), r * sin(a), .373 * sign);
      }
      const j = i * 2;
      if (i) idx.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
    add(food, geom(pts, idx), 0xffc5a7, f);
  }
  for (let j = 0; j < 4; j++) {
    const w = j * .176 - .256;
    const arc = Array.from({ length: 6 }, (_, i) => [
      .22 * cos(.62 * i), .22 * sin(.62 * i), w + .06 * sin(i + j), .013 + .012 * sin(j + i)
    ]);
    sweep(food, 0xffcfac, arc, 4, f);
  }
}

export function hotPot() {
  lathe(iron, 0x4a4843, [[0, 0], [1.17, 0], [1.44, .19], [1.64, .74], [1.58, .82], [1.35, .28], [0, .28]], 16);
  lathe(rim, 0xe2ae67, [[1.56, .73], [1.66, .72], [1.67, .815], [1.56, .815], [1.56, .73]], 16);
  lathe(rim, 0xba723a, [[1.43, .175], [1.48, .217], [1.49, .268], [1.45, .27]], 16);
  for (const side of [-1, 1]) {
    sweep(rim, 0xb86e34, [[1.46, -.37], [1.79, -.37], [1.91, -.24], [1.91, .24], [1.79, .37], [1.46, .37]]
      .map(([x, z]) => [x * side, .58 + (x - 1.5) * .31, z, .082]));
    for (const z of [-.37, .37]) chip(rim, 0xf4be72, side * 1.63, .656, z, .074, .081, .064);
  }

  // Both stocks share the same winding copper partition, so their colours never overlap.
  const seam = z => .32 * sin(PI * z / 1.57);
  const path = [];
  for (const side of [-1, 1]) {
    const pts = [], uv = [], idx = [];
    for (let j = 0; j <= 16; j++) {
      const z = -1.57 * cos(PI * j / 16), edge = 1.57 * sin(PI * j / 16);
      if (side > 0) path.push([seam(z), .878, z, .041]);
      for (let i = 0; i <= 5; i++) {
        const x = seam(z) * (1 - i / 5) + side * edge * i / 5;
        pts.push(x, .71, z);
        uv.push(x, z);
        const k = j * 6 + i;
        if (i && j) idx.push(k - 7, k - 1, k, k - 7, k, k - 6);
      }
    }
    if (side < 0) idx.reverse();
    add(glaze, geom(pts, idx, uv), (x, y, z) => {
      const oil = clamp(noise(7 * x, 7 * z) + .35 * (hypot(x, z) - 1));
      return side < 0 ? C(0xee5104).lerp(C(0x811508), oil) : C(0xffe699).lerp(C(0xa97336), oil);
    }, facing);
  }
  sweep(rim, 0xe7b765, path, 5);
  const wall = [], triangles = [];
  for (const [n, [x, y, z]] of path.entries()) {
    wall.push(x, .7, z, x, y, z);
    const k = n * 2;
    if (n) triangles.push(k - 2, k - 1, k, k, k - 1, k + 1);
  }
  add(rim, geom(wall, [...triangles, ...triangles.reverse()]), 0xaa7038, facing);
  beefRoll(-1.035, .817, -.34, .26);
  beefRoll(-.59, .82, -.43, .25);
  beefRoll(-.81, 1.16, -.36, .31);
  for (const [x, z, yaw] of [[-1.2, .57, 2.94], [-.76, 1.05, -.54], [-.45, -1.13, .42], [-.12, .45, 1.36]]) {
    chilli(x, .75, z, yaw, .81);
  }
  for (const [x, z] of [[-.6, .41], [-.32, .82]]) {
    pebble(crust, 0xf7c999, x, .743, z, .25, .226, .254, 1, 0, facing);
  }
  for (let i = 0; i < 31; i++) {
    const a = R(0, tau), r = R(.44, 1.46), x = r * cos(a), z = r * sin(a);
    const col = x > seam(z) ? 0xffcf61 : i % 4 ? 0x691717 : 0xff9900;
    const s = R(.034, .076);
    chip(glaze, col, x, .719, z, s, .033, s, a);
  }
  shiitake(.76, .843, .04, .3, .41);
  for (let i = 0; i < 3; i++) {
    const f = at(.15 + .313 * i, .773, -1.1 + .102 * i, -.31, .24, -.24);
    add(crust, new T.BoxGeometry(.319, .435, .5), (u, v) => C(v > .1 ? 0xffefbc : 0xf8b764), f);
  }
  carrotFlower(.52, .82, .99, .37, .324);
  carrotFlower(.967, .781, .676, -.26, .246);
  for (let i = 0; i < 5; i++) {
    const a = i * .324 + .36;
    const f = at(.88, .697, -.28, a, 0, .30 + i * .088);
    leaf(0, 0, 0, .735, .29, 0, [0x43832b, 0x74aa29, 0x386122][i % 3], f);
    sweep(herb, 0xc0dd5b, [[0, 0, 0, .053], [.28, .061, 0, .035], [.46, .09, 0, .012]], 4, f);
  }
  chives(.12, .738, -.29, 7);
  chives(.263, .748, -.071, 4);
  // Chili oil, scallions and toasted sesame on the red stock.
  for (let i = 0; i < 47; i++) {
    const z = R(-1.23, 1.28);
    const x = R(-Math.sqrt(2.11 - z * z), seam(z) - .12);
    const s = R(.032, .094);
    chip(glaze, [0x9f1806, 0xf89909, 0xffcb42, 0x851707][i % 4],
      x, .713, z, s, .012, s * .7, x * z * 2);
  }
  chives(-.494, .731, .149, 5);
  chives(-1.14, .732, .308, 4);
  for (let i = 0; i < 13; i++) {
    const f = at(-.81, 1.16, -.36, .31, .09, -.24);
    const x = R(-.127, .127), z = R(-.287, .27);
    const y = Math.sqrt(.214 ** 2 - x * x);
    chip(herb, i % 4 ? 0xffe295 : 0x7caa24, x, y, z, .041, .018, .022, i, f);
  }
}
// A peeled prawn curls across a bed of uneven, spoon-shaped shrimp dumplings.
function prawn() {
  const f = at(0, 1.146, -.04, .52, .01, .06);
  const curve = Array.from({ length: 15 }, (_, j) => {
    const a = j * .335 - 3.09;
    const r = .33 + j * .018;
    return [r * cos(a), .08 * sin(j * .28) - j * .009, r * sin(a), .209 - .139 * (j / 14) ** 1.7];
  });
  sweep(glaze, (u, v, w) => C(0xff7d4b).lerp(C(0xffd5ae),
    clamp(1.63 - 2.5 * hypot(u, w) + .18 * noise(u * 28, w * 12))), curve, 9, f);
  for (const j of [1, 5, 9]) {
    const [x, y, z, rad] = curve[j];
    for (let k = 0; k < 5; k++) {
      const a = k * 2.4, d = k * rad * .164;
      const pos = V(x + d * cos(a), y + Math.sqrt(rad * rad - d * d) - .011, z + d * sin(a));
      add(herb, new T.BoxGeometry(.049, .045, R(.067, .124)).rotateY(a).translate(...pos.toArray()),
        [0x88bc13, 0x367f20, 0xb8d62b][k % 3], f);
    }
  }
  for (let j = 2; j < 14; j += 2) {
    const [x, y, z, radius] = curve[j];
    const a = j * .335 - 3.09;
    const cut = Array.from({ length: 6 }, (_, i) => {
      const t = i * .56;
      const w = radius * cos(t);
      return [x + cos(a) * w, y + radius * sin(t), z + sin(a) * w,
        i === 5 ? .011 : i === 0 ? .02 : .032];
    });
    sweep(food, 0xffe1be, cut, 5, f);
  }
  const [x, y, z] = curve.at(-1);
  for (const side of [-1, 1]) {
    const fan = [[x, y, z, .057], [x - .135, y + .06, z + side * .068, .085],
      [x - .293, y + .124, z + side * .133, .041], [x - .361, y + .169, z + side * .123, .005]];
    sweep(glaze, 0xe64818, fan, 5, f);
  }
}

export function shrimpPaste() {
  bowl(0x2a595f, 0xe9ac5c);
  broth(0xff740d, 0x8f0c02);
  for (let i = 0; i < 8; i++) {
    const a = i * tau / 8 + .08;
    const f = at(.95 * cos(a), .813 + R(-.04, .035), .95 * sin(a), -a + .23, .05, R(-.29, .26));
    const lump = new T.IcosahedronGeometry(1, 1);
    const p = lump.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
      const scale = .94 + .24 * noise(x * 3 + i, z * 4 + y);
      p.setXYZ(k, x * scale * .415, y * scale * .286 + .051 * sin(3 * x), z * scale * .3 + .073 * (x * x - .5));
    }
    add(crust, lump, (u, v, w) => C(0xffe4c3).lerp(C(0xde643b), clamp(
      .5 - 1.8 * v + .76 * (noise(u * 18 + i, w * 11) - .5))), f);
    for (let j = 0; j < 5; j++) {
      const u = R(-.231, .23), w = R(-.13, .12);
      const v = .276 * Math.sqrt(1 - (u / .415) ** 2 - (w / .3) ** 2) + .051 * sin(3 * u);
      chip(food, j ? 0xff9771 : 0xd54e30, u, v, w, .064, .039, .044, u * 8, f);
    }
  }
  pebble(crust, 0xffcf9e, 0, .786, 0, .691, .302, .633, 1, .2, facing);
  prawn();
  for (const a of [.46, 1.24, 2.04, 2.83, 3.6, 5.94]) {
    chilli(1.303 * cos(a), .793, 1.303 * sin(a), PI / 2 - a, R(.92, 1.2));
  }
  for (let i = 0; i < 29; i++) {
    const a = R(0, tau), r = R(1.312, 1.437);
    const size = R(.029, .067);
    chip(glaze, i % 3 ? 0x64180b : 0xff9b21, r * cos(a), .721, r * sin(a), size, .041, size, a);
  }
  for (let j = 0; j < 8; j++) {
    const a = (j + .5) * tau / 8 + .08;
    chives(.941 * cos(a), .727, .941 * sin(a), 3);
  }
  // A small sprig at the back breaks the circular silhouette.
  for (let i = 0; i < 6; i++) {
    const a = .61 * i + .03;
    const f = at(-.31, .89, -.83, a, 0, .75);
    leaf(0, 0, 0, .608, .27, 0, [0x4f9528, 0x8fc938, 0x3d7425][i % 3], f);
  }
}

function lotusSeed(x, z, angle, s) {
  const f = at(x, .765, z, angle, R(.02, .34), .03).scale(V(s, s, s));
  add(crust, ring([[0, -.156], [.159, -.097], [.181, .068], [.142, .145],
    [.062, .188], [.04, .129], [0, .109]], 9),
  (u, v, w) => C(hypot(u, w) < .055 || v < 0 ? 0x94632c : 0xffdd99), f);
  sweep(food, 0x926336, [[.031, .184, 0, .01], [.141, .144, 0, .016], [.18, .041, 0, .009]], 4, f);
}

export function octopusCongee() {
  bowl(0xf9f4de, 0x438d81);
  broth(0x63883b, 0x1f4720);
  for (let j = 0; j < 60; j++) {
    const a = R(0, tau), r = R(.09, 1.467), size = R(.059, .105);
    const col = [0x457222, 0x7b9839, 0x2a5c2b, 0x739447, 0x24471c][j % 5];
    chip(glaze, col, cos(a) * r, .702, sin(a) * r, size * 1.4, .063, size, a);
  }
  for (let j = 0; j < 58; j++) {
    const a = R(0, tau), r = R(.04, 1.43);
    const grain = new T.OctahedronGeometry(1).scale(.067, .032, .038).rotateY(j * 1.09)
      .translate(cos(a) * r, .731, sin(a) * r);
    add(food, grain, j % 2 ? 0xc9d18f : 0xe5dda9, facing);
  }
  for (let i = 0; i < 8; i++) {
    const a = tau * i / 8 + .02;
    const f = at(0, 0, 0, -a);
    const lift = R(.073, .279), sign = i % 2 ? 1 : -1;
    const path = [[.703, .603, .072, .108], [.916, .723, -.042, .129],
      [1.044, .806, -.121, .127], [1.278, .861, -.14, .101], [1.46, .875, -.065, .084],
      [1.603, .913, .062, .071], [1.713, .937 + lift * .38, .18, .056],
      [1.84, .93 + lift, .246, .038], [1.886, .97 + lift, .194, .022],
      [1.885, 1.001 + lift, .113, .007]];
    for (const p of path) p[2] *= sign;
    sweep(glaze, (u, v, w) => C(0x86462c).lerp(C(0xf1bd82),
      clamp(.5 + 2.58 * sign * w + .4 * noise(17 * u, v))), path, 7, f);
    // Each tapered sucker has a shaded centre.
    for (let k = 1; k < 6; k++) {
      const [x, y, z, s] = path[k];
      const f2 = f.clone().multiply(frame(x, y + .77 * s, z + sign * .556 * s, .48 * sign, 0, .14));
      const b = s * .426;
      add(food, ring([[b, -.014], [b, .021], [.49 * b, .026], [0, 0]], 5),
        (u, v, w) => C(hypot(u, w) < b * .2 ? 0x843c31 : 0xffdfae), f2);
    }
  }
  for (const [x, z, a, s] of [[-.02, -.573, 1.04, .94], [.52, -.25, .5, 1.123], [-.476, -.296, -.8, .94],
    [.033, -.043, .28, 1.13], [-.621, .129, 2.17, 1.11], [-.218, .572, -.288, .897], [.406, .36, .685, 1]]) {
    lotusSeed(x, z, a, s);
  }
}
function floret(x, z, yaw, tilt, scale) {
  const f = at(x, .675, z, yaw, tilt).scale(V(scale, scale, scale));
  sweep(food, 0xa7c841, [[0, -.14, 0, .136], [0, .165, 0, .109], [0, .352, 0, .068]], 6, f);
  for (let i = 0; i < 4; i++) {
    const a = i * tau / 4;
    sweep(food, 0x82b220, [[0, .106, 0, .069], [.23 * cos(a), .312, .23 * sin(a), .051]], 5, f);
  }
  for (let i = 0; i < 11; i++) {
    const a = i * 2.41, r = .295 * Math.sqrt(i / 10);
    const color = [0x558e15, 0x73a321, 0x448018, 0x316827, 0x3e811d][i % 5];
    chip(crust, color, r * cos(a), .557 - r * .561, r * sin(a), .191, .172, .183, a, f);
  }
}

function corn(x, y, z, yaw, pitch) {
  const f = at(x, y, z, yaw, pitch);
  add(food, ring([[0, -.206], [.26, -.206], [.26, .191], [.125, .204], [0, .192]], 12),
    (u, v, w) => C(hypot(u, w) < .13 ? 0xffe687 : 0xe79412), f);
  for (let col = 0; col < 12; col++) {
    const a = col * tau / 12;
    for (let row = 0; row < 3; row++) {
      const p = f.clone().multiply(frame(.293 * sin(a), .138 * (row - 1), .293 * cos(a), 0, a));
      const kernel = new T.BoxGeometry(.13, .121, .135);
      add(crust, kernel, (u, v, w) => C(w > 0 ? 0xffcf29 : 0xf79712).multiplyScalar(1 + v * 2.12), p);
    }
  }
}

function babyBokChoy(x, z, yaw, scale = 1) {
  const f = at(x, .69, z, yaw, 0, .23).scale(V(scale, scale, scale));
  for (let i = -2; i <= 2; i++) {
    const stalk = f.clone().multiply(frame(0, .037 * (2 - Math.abs(i)), -.034 * i, .112 * i, i * .225));
    sweep(food, (u, v, w) => C(0xf4f2a2).lerp(C(0x85bc21), clamp(u * 1.7)), [
      [-.09, .01, 0, .056], [.077, .045, 0, .122], [.34, .079, 0, .066],
      [.6, .119, 0, .034], [.848, .181, 0, .011]
    ], 6, stalk);
    leaf(.272, .058, 0, .824, .399, 0, [0x337621, 0x54a322, 0x2b7116][Math.abs(i)], stalk);
  }
}

function dippingSauce() {
  const f = at(.146, .536, .865);
  add(ceramic, ring([[0, .01], [.31, .01], [.393, .15], [.467, .439], [.42, .431], [.32, .168], [0, .168]], 12),
    0xfff2d2, f);
  add(ceramic, ring([[.46, .412], [.474, .44], [.427, .447], [.414, .41]], 12), 0x266663, f);
  add(glaze, new T.CylinderGeometry(.408, .387, .04, 12).translate(0, .343, 0), 0x732615, f);
  for (let j = 0; j < 17; j++) {
    const a = j * 2.39, r = .33 * Math.sqrt(j / 17);
    const c = [0x6eac12, 0xffe98e, 0xea2f0b, 0xaac413, 0xff7154][j % 5];
    const bits = new T.OctahedronGeometry(1).scale(.065, .028, .037).rotateY(a * 2).translate(r * cos(a), .371, r * sin(a));
    add(food, bits, c, f);
  }
}

// A ceramic Shiba crest is a nod to the picture on the original menu.
function crest() {
  const f = at(0, .597, 1.656, 0, -.183);
  const ear = new T.ConeGeometry(.102, .227, 4);
  for (const s of [-1, 1]) {
    add(ceramic, ear.clone().rotateZ(-s * .273).translate(s * .142, .132, .012), 0xcb5922, f);
    add(ceramic, ear.clone().scale(.59, .65, .4).rotateZ(-s * .273).translate(s * .141, .129, .065), 0xffbc8f, f);
  }
  pebble(ceramic, 0xdd6a2b, 0, 0, 0, .224, .171, .118, 1, 0, f);
  for (const s of [-1, 1]) {
    chip(ceramic, 0xffefd4, s * .077, -.041, .089, .129, .083, .052, 0, f);
    chip(ceramic, 0x39231c, s * .075, .038, .112, .024, .029, .017, 0, f);
    chip(ceramic, 0xffe2bb, s * .073, .087, .092, .033, .021, .011, 0, f);
  }
  chip(ceramic, 0x36271d, 0, -.009, .14, .039, .029, .024, 0, f);
}

export function boiledGreens() {
  bowl(0xc5571f, 0xffe7b0);
  broth(0xb3c84e, 0x6f8c23, .61);
  crest();
  babyBokChoy(-.466, .532, -2.175, .802);
  babyBokChoy(1.093, -.157, .22, .561);
  floret(-.37, -.879, .28, -.32, 1.084);
  floret(.49, -.773, -.24, -.48, 1.023);
  floret(1.028, -.389, 1.281, .164, .932);
  floret(-.108, -.25, .414, .022, .943);
  corn(-1.105, .877, -.372, -.451, .158);
  corn(.946, .869, .766, .332, .214);
  shiitake(-1.014, .911, .319, -.47, .346);
  shiitake(.829, .936, .08, .387, .353);
  carrotFlower(-.588, 1.033, .123, .517, .309);
  carrotFlower(.184, .968, .095, .166, .288);
  carrotFlower(.379, 1.136, -.398, -.451, .263);
  dippingSauce();
}
