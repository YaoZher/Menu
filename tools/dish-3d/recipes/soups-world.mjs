import {
  T, V, C, R, tau, clamp, noise, frame, add, lathe, branch, leaf, pebble,
  bowl, food, herb, glaze, crust
} from '../kitchen.mjs';

const { sin, cos, PI, hypot } = Math;
const facing = frame(0, 0, 0, 0, .517);
const at = (x, y, z, yaw = 0, pitch = 0, roll = 0) =>
  facing.clone().multiply(frame(x, y, z, pitch, yaw, roll));

function soup(base, trim, light, dark, oil) {
  bowl(base, trim);
  // The slightly raised meniscus follows the sixteen facets of the inner wall.
  lathe(glaze, (x, y, z) => C(light).lerp(C(dark),
    clamp(.68 * noise(3 * x, 4 * z) + .37 * (hypot(x, z) - .9))),
    Array.from({length: 9}, (_, i) => [1.566 * (1 - i / 8), i ? .718 : .737]));
  for (let i = 0; i < 38; i++) {
    const a = R(0, tau), r = R(.46, 1.41), w = R(.015, .064);
    pebble(glaze, oil, r * cos(a), .719, r * sin(a), w, .009, w * .84);
  }
}

function cube(col, x, y, z, w, h, d, yaw, pitch = .16, roll = -.12, mat = crust) {
  add(mat, new T.BoxGeometry(w, h, d), (_, v) => C(col).multiplyScalar(v > 0 ? 1 : .56),
    at(x, y, z, yaw, pitch, roll));
}

function curve(mat, col, pts, width, parent = facing, segments = 12, sides = 5) {
  const spine = new T.CatmullRomCurve3(pts.map(p => V(...p)));
  add(mat, new T.TubeGeometry(spine, segments, width, sides), col, parent);
}

function rings(x, y, z, count, red = false) {
  for (let i = 0; i < count; i++) {
    const width = R(.052, .088) * (red ? 1.55 : 1);
    const f = at(x + R(-.22, .22), y + R(0, .04), z + R(-.22, .22), R(0, tau), R(-.49, .49));
    lathe(herb, (u, v) => C(v > .026 ? (red ? 0xff8c2e : 0xc7e65c) : (red ? 0xcd2513 : 0x428435)),
      [[width, -.03], [width, .03], [width * .62, .03], [width * .62, -.03], [width, -.03]], 8, f);
  }
}

function sprig(x, y, z, yaw, size, tint = 0x43933b) {
  const f = at(x, y, z, yaw).scale(V(size, size, size));
  branch(herb, 0x809939, V(-.12, -.04, 0), V(.4, .095, 0), .022, .012, 5, f);
  for (const side of [-1, 1]) {
    leaf(0, 0, 0, .44, .25, side * 1.19, tint, f);
    leaf(.21, .055, 0, .42, .23, side * .78, tint, f);
  }
  leaf(.39, .09, 0, .36, .21, 0, 0x82b83c, f);
}

// A cut mushroom has an unbroken cross-section from stem to cap, with dark exposed gills.
function mushroom(x, y, z, yaw, size) {
  const f = at(x, y, z, yaw, .36, .12).scale(V(size, size, size));
  const outline = new T.Shape([
    [-.12, -.27], [.12, -.27], [.093, -.04], [.29, -.06], [.35, .01],
    [.315, .14], [.19, .247], [0, .29], [-.19, .247], [-.315, .14],
    [-.35, .01], [-.29, -.06], [-.093, -.04]
  ].map(p => new T.Vector2(...p)));
  const g = new T.ExtrudeGeometry(outline, {depth: .086, bevelSegments: 1,
    bevelSize: .018, bevelThickness: .019}).rotateX(-PI / 2);
  add(crust, g, (_, v) => C(v > .1 ? 0xffe5b0 : 0x944922), f);
  for (const s of [-1, 1]) {
    pebble(food, 0x713719, .209 * s, .105, -.009, .113, .021, .055, 0, s * .08, f);
    for (let j = 0; j < 3; j++) {
      const u = s * (.146 + j * .056);
      branch(food, 0xb37138, V(u, .124, .02), V(u * 1.09, .123, -.044), .007, .004, 4, f);
    }
  }
}

