import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { videoLabel } from './src/main/resources/static/assets/video-label.js';

test('supplemental links identify Bilibili and distinguish related recipes', async () => {
  const videos = JSON.parse(await readFile(new URL('./tools/dev-media/videos.json', import.meta.url), 'utf8'));
  const label = name => videoLabel('https://www.bilibili.com/video/' + videos[name] + '/');
  for (const name of Object.keys(videos)) assert.match(label(name), /^B站/);
  assert.equal(label('可乐鸡翅'), 'B站视频');
  assert.match(label('法式苹果炖牛排'), /猪排参考/);
  assert.match(label('醋溜蛋挞'), /葡式蛋挞参考/);
  assert.match(label('仰望星空糖葫芦'), /蘸糖参考/);
  assert.equal(videoLabel('https://example.com/video/BV1wQ4y1S7PY/'), '视频');
});
