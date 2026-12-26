const svgNS = 'http://www.w3.org/2000/svg';

function group(className) {
  const node = document.createElement('div');
  node.className = className;
  return node;
}

function butterfly() {
  const flight = group('garden-flight');
  flight.append(group('garden-butterfly'));
  return flight;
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

// First two drawings sit in the corners. The third sits in the menu header.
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

// Corner ingredients echo the small illustration in the corresponding toolbar.
function arrival(view, direction) {
  const pose = (x, y, angle, scale, opacity, offset) => ({
    translate: (x * direction) + '% ' + y + '%', rotate: (angle * direction) + 'deg',
    scale: String(scale), opacity, offset
  });
  const rest = pose(0, 0, 0, 1, 1, 1);
  switch (view) {
    case 'shopping':
      return [pose(8, -78, -24, .76, 0, 0), pose(0, 7, 4, '1.05 .93', 1, .57),
        pose(0, -4, -2, 1, 1, .79), rest];
    case 'review':
      return [pose(55, 0, -17, '.15 1', 0, 0), pose(-3, 0, 2, '1.05 1', 1, .72), rest];
    case 'detail':
      return [pose(0, 6, 6, 1.48, 0, 0), pose(0, -2, -2, .95, 1, .72), rest];
    default:
      return [pose(55, 42, 64, .44, 0, 0), pose(0, -5, -6, 1.06, 1, .68), rest];
  }
}

function changeIngredient(item, name, direction, animate, delay, view = 'menu') {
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
  animate(svg, arrival(view, direction), {
    duration: 620, delay, fill: 'backwards',
    easing: view === 'shopping' ? 'ease-in-out' : 'cubic-bezier(.24,.55,.31,1)'
  });
}

// The subject and its setting share a 640 × 144 artboard.
function desktopScene(subject = [], setting) {
  const scene = group('desktop-scene');
  scene.setAttribute('aria-hidden', 'true');
  scene.inert = true;
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 640 144');
  svg.setAttribute('focusable', 'false');
  function layer(name, className = '', x = 0, y = 0, width = 640, height = 144) {
    const use = document.createElementNS(svgNS, 'use');
    use.setAttribute('href', '/assets/desktop-kitchen.svg#' + name);
    use.setAttribute('class', className);
    for (const [key, value] of Object.entries({ x, y, width, height })) use.setAttribute(key, value);
    svg.append(use);
  }
  if (setting) {
    layer(setting, 'scene-setting');
  } else {
    layer('sun', 'field-sun');
    layer('clouds', 'field-clouds');
    layer('fields');
    layer('spray', 'field-sprig', 70, 37, 130, 91);
    layer('wheat', 'field-sprig field-right', 455, 32, 132, 92);
    layer('ground');
  }
  for (const part of subject) layer(...part);
  scene.append(svg);
  if (!setting) scene.append(butterfly());
  return scene;
}

export function createKitchenArt() {
  const backdrop = group('menu-backdrop menu-backdrop-expressive');
  backdrop.setAttribute('aria-hidden', 'true');
  backdrop.inert = true;
  const glow = group('menu-backdrop-glow');
  backdrop.append(glow);
  // Keep one resting surface and at most one outgoing surface, even on fast back/forward.
  let surface;
  function showSurface(view, animate) {
    if (surface?.classList.contains('wash-' + view)) return;
    const outgoing = surface;
    surface = group('scene-wash wash-' + view);
    glow.before(surface);
    if (!animate || !outgoing) {
      outgoing?.remove();
      return;
    }
    animate(surface, [{ opacity: 0 }, { opacity: 1 }],
      { duration: 680, easing: 'cubic-bezier(.24,.4,.2,1)' }, () => outgoing.remove());
  }
  function tintMenu(category, direction, animate) {
    const tone = Object.hasOwn(categories, category) ? category : 'all';
    if (surface.dataset.tone === tone) return;
    surface.dataset.tone = tone;
    const beam = group('menu-sunbeam');
    surface.replaceChildren(beam);
    if (animate) {
      animate(beam, [
        { opacity: 0, transform: 'translateX(' + (direction * 35) + '%)' },
        { opacity: .81, offset: .47 },
        { opacity: .4, transform: 'none' }
      ], { duration: 840, easing: 'cubic-bezier(.22,.5,.22,1)' });
    }
  }
  function borderHerbs(side, pieces) {
    const frame = group('garden-frame garden-' + side);
    const patch = group('garden-patch');
    arrange(patch, pieces);
    frame.append(patch);
    backdrop.append(frame);
    return patch;
  }

  // Scatter the ingredients along two different arcs, leaving the content column clear.
  const north = borderHerbs('north', [
    ['herb', 67, 22, 73, -72], ['leaf', 35, 59, 26, 122],
    ['citrus', 47, 34, 58, -21], ['flower', 25, 24, 20, 12],
    ['seeds', 71, 48, 17, 19], ['leaf', 64, 80, 37, -22]
  ]);
  const south = borderHerbs('south', [
    ['leaf', 40, 10, 31, -15], ['seeds', 72, 28, 17, 9],
    ['herb', 40, 56, 75, -29], ['tomato', 55, 67, 64, 9],
    ['flower', 36, 77, 22, 6], ['leaf', 76, 91, 25, 54]
  ]);
  document.body.prepend(backdrop);

  // Attach the panorama to the scrolling header so it leaves the screen with the hero.
  const hero = document.querySelector('.menu-hero');
  const banner = group('garden-banner');
  const ribbon = group('garden-ribbon');
  if (hero) {
    banner.inert = true;
    arrange(banner, [
      ['herb', 9, 47, 29, -26], ['herb', 91, 47, 29, -69],
      ['citrus', 16, 68, 19, -22], ['tomato', 84, 66, 20, 9],
      ['leaf', 30, 74, 8, 74], ['leaf', 70, 72, 8, -3],
      ['seeds', 27, 38, 6, 20], ['seeds', 74, 44, 6, -10],
      ['flower', 6, 74, 8, -8], ['flower', 94, 72, 8, 20],
      ['bowl', 50, 51, 29, -3]
    ]);
    ribbon.inert = true;
    arrange(ribbon, [
      ['herb', 50, 50, 0, 53], ['herb', 50, 50, 0, -148],
      ['flower', 50, 50, 0, 0], ['flower', 50, 50, 0, 0],
      ['bowl', 50, 50, 0, 0]
    ]);
    banner.append(butterfly());
    hero.append(banner, ribbon);
  }
  const focus = [north.querySelector('[data-art="citrus"]'), south.querySelector('[data-art="tomato"]')];
  const centre = banner.querySelector('[data-art="bowl"]');
  const miniature = ribbon.querySelector('[data-art="bowl"]');
  centre?.classList.add('garden-centre');
  const menu = document.querySelector('#menu');
  const desktop = window.matchMedia('(min-width: 701px)');
  const landscapes = [];
  let centreDish;
  function installLandscape() {
    if (!desktop.matches) return;
    if (menu && centre) {
      const scene = desktopScene();
      arrange(scene, [[centre.dataset.art, 50, 48, 20.5, 0]]);
      centreDish = scene.querySelector('.garden-item');
      centreDish.classList.add('garden-centre');
      menu.prepend(scene);
      landscapes.push(scene);
    }
    const subjects = [
      ['#login-title', 'chefs-mark', [
        ['toque', 'field-toque'], ['shine', 'toque-glints']
      ]],
      ['.market', 'market-fair', [
        ['handle', 'basket-arrive'], ['loaf', 'basket-fill'], ['roots', 'basket-fill basket-second'],
        ['tomatoes', 'basket-fill basket-last'], ['wicker', 'basket-arrive']
      ]],
      ['.notebook', 'recipe-desk', [
        ['book', 'recipe-book'], ['ink', 'recipe-ink'], ['pencil', 'recipe-pencil']
      ]],
      ['.serving', 'kitchen-counter', [
        ['stew'], ['lid', 'stew-lid'], ['steam', 'stew-steam', 347, 24, 16, 40],
        ['steam', 'stew-steam steam-high', 371, 12, 18, 45]
      ]]
    ];
    for (const [selector, setting, parts] of subjects) {
      const host = document.querySelector(selector);
      if (!host) continue;
      const landscape = desktopScene(parts, setting);
      host.before(landscape);
      landscapes.push(landscape);
    }
    for (const scene of landscapes) observer?.observe(scene);
    desktop.removeEventListener('change', installLandscape);
  }
  function select(view, key, direction, animate) {
    showSurface(view, animate);
    const category = String(key).split(':')[0];
    if (view === 'menu') tintMenu(category, direction, animate);
    let drawings = ingredients[view];
    if (view === 'menu' && Object.hasOwn(categories, category)) drawings = categories[category];
    if (view === 'review' && Object.hasOwn(reviews, key)) drawings = reviews[key];
    focus.forEach((item, i) => changeIngredient(item, drawings[i], i ? -direction : direction,
      desktop.matches && view !== 'login' ? animate : null, 70 + i * 85, view));
    if (centre && view === 'menu') {
      if (centreDish) changeIngredient(centreDish, drawings[2], direction, desktop.matches ? animate : null, 40);
      const compact = ribbon.classList.contains('is-compact');
      changeIngredient(centre, drawings[2], direction, !compact && banner.clientHeight ? animate : null, 50);
      changeIngredient(miniature, drawings[2], direction, compact ? animate : null, 0);
    }
  }
  function enter(view, direction, animate, initial) {
    if (!animate) return;
    const groups = desktop.matches && view !== 'login' ? [north, south] : [];
    if (view === 'menu' && banner.clientHeight) groups.push(banner);
    groups.forEach((parent, index) => {
      const sign = index === 1 ? -direction : direction;
      let order = 0;
      for (const item of parent.children) {
        const motif = item.dataset.art;
        if (!motif || (!initial && focus.includes(item))) continue;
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
    const compact = ribbon.classList.contains('is-compact') && ribbon.clientHeight > 0;
    const parent = compact ? ribbon : inBanner ? banner : backdrop;
    const fromLeft = drop || (filter && direction < 0);
    const side = fromLeft ? 1 : -1;
    const travel = compact ? ribbon.clientWidth * .18 : inBanner ? banner.clientWidth * .21 : Math.min(innerWidth * .12, 145);
    const height = compact ? 3 : inBanner ? Math.min(36, banner.clientHeight * .27) : 62;
    const spin = filter ? 135 : drop ? -95 : 65;
    const sprites = bloom ? ['flower', 'leaf', 'flower'] : ['leaf', 'seeds', 'leaf'];
    sprites.forEach((name, i) => {
      const node = illustration(name);
      node.classList.add('garden-accent');
      const inset = compact ? 15 : inBanner ? 21 : 5;
      node.style.left = (fromLeft ? inset : 100 - inset) + '%';
      node.style.top = (compact ? 50 : inBanner ? 59 : drop ? 72 : 33) + '%';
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

  const offscreen = new Set();
  const sync = () => {
    backdrop.classList.toggle('garden-paused', document.hidden);
    banner.classList.toggle('garden-paused', document.hidden || !visible);
    ribbon.classList.toggle('garden-paused', document.hidden);
    for (const scene of landscapes) {
      scene.classList.toggle('garden-paused', document.hidden || offscreen.has(scene));
    }
  };
  // The sticky header can remain on screen even after its illustration is fully clipped.
  let observer;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === banner) {
          visible = entry.intersectionRatio >= .001;
          ribbon.classList.toggle('is-compact', entry.boundingClientRect.height > 0 && entry.intersectionRatio < .25);
        } else if (entry.isIntersecting) {
          offscreen.delete(entry.target);
        } else {
          offscreen.add(entry.target);
        }
      }
      sync();
    }, { threshold: [.001, .25] });
    if (hero) observer.observe(banner);
  }
  installLandscape();
  if (!desktop.matches) desktop.addEventListener('change', installLandscape);
  document.addEventListener('visibilitychange', sync);
  sync();
  function destroy() {
    observer?.disconnect();
    desktop.removeEventListener('change', installLandscape);
    landscapes.forEach(scene => scene.remove());
    document.removeEventListener('visibilitychange', sync);
    banner.remove();
    ribbon.remove();
    backdrop.remove();
  }
  return { backdrop, layers: [north, south, glow], enter, select, react, destroy };
}