export function mushroomCream() {
  soup(0xfaf1db, 0x225354, 0xf9dfb3, 0xb58355, 0xffedce);
  const curl = Array.from({length: 36}, (_, i) => {
    const a = i * .343, r = 1.275 - i * .028;
    return [cos(a) * r, .72, sin(a) * r];
  });
  curve(glaze, 0xfffae7, curl, .041, facing, 51);
  mushroom(-.69, .787, -.26, .85, 1.22);
  mushroom(-.03, .91, -.385, -.17, 1.34);
  mushroom(.57, .793, .1, -1.07, 1.16);
  mushroom(-.32, .801, .38, 1.34, .99);
  for (const [x, z, a] of [[-.83, .54, .32], [.39, .71, .81], [.77, -.58, -.26]]) {
    cube(0xd48a39, x, .772, z, .26, .245, .26, a, .36, .13);
  }
  sprig(.035, .96, -.025, 1, .88);
  for (let i = 0; i < 32; i++) {
    const a = R(0, tau), r = R(.62, 1.38);
    pebble(food, 0x543429, cos(a) * r, .73, sin(a) * r, .018, .015, .024);
  }
}

export function borscht() {
  soup(0xebdabe, 0x522537, 0xd43935, 0x6e0825, 0xff7440);
  for (let i = 0; i < 33; i++) {
    const a = i * 2.4, r = R(.4, 1.12);
    cube([0x951332, 0xf17132, 0xe7464e, 0xffaf73][i % 4], r * cos(a), R(.66, .769),
      r * sin(a), R(.36, .64), .138, R(.077, .134), a + R(-1, 1), .22, R(-.28, .28));
  }
  for (const [x, z, a] of [[-.81, .4, .65], [.62, -.61, .27], [-.47, -.79, -.33], [.8, .46, 1.18]]) {
    cube(0xffbb77, x, .769, z, .34, .31, .35, a, .23, .15);
    pebble(crust, 0x8c3f23, x - .26, .751, z - .19, .258, .181, .24, 1, a, facing);
  }
  // An offset spiral gives the sour cream a soft folded peak.
  pebble(food, 0xffedd6, 0, .84, 0, .57, .247, .47, 1, .3, facing);
  curve(glaze, 0xfffae7, Array.from({length: 28}, (_, i) => {
    const a = i * .435, r = .398 - .014 * i;
    return [r * cos(a), .886 + i * .009, .91 * r * sin(a)];
  }), .101, facing, 36, 7);
  for (const yaw of [.8, 2.04, 3.4]) {
    const f = at(0, 1.197, 0, yaw, 0, -.22);
    branch(herb, 0x55872d, V(), V(.59, 0, 0), .018, .006, 5, f);
    for (let i = 0; i < 5; i++) for (const side of [-1, 1]) {
      leaf(i * .094, 0, 0, .26 - i * .024, .046, side * .84, 0x458837, f);
    }
  }
}

export function baconChowder() {
  soup(0x194557, 0xf3c879, 0xffd969, 0xe78420, 0xfff0a8);
  for (let i = 0; i < 11; i++) {
    const a = 2.4 * i, r = .33 * Math.sqrt(i + 1);
    cube(i % 2 ? 0xffe2a1 : 0xffcc66, r * cos(a), .756, r * sin(a),
      R(.32, .47), .33, .36, a, R(.12, .35), R(-.26, .27));
  }
  // Ribbed, wavy rashers with bands of rendered fat.
  for (const [x, y, z, a] of [[-.5, .977, -.26, .81], [.45, .994, -.37, -.36], [.18, .965, .409, .62]]) {
    const g = new T.BoxGeometry(1.02, .082, .32, 10, 1, 5);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i), w = p.getZ(i);
      p.setXYZ(i, u, v + .072 * sin(14 * u + 2 * w), w + .028 * sin(19 * u));
    }
    add(crust, g, (u, v, w) => {
      const band = Math.round((w - .028 * sin(19 * u) + .16) / .064);
      return C([0x76200e, 0xea5321, 0xffc491, 0x941d10, 0xf89255, 0x892312][band]);
    }, at(x, y, z, a, .33, .11));
  }
  for (let i = 0; i < 22; i++) {
    const a = R(0, tau), r = R(.1, .54);
    cube(0xffa61a, r * cos(a), 1.014 - .119 * r, r * sin(a),
      .34, .037, .063, R(0, PI), .1, R(-.25, .25), food);
  }
  rings(-.06, 1.07, .05, 10);
  rings(-.8, .808, .57, 5);
}

