import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { dishMedia } from './src/main/resources/static/assets/dish-viewer.js';

const assets = new URL('./src/main/resources/static/assets/models/', import.meta.url);

test('other dishes keep their existing cover even when IDs match or names overlap', () => {
  const cover = {};
  for (const name of ['土豆烧牛肉', '红酒炖牛肋条配意面', '牛肋条']) {
    assert.equal(dishMedia({ id: 1, name }, cover), cover);
  }
});

test('the short ribs GLB contains triangle geometry and all textures locally', async () => {
  const glb = await readFile(new URL('wine-ribs.glb', assets));
  assert.equal(glb.toString('ascii', 0, 4), 'glTF');
  assert.equal(glb.readUInt32LE(4), 2);
  assert.equal(glb.readUInt32LE(8), glb.length);
  assert.equal(glb.toString('ascii', 16, 20), 'JSON');
  const end = 20 + glb.readUInt32LE(12);
  const data = JSON.parse(glb.toString('utf8', 20, end));
  assert.equal(glb.toString('ascii', end + 4, end + 8), 'BIN\x00');
  assert.ok(data.meshes.some(mesh => mesh.primitives.some(p =>
    (p.mode ?? 4) === 4 && data.accessors[p.attributes.POSITION].count >= 3)));
  assert.ok(data.buffers.every(buffer => !buffer.uri));
  assert.ok(data.images.length > 0);
  for (const img of data.images) {
    assert.equal(img.uri, undefined);
    assert.ok(data.bufferViews[img.bufferView].byteLength > 0);
  }
});

test('static dish preview ships alongside the model', async () => {
  const poster = await readFile(new URL('wine-ribs.webp', assets));
  assert.equal(poster.toString('ascii', 0, 4), 'RIFF');
  assert.equal(poster.toString('ascii', 8, 12), 'WEBP');
  assert.equal(poster.readUInt32LE(4) + 8, poster.length);
});
