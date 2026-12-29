import { element, icon } from './common.js';
import { dishModelUrl } from './dish-models.js';

let active = null;
export function closeDishViewer() {
  active?.close();
}

function button(text, label) {
  const node = element('button', 'model-button', text);
  node.type = 'button';
  node.title = label;
  node.setAttribute('aria-label', label);
  return node;
}

export function dishMedia(dish, createCover) {
  const model = dishModelUrl(dish);
  // Saving changes the version and may replace the cover, but the camera belongs to the model.
  if (dish.id != null && active?.id === dish.id && active.model === model) {
    active.rename(dish.name);
    return active.media;
  }
  if (!model) {
    closeDishViewer();
    return createCover();
  }

  const media = element('div', 'dish-media');
  const stage = element('div', 'model-stage');
  const label = element('span', 'model-label');
  label.setAttribute('role', 'status');
  const tools = element('div', 'model-controls');
  const less = button('−', '缩小');
  const reset = button('复位', '恢复初始视角');
  const more = button('+', '放大');
  const retry = button('重试 3D', '重新加载 3D 模型');
  tools.append(less, reset, more);
  tools.hidden = true;
  media.append(stage, label, tools, retry);

  let session = null;
  let dishName = dish.name;
  function rename(name) {
    dishName = name;
    session.canvas.setAttribute('aria-label', name + '三维模型，方向键旋转，加减键缩放');
  }

  function close() {
    if (!session) return;
    const { controller, canvas, timer } = session;
    session = null;
    active = null;
    clearTimeout(timer);
    controller.abort();
    canvas.remove();
    tools.hidden = true;
    media.removeAttribute('data-model');
    label.textContent = '';
  }

  async function open() {
    if (session) return;
    closeDishViewer();
    const controller = new AbortController();
    const { signal } = controller;
    const canvas = element('canvas', 'dish-canvas');
    canvas.tabIndex = 0;
    session = { controller, canvas };
    rename(dishName);
    active = { id: dish.id, model, media, close, rename };
    media.dataset.model = 'loading';
    retry.hidden = true;
    label.textContent = '加载 3D…';
    stage.append(canvas);
    function fail() {
      if (signal.aborted) return;
      close();
      media.dataset.model = 'fallback';
      label.textContent = '3D 模型暂时无法显示';
      retry.hidden = false;
    }
    session.timer = setTimeout(fail, 20000);
    try {
      const { mountDish } = await import('./dish-renderer.js');
      if (signal.aborted) return;
      const viewer = await mountDish(canvas, model, signal, fail);
      if (signal.aborted) return;
      clearTimeout(session.timer);
      session.viewer = viewer;
      media.dataset.model = 'ready';
      label.replaceChildren(icon('cube'), '拖动旋转');
      tools.hidden = false;
    } catch {
      fail();
    }
  }

  retry.addEventListener('click', open);
  less.addEventListener('click', () => session?.viewer?.adjust(0, 0, 1.2));
  more.addEventListener('click', () => session?.viewer?.adjust(0, 0, 1 / 1.2));
  reset.addEventListener('click', () => session?.viewer?.reset());
  media.addEventListener('keydown', event => {
    if (!session?.viewer || event.target !== session.canvas || event.altKey || event.metaKey || event.ctrlKey) return;
    const action = {
      ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15],
      '+': [0, 0, 1 / 1.2], '=': [0, 0, 1 / 1.2], '-': [0, 0, 1.2]
    };
    if (!Object.hasOwn(action, event.key)) return;
    event.preventDefault();
    session.viewer.adjust(...action[event.key]);
  });
  void open();
  return media;
}