function lime(x, y, z, yaw, size) {
  const f = at(x, y, z, yaw, .63).scale(V(size, size, size));
  lathe(herb, (_, v) => C(v >= .082 ? 0xfbffc0 : 0x65a01d),
    [[0, -.09], [.39, -.09], [.408, .07], [.38, .084], [0, .084]], 18, f);
  for (let i = 0; i < 9; i++) {
    const g = new T.CylinderGeometry(.347, .347, .018, 3, 1, false, tau * i / 9, .627);
    add(glaze, g.translate(0, .087, 0), (u, v, w) =>
      C(0xfffdba).lerp(C(0xacc832), 2.7 * hypot(u, w)), f);
  }
}

function shrimp(x, y, z, yaw) {
  const f = at(x, y, z, yaw, .24, .07);
  // The overlapping shell segments taper towards a split tail fan.
  for (let i = 0; i < 7; i++) {
    const a = .27 + i * .627, r = .197 - .0148 * i;
    const segment = f.clone().multiply(frame(.303 * cos(a), .019 * sin(i), .303 * sin(a), 0, -a - PI / 2));
    pebble(crust, (u, v, w) => C(0xffe8c1).lerp(C(0xf54b0d),
      clamp(.5 - 2.2 * w + 2 * u)), 0, 0, 0, .16, .91 * r, r, 1, 0, segment);
    pebble(glaze, 0xffb77e, -.04, .36 * r, 0, .041, .61 * r, .853 * r, 0, 0, segment);
  }
  for (const s of [-1, 1]) {
    pebble(glaze, 0xe4491b, -.022, .022, -.274 + s * .098, .203, .057, .092, 0, -.43 * s, f);
  }
}

export function tomYum() {
  soup(0xfff4dd, 0x126a80, 0xff9621, 0xb21b0d, 0xffca4c);
  shrimp(-.67, .863, .28, .38);
  shrimp(.575, .871, .414, 2.56);
  shrimp(.29, .874, -.52, .86);
  lime(-.71, .925, -.75, .3, 1.12);
  mushroom(.98, .764, -.427, -.56, .83);
  mushroom(-.157, .749, .991, 1.09, .684);
  for (let i = 0; i < 3; i++) {
    const f = at(.78 + i * .115, .812, -.147 + i * .14, .73, .12, .24);
    branch(herb, 0xd2bf55, V(-.31, 0, 0), V(.31, 0, 0), .064, .053, 7, f);
    branch(food, 0xffedac, V(.301, 0, 0), V(.32, 0, 0), .05, .045, 7, f);
  }
  sprig(-.12, 1.027, -.03, 2.55, .812, 0x367d29);
  rings(.18, 1.039, .17, 3, true);
}

export function misoSoup() {
  soup(0x261c23, 0xab3322, 0xebbc75, 0x934726, 0xffdfa0);
  const tofu = [[-.77, -.436, -.49], [.146, -.76, .34], [.85, -.238, -.32],
    [.461, .581, .57], [-.434, .581, -.58], [-.064, -.064, .182]];
  for (const [x, z, a] of tofu) cube(0xfff5d7, x, .76, z, .49, .427, .47, a, .156, -.138);
  // Corrugate the surfaces of the individual pieces of wakame.
  for (const [x, z, yaw] of [[-.93, .22, -.91], [-.38, -.65, .54], [.541, -.59, 1.19],
    [.91, .39, 1.11], [-.136, .981, .36], [.045, .22, .42]]) {
    for (let j = 0; j < 2; j++) {
      const g = new T.BoxGeometry(.639, .047, .297, 7, 1, 3), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i), v = p.getY(i), w = p.getZ(i);
        p.setXYZ(i, u, v + .122 * sin(21 * u + 4 * w + j) + w * w, w + .051 * cos(u * 17));
      }
      add(glaze, g, (u, v) => C(0x11261a).lerp(C(0x547938), clamp(.437 + v * 4)),
        at(x, .781 + j * .057, z, yaw + j * .633, .19, -.11));
    }
  }
  rings(.088, 1.001, .017, 9);
  rings(-.571, .861, .048, 4);
  rings(.648, .817, .377, 4);
  for (let i = 0; i < 40; i++) {
    const a = R(0, tau), r = R(.92, 1.399);
    pebble(food, 0xffdb94, r * cos(a), .727, r * sin(a), .024, .013, .021);
  }
}

