// Build-time geometry helpers. World units are Y-up, with the dish centred at (0, .49, 0).
import * as T from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Document, NodeIO } from '@gltf-transform/core';
import { PNG } from 'pngjs';

export { T };
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const C = value => new T.Color(value);
export const tau = Math.PI * 2;
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
let seed = 513;
export const r = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
export const R = (a, b) => a + (b - a) * r();
const table = Array.from({ length: 65536 }, r);
export function noise(x, y) {
  const u = Math.floor(x), v = Math.floor(y);
  let s = x - u, t = y - v;
  s = s * s * (3 - 2 * s);
  t = t * t * (3 - 2 * t);
  const at = (a, b) => table[((u + a) & 255) + ((v + b) & 255) * 256];
  return (1 - t) * ((1 - s) * at(0, 0) + s * at(1, 0)) + t * ((1 - s) * at(0, 1) + s * at(1, 1));
}

// One draw call per finish, irrespective of the number of individual ingredients.
export const food = 'Food', herb = 'Leaves', glaze = 'Glaze', rim = 'Brass',
  iron = 'Iron', ceramic = 'Ceramic', crust = 'Grain';
const finishes = new Map([
  [food, [.60, 0]], [herb, [.72, 0]], [glaze, [.32, 0]], [rim, [.44, .42]],
  [iron, [.62, .16]], [ceramic, [.39, 0]], [crust, [.48, 0]]
]);
const batches = new Map();

function grain(doc) {
  const image = new PNG({ width: 48, height: 48 });
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
    const i = 4 * (y * 48 + x);
    const line = noise(x * .14, y * .77 + noise(x * .18, y * .1) * 2);
    const shade = clamp(Math.round(5 * line + 2 * noise(x, y)), 0, 6);
    const value = 183 + 12 * shade;
    image.data.set([value, value - (6 - shade), value - 2 * (6 - shade), 255], i);
  }
  return doc.createTexture('Coarse grain').setImage(PNG.sync.write(image)).setMimeType('image/png');
}

export function frame(x, y, z, pitch = 0, yaw = 0, roll = 0) {
  return new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ')).setPosition(x, y, z);
}
export function geom(pts, idx, uv) {
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  g.setIndex(idx);
  if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return g;
}

export function add(mat, geo, tint, parent) {
  if (!geo?.attributes) [geo, tint] = [tint, geo];
  if (!finishes.has(mat)) throw Error('Unknown finish ' + mat);
  if (!batches.has(mat)) batches.set(mat, { pos: [], col: [], uv: [] });
  const b = batches.get(mat), p = geo.attributes.position, uv = geo.attributes.uv;
  const v = V();
  for (let j = 0; j < (geo.index?.count ?? p.count); j++) {
    const i = geo.index ? geo.index.getX(j) : j;
    v.fromBufferAttribute(p, i);
    const sample = typeof tint === 'function' ? tint(v.x, v.y, v.z) : tint;
    const color = sample?.isColor ? sample : C(sample);
    if (mat === crust) b.uv.push(uv ? uv.getX(i) : v.x, uv ? uv.getY(i) : v.z + v.y * .7);
    if (parent) v.applyMatrix4(parent);
    b.pos.push(v.x, v.y, v.z);
    b.col.push(color.r, color.g, color.b);
  }
}

export function lathe(mat, tint, profile, n = 16, parent) {
  add(mat, new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), n), tint, parent);
}

export function pebble(mat, tint, x, y, z, w, h, d, detail = 0, ang = 0, parent) {
  const g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = V().fromBufferAttribute(p, i);
    a.multiplyScalar(1 + .13 * (noise(a.x * 2 + a.y, a.z * 3) - .5));
    p.setXYZ(i, a.x, a.y, a.z);
  }
  add(mat, g.scale(w, h, d).rotateY(ang).translate(x, y, z), tint, parent);
}
export function branch(mat, tint, from, to, rad, top = rad, n = 6, parent) {
  const axis = to.clone().sub(from);
  const g = new T.CylinderGeometry(top, rad, axis.length(), n);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), axis.normalize()));
  add(mat, g.translate(...from.clone().lerp(to, .5).toArray()), tint, parent);
}

