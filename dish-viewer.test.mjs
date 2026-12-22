import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { dishMedia } from './src/main/resources/static/assets/dish-viewer.js';

const assets = new URL('./src/main/resources/static/assets/models/', import.meta.url);

test('other dishes keep their existing cover even when IDs match or names overlap', () => {
  const cover = {};
  for (const name of ['土豆烧牛肉', '红酒炖牛肋条配意面', '牛肋条']) {
    assert.equal(dishMedia({ id: 1, name }, () => cover), cover);
  }
});

test('the short ribs GLB stays low-poly with all textures embedded', async () => {
  const glb = await readFile(new URL('wine-ribs.glb', assets));
  assert.equal(glb.toString('ascii', 0, 4), 'glTF');
  assert.equal(glb.readUInt32LE(4), 2);
  assert.equal(glb.readUInt32LE(8), glb.length);
  assert.equal(glb.toString('ascii', 16, 20), 'JSON');
  const end = 20 + glb.readUInt32LE(12);
  const data = JSON.parse(glb.toString('utf8', 20, end));
  assert.equal(glb.toString('ascii', end + 4, end + 8), 'BIN\x00');
  let triangles = 0;
  for (const mesh of data.meshes) {
    for (const p of mesh.primitives) {
      assert.equal(p.mode ?? 4, 4);
      const { count } = data.accessors[p.indices ?? p.attributes.POSITION];
      assert.equal(count % 3, 0);
      triangles += count / 3;
    }
  }
  assert.ok(triangles > 0 && triangles <= 6000, `Short ribs have ${triangles} triangles`);
  assert.ok(data.buffers.every(buffer => !buffer.uri));
  assert.ok(data.images.length > 0);
  for (const img of data.images) {
    assert.equal(img.uri, undefined);
    assert.ok(data.bufferViews[img.bufferView].byteLength > 0);
  }
});

test('static dish preview preserves transparency around the pot', async () => {
  const poster = await readFile(new URL('wine-ribs.webp', assets));
  assert.equal(poster.toString('ascii', 0, 4), 'RIFF');
  assert.equal(poster.toString('ascii', 8, 12), 'WEBP');
  assert.equal(poster.readUInt32LE(4) + 8, poster.length);
  // Extended and lossless WebP store their alpha flags in different headers.
  const format = poster.toString('ascii', 12, 16);
  const alpha = (format === 'VP8X' && (poster[20] & 0x10)) ||
    (format === 'VP8L' && (poster[24] & 0x10));
  assert.ok(alpha, 'Expected a transparent WebP preview');
});
