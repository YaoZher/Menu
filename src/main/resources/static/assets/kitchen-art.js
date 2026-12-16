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

// Each view has two focal ingredients. Other pieces stay in place between scenes.
const ingredients = {
  menu: ['citrus', 'tomato', 'bowl'],
  shopping: ['carrot', 'pod'],
  review: ['pod', 'mushroom'],
  detail: ['mushroom', 'citrus'],
  login: ['tomato', 'bowl']
};

// First two drawings sit in the corners. The third sits in the mobile header.
const categories = {
  主食: ['rice', 'pod', 'rice'],
  前菜: ['pod', 'citrus', 'pod'],
  主菜: ['mushroom', 'tomato', 'mushroom'],
  配菜: ['carrot', 'pod', 'carrot'],
  汤: ['bowl', 'mushroom', 'bowl'],
  水果: ['melon', 'citrus', 'melon']
};
const reviews = {
  APPROVED: ['pod', 'citrus'], REJECTED: ['tomato', 'carrot'], ALL: ['mushroom', 'pod']
};

function changeIngredient(item, name, direction, animate, delay) {
  if (item.dataset.art === name) return;
  const old = item.firstElementChild;
  item.dataset.art = name;
  const svg = illustration(name);
  item.prepend(svg);
  if (!animate) {
    old.remove();
    return;
  }
  // Web Animations uses the individual properties so sway and steam can continue.
  old.style.position = 'absolute';
  old.style.inset = '0';
  animate(old, [{ opacity: 1 }, {
    opacity: 0, translate: (-direction * 50) + '% -28%', rotate: (-direction * 50) + 'deg', scale: '.4'
  }], { duration: 255, easing: 'ease-in' }, () => old.remove());
  animate(svg, [
    { opacity: 0, translate: (direction * 55) + '% 42%', rotate: (direction * 64) + 'deg', scale: '.44' },
    { opacity: 1, translate: '0 -5%', rotate: (-direction * 6) + 'deg', scale: '1.06', offset: .68 },
    { opacity: 1, translate: '0 0', rotate: '0deg', scale: '1' }
  ], { duration: 620, delay, fill: 'backwards', easing: 'cubic-bezier(.24,.55,.31,1)' });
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
  const focus = [north.querySelector('[data-art="citrus"]'), south.querySelector('[data-art="tomato"]')];
  const centre = banner.querySelector('[data-art="bowl"]');
  centre?.classList.add('garden-centre');
  function select(view, key, direction, animate) {
    const category = String(key).split(':')[0];
    let drawings = ingredients[view];
    if (view === 'menu' && Object.hasOwn(categories, category)) drawings = categories[category];
    if (view === 'review' && Object.hasOwn(reviews, key)) drawings = reviews[key];
    focus.forEach((item, i) => changeIngredient(item, drawings[i], i ? -direction : direction,
      animate, 70 + i * 85));
    if (centre && view === 'menu') {
      changeIngredient(centre, drawings[2], direction, banner.clientHeight ? animate : null, 50);
    }
  }
  function enter(view, direction, animate, initial) {
    if (!animate) return;
    const groups = [north, south];
    if (view === 'menu' && banner.clientHeight) groups.push(banner);
    groups.forEach((parent, index) => {
      const sign = index === 1 ? -direction : direction;
      let order = 0;
      for (const item of parent.children) {
        const motif = item.dataset.art;
        if (motif === 'bank' || (!initial && focus.includes(item))) continue;
        const sprout = motif === 'herb' || motif === 'leaf';
        const transform = sprout ? 'rotate(' + (sign * 36) + 'deg) scale(.4)'
          : 'translate(' + (sign * 24) + '%, 46%) rotate(' + (-sign * 45) + 'deg) scale(.3)';
        animate(item, [
          { transform, opacity: 0 },
          { transform: 'translateY(-4%) scale(1.06)', opacity: 1, offset: .67 },
          { transform: 'none', opacity: 1 }
        ], { duration: 550, delay: order++ * 21, fill: 'backwards', easing: 'cubic-bezier(.23,.58,.31,1)' });
      }
    });
  }

  let visible = true;
  // Keep accents behind the controls, including when the mobile header has scrolled away.
  function react(kind, direction, animate) {
    const filter = ['filter', 'tag-filter', 'review-filter'].includes(kind);
    const drop = ['deleted', 'shopping-remove', 'shopping-uncheck', 'review-reject'].includes(kind);
    const bloom = ['saved', 'submitted', 'sort-save', 'review-approve', 'shopping-check'].includes(kind);
    const toss = ['shopping-add', 'editor-add', 'recipe'].includes(kind);
    if (!filter && !drop && !bloom && !toss) return;
    const inBanner = visible && banner.clientHeight > 0 && banner.getBoundingClientRect().bottom > 68;
    const parent = inBanner ? banner : backdrop;
    const fromLeft = drop || (filter && direction < 0);
    const side = fromLeft ? 1 : -1;
    const travel = inBanner ? banner.clientWidth * .25 : Math.min(innerWidth * .12, 145);
    const height = inBanner ? 36 : 62;
    const spin = filter ? 135 : drop ? -95 : 65;
    const sprites = bloom ? ['flower', 'leaf', 'flower'] : ['leaf', 'seeds', 'leaf'];
    sprites.forEach((name, i) => {
      const node = illustration(name);
      node.classList.add('garden-accent');
      node.style.left = (fromLeft ? (inBanner ? 21 : 5) : (inBanner ? 79 : 95)) + '%';
      node.style.top = (inBanner ? 59 : drop ? 72 : 33) + '%';
      parent.append(node);
      const dx = side * travel * (.58 + i * .21);
      const dy = height * (i === 1 ? 1.25 : .83);
      const frame = (x, y, rotation, scale, opacity) => ({
        transform: `translate(${x}px,${y}px) rotate(${rotation * side}deg) scale(${scale})`, opacity
      });
      const lift = drop ? .35 : filter ? -.35 : -1;
      const end = drop ? 1.35 : bloom ? -1.48 : toss ? .07 : -.12;
      animate(node, [
        frame(0, 0, -35, .28, 0),
        frame(dx * .43, dy * lift, spin * .44, 1, inBanner ? .88 : .62),
        frame(dx, dy * end, spin, .5, 0)
      ], { duration: filter ? 490 : 610, delay: i * 54, easing: 'ease-in-out', fill: 'backwards' },
        () => node.remove());
    });
  }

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
  return { backdrop, layers: [north, south, glow], enter, select, react, destroy };
}
