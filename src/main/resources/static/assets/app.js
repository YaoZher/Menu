import { $, api, writeApi, configureDialogs, toast, authExpired, setButtonPending } from './common.js';
import { initializeMenu, refreshMenu, openDishEditor, showDishDetail, updateSortingVisibility } from './menu.js';
import { initializeReviews, loadReviews } from './chef.js';
import { initializeShopping, loadShopping, addToShopping, isInShopping, clearShoppingState } from './shopping.js';
import { createNavigationMotion } from './navigation-motion.js';
import { createBackgroundMotion, captureBackground, signalBackground } from './background-motion.js';
import { createInterfaceMotion, createFilterMotion } from './interface-motion.js';
import { closeDishViewer } from './dish-viewer.js';

const views = {
  menu: { path: '/', node: $('#menu'), title: '菜单' },
  detail: { node: $('#dish-detail-view'), title: '菜品详情 · 菜单' },
  shopping: { path: '/shopping', node: $('#shopping-view'), title: '待采购 · 菜单' },
  review: { path: '/chef', node: $('#review-view'), title: '审核 · 菜单' }
};
const scrollPositions = new Map();
const navigationMotion = createNavigationMotion($('#chef-nav'));
const backgroundMotion = createBackgroundMotion();
const firstView = viewFromPath();
document.body.dataset.view = firstView;
backgroundMotion.play({ kind: 'initial', view: firstView, key: firstView === 'review' ? 'PENDING' : 'all' });
const interfaceMotion = createInterfaceMotion();
const filterMotions = {
  menu: createFilterMotion($('.menu-toolbar .filter-tabs')),
  review: createFilterMotion($('.review-tabs'))
};
const filterKeys = { menu: 'all', review: 'PENDING' };
const viewOrder = ['menu', 'detail', 'shopping', 'review'];
let activeView = 'menu';
let activeDishId = null;
let sessionReady = false;
let authenticated = false;
let initializing = false;
let initialized = false;

function viewFromPath() {
  if (/^\/dish\/\d+\/?$/u.test(location.pathname)) return 'detail';
  if (/^\/shopping\/?$/u.test(location.pathname)) return 'shopping';
  if (/^\/chef(?:\/|\.html)?$/u.test(location.pathname)) return 'review';
  return 'menu';
}

