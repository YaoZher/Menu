import { fileURLToPath } from 'node:url';
import { readdirSync, mkdirSync } from 'node:fs';
import { build } from './kitchen.mjs';

const target = new URL('../../src/main/resources/static/assets/models/', import.meta.url);
mkdirSync(target, { recursive: true });
const recipes = new Map();
for (const file of readdirSync(new URL('./recipes/', import.meta.url)).filter(f => f.endsWith('.mjs'))) {
  const group = await import('./recipes/' + file);
  for (const [name, recipe] of Object.entries(group)) {
    const key = name.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
    if (recipes.has(key)) throw Error('Duplicate dish ' + key);
    recipes.set(key, recipe);
  }
}
const names = process.argv.slice(2);
for (const key of names.length ? names : recipes.keys()) {
  if (!recipes.has(key)) throw Error('No recipe for ' + key);
  await build(key, recipes.get(key), fileURLToPath(new URL(key + '.glb', target)));
}
