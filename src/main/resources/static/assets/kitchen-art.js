const svgNS = 'http://www.w3.org/2000/svg';

function group(className) {
  const node = document.createElement('div');
  node.className = className;
  return node;
}

function illustration(name) {
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.setAttribute('focusable', 'false');
  const use = document.createElementNS(svgNS, 'use');
  use.setAttribute('href', '/assets/kitchen.svg#' + name);
  svg.append(use);
  if (name === 'bowl') {
    for (const x of [56, 80, 104]) {
      const steam = document.createElementNS(svgNS, 'path');
      steam.setAttribute('class', 'garden-steam');
      steam.setAttribute('d', 'M' + x + ' 67c12-14-13-20 1-36');
      svg.append(steam);
    }
  }
  return svg;
}

// Coordinates mark the centre of each motif, in percent of its own composition.
function arrange(parent, pieces) {
  for (const [name, x, y, size, angle] of pieces) {
    const item = group('garden-item');
    item.dataset.art = name;
    item.style.setProperty('--size', size + '%');
    Object.assign(item.style, { left: x + '%', top: y + '%', rotate: angle + 'deg' });
    item.append(illustration(name));
    parent.append(item);
  }
}

export function createKitchenArt() {
  const backdrop = group('menu-backdrop menu-backdrop-expressive');
  backdrop.setAttribute('aria-hidden', 'true');
  backdrop.inert = true;
  const glow = group('menu-backdrop-glow');
  backdrop.append(glow);
  function corner(side, pieces) {
    const frame = group('garden-frame garden-' + side);
    const patch = group('garden-patch');
    arrange(frame, [['bank', 50, 50, 100, side === 'north' ? 0 : 180]]);
    arrange(patch, pieces);
    frame.append(patch);
    backdrop.append(frame);
    return patch;
  }

  const north = corner('north', [
    ['herb', 57, 9, 47, -151], ['leaf', 92, 47, 23, 119],
    ['citrus', 88, 27, 37, -21], ['flower', 71, 35, 11, 12], ['seeds', 64, 47, 10, 12],
    ['leaf', 44, 27, 12, 11], ['seeds', 34, 16, 9, 32], ['flower', 94, 66, 8, 0]
  ]);
  const south = corner('south', [
    ['herb', 8, 56, 46, -23], ['leaf', 25, 95, 29, 19],
    ['tomato', 19, 83, 37, 12], ['flower', 28, 60, 11, 6], ['seeds', 38, 74, 10, -4],
    ['leaf', 9, 22, 13, -38], ['seeds', 23, 42, 9, 4], ['flower', 45, 96, 9, 13]
  ]);
  document.body.prepend(backdrop);

  // Attach the panorama to the scrolling header so it leaves the screen with the hero.
  const hero = document.querySelector('.menu-hero');
  const banner = group('garden-banner');
  if (hero) {
    banner.inert = true;
    arrange(banner, [
      ['bank', 11, 67, 78, 180], ['bank', 94, 14, 75, 0],
      ['herb', 10, 33, 30, 32], ['herb', 91, 62, 32, 200],
      ['citrus', 9, 79, 24, -22], ['tomato', 90, 11, 25, -23],
      ['leaf', 33, 71, 10, 83], ['leaf', 65, 29, 9, -19],
      ['seeds', 35, 23, 7, 20], ['seeds', 70, 78, 7, -10],
      ['flower', 22, 62, 9, -8], ['flower', 77, 39, 8, 20],
      ['bowl', 50, 51, 29, -4]
    ]);
    hero.append(banner);
  }
  let visible = true;
  const sync = () => {
    backdrop.classList.toggle('garden-paused', document.hidden);
    banner.classList.toggle('garden-paused', document.hidden || !visible);
  };
  // The sticky header can remain on screen even after its illustration is fully clipped.
  let observer;
  if (hero && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio > 0;
      sync();
    }, { threshold: .001 });
    observer.observe(banner);
  }
  document.addEventListener('visibilitychange', sync);
  sync();
  function destroy() {
    observer?.disconnect();
    document.removeEventListener('visibilitychange', sync);
    banner.remove();
    backdrop.remove();
  }
  return { backdrop, layers: [north, south, glow], banner, destroy };
}
