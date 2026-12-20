import { element, icon, toast } from './common.js';
import { createDishImage } from './dish-image.js';

// Match an exact name, not a database ID that may refer to another dish on a different server.
const models = new Map([
  ['红酒炖牛肋条', '/assets/models/wine-ribs']
]);

let closeActive = null;
export function closeDishViewer() {
  closeActive?.();
}

function button(text, label) {
  const node = element('button', 'model-button', text);
  node.type = 'button';
  node.title = label;
  node.setAttribute('aria-label', label);
  return node;
}

export function dishMedia(dish, cover) {
  const model = models.get(dish.name.trim());
  if (!model) return cover;

  const media = element('div', 'dish-media');
  const poster = createDishImage(model + '.webp', dish.name + ' · 3D 示意', {
    eager: true, onError: () => poster.remove()
  });
  poster.classList.add('model-poster');
  const stage = element('div', 'model-stage');
  stage.append(cover, poster);
  const toggle = button('查看 3D', '查看' + dish.name + '的 3D 模型');
  toggle.classList.add('model-toggle');
  const label = element('span', 'model-label');
  const tools = element('div', 'model-controls');
  const less = button('−', '缩小');
  const reset = button('复位', '恢复初始视角');
  const more = button('+', '放大');
  tools.append(less, reset, more);
  tools.hidden = true;
  label.setAttribute('role', 'status');
  media.append(stage, toggle, label, tools);

  let session = null;
  function idle() {
    media.removeAttribute('data-model');
    tools.hidden = true;
    label.textContent = '';
    toggle.replaceChildren(icon('cube'), document.createTextNode('查看 3D'));
    toggle.setAttribute('aria-label', '查看' + dish.name + '的 3D 模型');
    toggle.title = '查看 3D';
  }
  idle();
  function close() {
    if (!session) return;
    const { controller, canvas, timer } = session;
    session = null;
    closeActive = null;
    clearTimeout(timer);
    controller.abort();
    canvas.remove();
    idle();
  }
  function dismiss() {
    close();
    toggle.focus({ preventScroll: true });
  }

  async function open() {
    closeDishViewer();
    const controller = new AbortController();
    const { signal } = controller;
    const canvas = element('canvas', 'dish-canvas');
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', dish.name + '三维模型，方向键旋转，加减键缩放，Esc 退出');
    session = { controller, canvas };
    closeActive = close;
    media.dataset.model = 'loading';
    stage.prepend(canvas);
    label.textContent = '加载中…';
    toggle.textContent = '取消';
    toggle.setAttribute('aria-label', '取消加载');
    toggle.title = '取消加载';
    function fail() {
      if (signal.aborted) return;
      dismiss();
      toast('3D 暂不可用', '已切回静态预览');
    }
    session.timer = setTimeout(fail, 20000);
    try {
      const { mountDish } = await import('./dish-renderer.js');
      if (signal.aborted) return;
      const viewer = await mountDish(canvas, model + '.glb', signal, fail);
      if (signal.aborted) return;
      clearTimeout(session.timer);
      session.viewer = viewer;
      media.dataset.model = 'ready';
      label.textContent = '拖动旋转';
      tools.hidden = false;
      toggle.textContent = '退出 3D';
      toggle.setAttribute('aria-label', '退出 3D');
      toggle.title = '退出 3D';
      if (document.activeElement === toggle) canvas.focus({ preventScroll: true });
    } catch {
      fail();
    }
  }
  toggle.addEventListener('click', () => session ? dismiss() : open());
  less.addEventListener('click', () => session?.viewer?.adjust(0, 0, 1.2));
  more.addEventListener('click', () => session?.viewer?.adjust(0, 0, 1 / 1.2));
  reset.addEventListener('click', () => session?.viewer?.reset());
  media.addEventListener('keydown', event => {
    if (!session || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'Escape') { dismiss(); return; }
    if (event.target !== session.canvas || !session.viewer) return;
    const action = {
      ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15],
      '+': [0, 0, 1 / 1.2], '=': [0, 0, 1 / 1.2], '-': [0, 0, 1.2]
    };
    if (!Object.hasOwn(action, event.key)) return;
    event.preventDefault();
    session.viewer.adjust(...action[event.key]);
  });
  return media;
}