function beef(x, y, z, yaw) {
  const f = at(x, y, z, yaw, .338, -.076);
  const shape = new T.Shape([[-.432, .058], [-.309, .228], [-.12, .269], [.262, .198],
    [.404, .099], [.401, -.137], [.233, -.228], [-.171, -.22], [-.38, -.116]]
    .map(p => new T.Vector2(...p)));
  const g = new T.ExtrudeGeometry(shape, {depth: .051, bevelSegments: 1,
    bevelSize: .038, bevelThickness: .042}).rotateX(-PI / 2);
  add(crust, g, (u, v, w) => v > .09 ?
    C(0xae4e44).lerp(C(0xffaa89), noise(11 * u, 10 * w)) : 0x864030, f);
  for (let i = 0; i < 3; i++) {
    const w = .134 * (i - 1);
    curve(food, 0xffc9a3, [[-.273, .091, w], [-.04, .095, w - .048],
      [.083, .093, w + .018], [.278, .091, w - .05]], .011, f, 6, 4);
  }
}

export function beefPho() {
  soup(0xfffbf0, 0x2c5890, 0xdda650, 0x834323, 0xf6cc66);
  // Loop flat noodles over and under one another along the surface.
  for (let i = 0; i < 11; i++) {
    const spine = Array.from({length: 15}, (_, j) => {
      const a = j * .46, r = .903 + .026 * i + .119 * sin(3 * a + i);
      return V(r * cos(a), .257 * sin(a * 3 + i * .894), r * .746 * sin(a));
    });
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(spine), 23, .056, 4);
    add(food, g.scale(1, .436, 1), i % 3 ? 0xfff3d3 : 0xffe3b2, at(0, .751, 0, .46 * i));
  }
  beef(-.688, .833, .223, 1.07);
  beef(-.303, .904, .339, 1.19);
  beef(.122, .932, .255, .918);
  beef(.546, .882, .134, .949);
  lime(.682, .979, -.583, .087, 1.098);
  sprig(-.234, .98, -.242, 2.72, 1.09, 0x27642d);
  rings(.214, 1.053, .222, 3, true);
  rings(-.232, 1.084, .114, 6);
}

export function curryChicken() {
  soup(0xefe3ba, 0x207665, 0xd5d867, 0x60792b, 0xffec87);
  for (let i = 0; i < 11; i++) {
    const a = 2.4 * i, r = .332 * Math.sqrt(i);
    const f = at(r * cos(a), .926 - r * .164, r * sin(a), a, .221, -.181);
    pebble(crust, (u, v, w) => C(0xffe3a1).lerp(C(0x98601d),
      clamp(.48 + noise(u * 19, 14 * w) * .542 - v * 3)), 0, 0, 0, .389, .236, .266, 1, .16, f);
  }
  // Pale eggplant flesh with green skin and a fan of seeds.
  for (const [x, z, yaw] of [[-.761, .546, .589], [.804, -.46, 1.14], [.344, .825, -.51], [-.581, -.699, .937]]) {
    const f = at(x, .835, z, yaw, .465, -.158);
    lathe(food, (u, v) => v >= .071 ? 0xf1e8a1 : 0x568432,
      [[0, -.293], [.218, -.206], [.313, -.073], [.336, .047], [.302, .074], [0, .074]], 10, f);
    for (let j = 0; j < 6; j++) {
      const a = j * tau / 6;
      pebble(food, 0xc29636, .14 * cos(a), .078, .14 * sin(a), .044, .014, .023, 0, -a, f);
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, r = R(.694, 1.228);
    pebble(glaze, i % 2 ? 0x5b8e29 : 0x9ebf38, r * cos(a), .841, r * sin(a), .095, .1, .092);
  }
  for (let i = 0; i < 5; i++) {
    curve(glaze, i % 2 ? 0xc92511 : 0xf45418,
      [[-.54, .932, .48], [-.12, 1.14, .442], [.18, 1.105, .37], [.554, .896, .342]],
      .042, at(0, 0, 0, .671 * i - .33));
  }
  sprig(-.144, 1.148, .06, 1.68, 1.1, 0x215b23);
  sprig(-.083, 1.13, .084, -.236, .813, 0x367827);
}
