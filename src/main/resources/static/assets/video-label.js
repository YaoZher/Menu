const references = new Map([
  ['BV1bmn4zZEpu', '苹果炖猪排参考'],
  ['BV1b5411G7GD', '熬糖蘸糖参考'],
  ['BV1qizjBgEgC', '鸳鸯锅底参考'],
  ['BV1jNcvenEAU', '鱿莲粥参考'],
  ['BV1wQ4y1S7PY', '葡式蛋挞参考'],
  ['BV12bRJBiE1t', '蘸水做法参考']
]);

export function videoLabel(url) {
  const id = /^https:\/\/www\.bilibili\.com\/video\/(BV[a-zA-Z0-9]{10})\/?(?:[?#].*)?$/.exec(url)?.[1];
  if (!id) return '视频';
  return references.has(id) ? 'B站 · ' + references.get(id) : 'B站视频';
}