// A creased, two-sided leaf. Width is the full width across the leaf.
export function leaf(x, y, z, len, width, yaw, color, parent) {
  const points = [[0,0,0],[.32,.08,-.48],[.67,.18,-.43],[1,.21,0],[.69,.15,.42],[.33,.12,.5],[.48,.045,0]];
  const verts = points.flatMap(([u,v,w]) => [u*len, v*len, w*width]);
  const idx = [];
  for (let i = 0; i < 6; i++) idx.push(6, (i+1)%6, i, 6, i, (i+1)%6);
  const g = geom(verts, idx);
  const pose = frame(x,y,z,0,yaw);
  if (parent) pose.premultiply(parent);
  add(herb, g, (a,b,c) => C(color).multiplyScalar(c < 0 ? .78 : a > .67*len ? 1.22 : 1), pose);
}

export function plate(base = 0xfff4dd, accent = 0x257274, radius = 1.92) {
  const disk = (color, profile) => lathe(ceramic, color, profile.map(([x,y])=>[x*radius/1.92,y]));
  disk((x,y) => C(base).multiplyScalar(.61 + .39 * clamp(y / .26)), [
    [0,.06],[.94,.06],[.97,.004],[1.06,.004],[1.11,.075],[1.54,.14],[1.90,.295],
    [1.92,.35],[1.89,.37],[1.68,.295],[1.45,.16],[0,.16]
  ]);
  disk(accent, [[1.912,.325],[1.925,.35],[1.89,.379],[1.843,.36]]);
  disk(accent, [[1.735,.32],[1.713,.312]]);
}

export function bowl(base = 0xfff5de, accent = 0x297167) {
  lathe(ceramic, (x,y) => C(base).multiplyScalar(.55 + .45 * clamp(y / .68)), [
    [0,.06],[.66,.06],[.7,0],[.83,0],[.86,.085],[1.14,.16],[1.45,.373],[1.63,.64],
    [1.68,.795],[1.65,.82],[1.58,.804],[1.54,.70],[1.37,.42],[1.04,.23],[.74,.17],[0,.17]
  ]);
  lathe(ceramic, accent, [[1.655,.71],[1.689,.796],[1.655,.828],[1.578,.815],[1.572,.78]]);
  lathe(ceramic, accent, [[1.593,.573],[1.617,.611]]);
  lathe(ceramic, accent, [[.819,.002],[.841,.009],[.86,.061]]);
}

export async function build(name, recipe, url) {
  seed = 513;
  batches.clear();
  recipe();
  const doc = new Document(), scene = doc.createScene(name), buf = doc.createBuffer();
  doc.getRoot().setDefaultScene(scene);
  const mesh = doc.createMesh(name);
  const acc = (array, type) => doc.createAccessor().setType(type).setArray(array).setBuffer(buf);
  let total = 0;
  for (const [key, b] of batches) {
    if (![b.pos, b.col, b.uv].every(a => a.every(Number.isFinite))) throw Error(name + ' has invalid ' + key);
    const [roughness, metal] = finishes.get(key);
    const mat = doc.createMaterial(key).setRoughnessFactor(roughness).setMetallicFactor(metal);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(b.col, 3));
    if (b.uv.length) {
      geo.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
      mat.setBaseColorTexture(grain(doc));
      mat.getBaseColorTextureInfo().setMagFilter(9728).setMinFilter(9986);
    }
    // No normal attribute: glTF uses flat face normals to keep the faceted silhouette.
    const g = mergeVertices(geo, .0001);
    // A lathe whose profile touches its axis produces triangles with two coincident corners.
    const indices = [], start = V(), edge1 = V(), edge2 = V();
    const p = g.attributes.position;
    for (let i = 0; i < g.index.count; i += 3) {
      const [u,v,w] = g.index.array.subarray(i, i + 3);
      start.fromBufferAttribute(p, u);
      edge1.fromBufferAttribute(p, v).sub(start);
      edge2.fromBufferAttribute(p, w).sub(start);
      if (edge1.cross(edge2).lengthSq() > 1e-16) indices.push(u,v,w);
    }
    g.setIndex(indices);
    total += g.index.count / 3;
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(acc(g.index.array, 'SCALAR'));
    prim.setAttribute('POSITION', acc(g.attributes.position.array, 'VEC3'));
    const color = Uint8Array.from(g.attributes.color.array, v => Math.round(clamp(v) * 255));
    prim.setAttribute('COLOR_0', acc(color, 'VEC3').setNormalized(true));
    if (b.uv.length) prim.setAttribute('TEXCOORD_0', acc(g.attributes.uv.array, 'VEC2'));
    mesh.addPrimitive(prim);
  }
  if (!total || total > 6000 || !batches.has(crust)) throw Error(name + ': ' + total + ' triangles, textured=' + batches.has(crust));
  scene.addChild(doc.createNode(name).setMesh(mesh));
  await new NodeIO().write(url, doc);
  console.log(name, total, 'triangles');
}