function showView(name, { historyMode = 'push', refresh = true, focus = true, dishId } = {}) {
  if (!sessionReady) return;
  if (name === 'review' && !authenticated) { location.assign('/chef/login'); return; }
  const next = views[name];
  const selectedDishId = dishId ?? Number(location.pathname.match(/^\/dish\/(\d+)/u)?.[1]);
  const path = name === 'detail' ? `/dish/${selectedDishId}` : next.path;
  const previousView = activeView;
  const changed = previousView !== name || (name === 'detail' && activeDishId !== selectedDishId);
  if (changed && previousView === 'detail') closeDishViewer();
  const direction = Math.sign(viewOrder.indexOf(name) - viewOrder.indexOf(activeView)) || 1;
  const previousKey = activeView === 'detail' ? `/dish/${activeDishId}` : activeView;
  scrollPositions.set(previousKey, window.scrollY);
  activeView = name;
  activeDishId = name === 'detail' ? selectedDishId : null;
  if (historyMode === 'replace') history.replaceState({ menuView: name }, '', path);
  else if (historyMode === 'push' && location.pathname !== path) history.pushState({ menuView: name }, '', path);
  for (const [viewName, view] of Object.entries(views)) {
    view.node.hidden = viewName !== name;
  }
  $('#chef-nav').querySelectorAll('a').forEach(link => {
    if (link.dataset.view === (name === 'detail' ? 'menu' : name)) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  $('#add-dish').hidden = name !== 'menu';
  updateSortingVisibility(name === 'menu');
  navigationMotion.sync({ animate: changed && focus });
  $('#skip-content').href = `#${next.node.id}`;
  document.title = next.title;
  document.body.dataset.view = name;
  if (name === 'detail') void showDishDetail(selectedDishId);
  if (changed) {
    const key = name === 'detail' ? path : name;
    const openFromStart = name === 'detail' && historyMode !== 'none';
    window.scrollTo({ top: openFromStart ? 0 : scrollPositions.get(key) || 0, behavior: 'instant' });
  }
  if (focus) next.node.focus({ preventScroll: true });
  filterMotions[name]?.sync({ animate: false });
  if (focus && changed) {
    let kind = 'page';
    if (historyMode === 'none') kind = 'history';
    else if (name === 'detail') kind = 'detail-open';
    else if (previousView === 'detail') kind = 'detail-back';
    backgroundMotion.play({ kind, view: name, key: filterKeys[name] || 'all', direction });
  }
  if (changed || !focus) interfaceMotion.page(next.node, { direction, initial: !focus });
  if (refresh) {
    if (name === 'menu') { void refreshMenu(); void loadShopping(); }
    else if (name === 'detail') void loadShopping();
    else if (name === 'shopping') void loadShopping({ interactive: true });
    else if (name === 'review') void loadReviews();
  }
}

async function initializeApp() {
  if (initializing) return;
  initializing = true;
  const retry = $('#retry-session');
  if (!$('#session-status').hidden) setButtonPending(retry, true, '重试中…');
  let session;
  try {
    session = await api('/api/session');
    if (typeof session?.authenticated !== 'boolean') throw new Error('登录状态读取失败。');
  } catch (error) {
    signalBackground('error');
    $('#session-error').textContent = error.message;
    $('#session-status').hidden = false;
    Object.values(views).forEach(view => { view.node.hidden = true; });
    $('#add-dish').disabled = true;
    setButtonPending(retry, false);
    initializing = false;
    return;
  }
  authenticated = session.authenticated;
  sessionReady = true;
  $('#session-status').hidden = true;
  $('#chef-nav').hidden = false;
  $('#chef-nav [data-view="review"]').hidden = !authenticated;
  document.querySelectorAll('[data-chef-login]').forEach(link => { link.hidden = authenticated; });
  $('#logout').hidden = !authenticated;
  $('#logout').title = session.username ? `退出 ${session.username}` : '退出';
  document.body.classList.toggle('chef-session', authenticated);
  $('#add-dish').disabled = false;
  if (!initialized) {
    initialized = true;
    configureDialogs();
    initializeReviews();
    initializeShopping({ isChef: authenticated, onEditDish: openDishEditor });
    const initialView = viewFromPath();
    // Show the requested page and its own loading state without waiting for other pages.
    void initializeMenu({ isChef: authenticated, username: session.username, addToShopping, isInShopping });
    void loadShopping({ interactive: initialView === 'shopping' });
    if (authenticated && initialView === 'review') void loadReviews();
    showView(initialView, { historyMode: 'replace', refresh: false, focus: false });
  }
  initializing = false;
  setButtonPending(retry, false);
}

document.querySelectorAll('a[data-view]').forEach(link => link.addEventListener('click', event => {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (sessionReady && activeView === link.dataset.view && activeView === 'menu') signalBackground('refresh');
  showView(link.dataset.view);
}));
window.addEventListener('popstate', () => showView(viewFromPath(), { historyMode: 'none' }));
$('#retry-session').addEventListener('click', () => {
  if (initializing) return;
  signalBackground('refresh');
  void initializeApp();
});
document.addEventListener('menu:changed', event => {
  if (event.detail?.approved) void refreshMenu({ afterWrite: true, invalidate: true });
  if (activeView === 'shopping') void loadShopping();
});
document.addEventListener('menu:open-dish', event => showView('detail', { dishId: event.detail.id }));
document.addEventListener('menu:detail-missing', () => showView('menu'));
document.addEventListener('menu:open-menu', () => showView('menu'));
document.addEventListener('menu:filter-changed', event => {
  const { scope, key, direction = 1, mode, animate = true } = event.detail;
  filterKeys[scope] = key;
  filterMotions[scope]?.sync({ animate });
  if (!animate || activeView !== scope) return;
  if (scope === 'menu' && window.matchMedia('(max-width: 700px)').matches) {
    // Reveal the first results without expanding an already collapsed header.
    const offset = $('.menu-catalog').getBoundingClientRect().top - $('.site-header').getBoundingClientRect().bottom - 8;
    if (offset < 0) window.scrollBy({ top: offset, behavior: 'instant' });
  }
  const kind = scope === 'review' ? 'review-filter' : mode === 'tags' ? 'tag-filter' : 'filter';
  backgroundMotion.play({ kind, view: scope, key, direction });
  interfaceMotion.filter(scope === 'review' ? $('#reviews-content') : $('#menu-content'), { direction });
});
$('#detail-back').addEventListener('click', () => showView('menu'));
const tagFilter = $('#menu-tag-filter');
const tagSummary = $('#menu-tag-filter-summary');
$('#finish-tag-filter').addEventListener('click', () => {
  tagFilter.open = false;
  tagSummary.focus();
  signalBackground('tags-close');
});
tagSummary.addEventListener('click', event => {
  if (!event.defaultPrevented) signalBackground(tagFilter.open ? 'tags-close' : 'tags-open');
});
// Keep the shared order visible to a chef who already has the shopping page open.
setInterval(() => {
  if (sessionReady && !document.hidden && activeView !== 'review') void loadShopping();
}, 10000);
document.addEventListener('visibilitychange', () => {
  if (sessionReady && !document.hidden) void loadShopping();
});
$('#logout').addEventListener('click', async () => {
  const button = $('#logout');
  if (button.disabled) return;
  const motion = captureBackground();
  signalBackground('logout');
  setButtonPending(button, true, '退出中…');
  try {
    await writeApi('/api/chef/logout');
    clearShoppingState();
    $('#reviews-content').replaceChildren();
    location.assign('/');
  } catch (error) {
    if (!authExpired(error)) {
      motion('error');
      toast('退出失败', error.message);
    }
    setButtonPending(button, false);
  }
});

void initializeApp();
