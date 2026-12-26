// A public menu can be migrated between databases. Only exact dish names identify models.
const models = new Map([
  ['托斯卡纳煎鸡胸', 'tuscan-chicken'],
  ['泰式香茅猪颈肉', 'lemongrass-pork'],
  ['可乐鸡翅', 'cola-wings'],
  ['土豆烧牛肉', 'potato-beef'],
  ['法式苹果炖牛排', 'apple-steak'],
  ['勃艮第红酒炖牛肉', 'wine-ribs'],
  ['麻辣虾滑', 'shrimp-paste'],
  ['仰望星空糖葫芦', 'candied-skewers'],
  ['红薯山茶花', 'sweet-potato-rose'],
  ['奇异果拌饭', 'kiwi-rice'],
  ['香飘飘火锅', 'hot-pot'],
  ['菠菜莲子八爪粥', 'octopus-congee'],
  ['老北京鸡肉卷', 'chicken-wraps'],
  ['醋溜蛋挞', 'vinegar-tarts'],
  ['水煮菜', 'boiled-greens'],
  ['红酒炖牛肋条', 'wine-ribs']
]);

export function dishModelPath(name) {
  const slug = models.get(name?.trim());
  return slug ? '/assets/models/' + slug : undefined;
}
