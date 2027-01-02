import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { closeDishViewer, dishMedia } from './src/main/resources/static/assets/dish-viewer.js';
import { dishModelUrl } from './src/main/resources/static/assets/dish-models.js';

const catalog = JSON.parse(await readFile(new URL('./src/main/resources/dish-models.json', import.meta.url), 'utf8'));
const assets = new URL('./src/main/resources/static/assets/models/', import.meta.url);

test('other dishes keep their existing cover even when IDs match or names overlap', () => {
  const cover = {};
  for (const name of ['土豆烧牛肉盖饭', '红酒炖牛肋条配意面', '牛肋条', '../wine-ribs', 'toString']) {
    assert.equal(dishMedia({ id: 1, name }, () => cover), cover);
  }
});

test('the server selects the GLB independently of the edited name and cover', () => {
  const modelUrl = '/assets/models/apple-steak.glb';
  for (const name of ['法式苹果炖牛排', '法式苹果炖猪排', '苹果慢炖']) {
    for (const imageUrl of [null, '/media/old', '/media/new']) {
      assert.equal(dishModelUrl({ name, modelUrl, imageUrl }), modelUrl);
    }
  }
});

test('editing the same model retains its canvas without ever inserting an image', t => {
  const originalDocument = globalThis.document;
  const canvases = [];
  globalThis.document = {
    createElement(tag) {
      assert.notEqual(tag, 'img');
      const node = {
        dataset: {}, addEventListener() {}, append() {}, removeAttribute() {},
        setAttribute(key, value) { this[key] = value; },
        remove() { this.removed = true; }
      };
      if (tag === 'canvas') canvases.push(node);
      return node;
    }
  };
  t.after(() => {
    closeDishViewer();
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  });
  const cover = () => assert.fail('a modeled dish must not request the cover');
  const dish = { id: 7, name: '原名', imageUrl: '/media/a', modelUrl: '/assets/models/apple-steak.glb' };
  const first = dishMedia(dish, cover);
  assert.equal(dishMedia({ ...dish, name: '新菜名', imageUrl: '/media/b', version: 2 }, cover), first);
  assert.equal(canvases.length, 1);
  assert.match(canvases[0]['aria-label'], /^新菜名/);
  assert.equal(dishMedia({ ...dish, imageUrl: null }, cover), first);
  assert.notEqual(dishMedia({ ...dish, id: 8 }, cover), first);
  assert.ok(canvases[0].removed);
  dishMedia({ ...dish, id: 8, modelUrl: '/assets/models/cola-wings.glb' }, cover);
  assert.ok(canvases[1].removed);
  assert.equal(dishMedia({ ...dish, modelUrl: null }, () => 'photo'), 'photo');
  assert.ok(canvases[2].removed);
  closeDishViewer();
  assert.notEqual(dishMedia(dish, cover), first);
  closeDishViewer();
});

test('missing or unsafe models never trigger a guessed or external request', () => {
  const cover = {};
  for (const modelUrl of [undefined, null, '/assets/models/../a.glb', '/media/abc', 'https://example.org/a.glb',
    '//example.org/a.glb', '/assets/models/x.glb?q', '/assets/models/a.webp', ['assets/models/a.glb']]) {
    assert.equal(dishMedia({ name: '可乐鸡翅', modelUrl }, () => cover), cover);
  }
});

const dishes = [
  '托斯卡纳煎鸡胸', '泰式香茅猪颈肉', '可乐鸡翅', '土豆烧牛肉', '法式苹果炖牛排',
  '勃艮第红酒炖牛肉', '麻辣虾滑', '仰望星空糖葫芦', '红薯山茶花', '奇异果拌饭',
  '香飘飘火锅', '菠菜莲子八爪粥', '老北京鸡肉卷', '醋溜蛋挞', '水煮菜',
  '法式奶油蘑菇汤', '罗宋汤', '芝士培根土豆浓汤', '冬阴功虾汤', '日式豆腐味噌汤', '越南牛肉河粉', '泰式绿咖喱鸡',
  '干锅虾', '麻婆豆腐', '宫保鸡丁', '菠萝咕咾肉', '清蒸鲈鱼', '韩式石锅拌饭', '日式照烧三文鱼',
  '意式辣炖小章鱼', '西班牙海鲜饭', '青酱意面', '希腊沙拉', '墨西哥牛肉塔可', '提拉米苏',
  '法式普罗旺斯炖菜', '意式玛格丽特披萨', '西班牙土豆蛋饼', '希腊穆萨卡',
  '德式脆皮烤猪肘', '维也纳炸牛排', '瑞典肉丸', '匈牙利牛肉汤',
  '英式炸鱼薯条', '芬兰奶油三文鱼汤', '比利时华夫饼', '波兰土豆奶酪饺子'
];

test('each dish has its own model and the old short ribs name still works', () => {
  assert.equal(new Set(dishes.map(name => catalog[name])).size, dishes.length);
  assert.equal(catalog['红酒炖牛肋条'], catalog['勃艮第红酒炖牛肉']);
  assert.equal(catalog['法式苹果炖猪排'], catalog['法式苹果炖牛排']);
});

async function checkModel(slug) {
  const glb = await readFile(new URL(slug + '.glb', assets));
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
  assert.ok(triangles > 0 && triangles <= 6000, `${slug} has ${triangles} triangles`);
  assert.ok(data.buffers.every(buffer => !buffer.uri));
  assert.ok(data.images.length > 0);
  for (const img of data.images) {
    assert.equal(img.uri, undefined);
    assert.ok(data.bufferViews[img.bufferView].byteLength > 0);
  }
}

async function checkPoster(slug) {
  const poster = await readFile(new URL(slug + '.webp', assets));
  assert.equal(poster.toString('ascii', 0, 4), 'RIFF');
  assert.equal(poster.toString('ascii', 8, 12), 'WEBP');
  assert.equal(poster.readUInt32LE(4) + 8, poster.length);
  // Extended and lossless WebP store their alpha flags in different headers.
  const format = poster.toString('ascii', 12, 16);
  const alpha = (format === 'VP8X' && (poster[20] & 0x10)) ||
    (format === 'VP8L' && (poster[24] & 0x10));
  assert.ok(alpha, 'Expected a transparent WebP preview');
}

for (const name of dishes) {
  test(name + ' has a self-contained low-poly GLB and a transparent WebP', async () => {
    const slug = catalog[name];
    const modelUrl = '/assets/models/' + slug + '.glb';
    assert.equal(dishModelUrl({ modelUrl }), modelUrl);
    await checkModel(slug);
    await checkPoster(slug);
  });
}
