// Model selection belongs to the server. Only load bundled GLBs, never dish input or external URLs.
export function dishModelUrl(dish) {
  const url = dish?.modelUrl;
  return typeof url === 'string' && /^\/assets\/models\/[a-z0-9]+(?:-[a-z0-9]+)*\.glb$/.test(url) ? url : null;
}
