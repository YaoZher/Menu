import { videoLabel } from './video-label.js';
import { $, element, icon, api, writeApi, safeVideoUrl, toast, loading, emptyState, setButtonPending, authExpired } from './common.js';
import { getNoteLines, renderNoteContent } from './notes.js';
import { OptimisticCheckQueue } from './optimistic-checks.js';
import { captureBackground, signalBackground } from './background-motion.js';

let entries = [];
let initialized = false;
let ready = false;
let loadingPromise = null;
let refreshRequested = false;
let refreshVisible = false;
let manualRefreshFeedback = null;
let revision = 0;
let sessionEpoch = 0;
let onEditDish = () => {};
let onChanged = () => {};
let chefMode = false;
const busy = new Set();
const adding = new Map();
const checkQueues = new Map();
const checkDrains = new Map();
const expanded = new Set();

function changed() {
  $('#shopping-count').textContent = String(entries.length);
  document.dispatchEvent(new CustomEvent('shopping:changed'));
  onChanged(entries);
}

export function initializeShopping(options = {}) {
  chefMode = Boolean(options.isChef);
  onEditDish = options.onEditDish || onEditDish;
  onChanged = options.onChanged || onChanged;
  if (initialized) return;
  initialized = true;
  $('#refresh-shopping').addEventListener('click', refreshShopping);
}

function refreshShopping() {
  if (refreshVisible) return;
  manualRefreshFeedback = captureBackground();
  manualRefreshFeedback('refresh');
  void loadShopping({ interactive: true });
}

export function isInShopping(dishId) {
  return entries.some(entry => String(entry.dish.id) === String(dishId));
}

export function clearShoppingState() {
  sessionEpoch += 1;
  revision += 1;
  entries = []; ready = false;
  busy.clear(); adding.clear(); checkQueues.clear(); checkDrains.clear(); expanded.clear();
  loadingPromise = null;
  refreshRequested = false;
  setShoppingRefreshVisible(false);
  $('#shopping-content').replaceChildren();
  changed();
}

function updateEntry(updated) {
  const index = entries.findIndex(entry => entry.id === updated.id);
  if (index < 0) entries.push(updated); else entries[index] = updated;
}

function setShoppingRefreshVisible(visible) {
  refreshVisible = visible;
  if (!visible) manualRefreshFeedback = null;
  const content = $('#shopping-content');
  content.toggleAttribute('data-page-loading', visible && ready);
  content.setAttribute('aria-busy', String(visible || (!ready && Boolean(loadingPromise))));
  setButtonPending($('#refresh-shopping'), visible);
}

export async function loadShopping({ interactive = false } = {}) {
  if (interactive && !refreshVisible) setShoppingRefreshVisible(true);
  if (busy.size || adding.size || checkQueues.size) {
    refreshRequested = true;
    return entries;
  }
  if (loadingPromise) return loadingPromise;
  refreshRequested = false;
  const version = revision;
  const epoch = sessionEpoch;
  const content = $('#shopping-content');
  if (!ready) loading(content, '加载中…');
  const request = (async () => {
    try {
      const data = await api('/api/shopping');
      if (!Array.isArray(data)) throw new Error('清单读取失败，请重试。');
      if (epoch !== sessionEpoch) return entries;
      if (version !== revision) { refreshRequested = true; return entries; }
      if (ready && JSON.stringify(entries) === JSON.stringify(data)) return entries;
      entries = data; ready = true;
      renderShopping();
      changed();
    } catch (error) {
      if (epoch !== sessionEpoch) return entries;
      if (version !== revision) { refreshRequested = true; return entries; }
      if (chefMode && authExpired(error)) { refreshRequested = false; return entries; }
      manualRefreshFeedback?.('error');
      if (!ready) content.replaceChildren(emptyState({ title: '加载失败', message: error.message, actionText: '重试', action: refreshShopping, symbol: 'refresh' }));
      else if (refreshVisible) toast('刷新失败', error.message);
    } finally {
      if (loadingPromise === request) {
        loadingPromise = null;
        if (refreshRequested) flushShoppingRefresh(epoch);
        else setShoppingRefreshVisible(false);
      }
    }
    return entries;
  })();
  loadingPromise = request;
  return request;
}

function flushShoppingRefresh(epoch) {
  // An edit or navigation during a write still needs a fresh recipe once all writes settle.
  if (epoch === sessionEpoch && refreshRequested && !loadingPromise
      && !busy.size && !adding.size && !checkQueues.size) void loadShopping();
}

export async function addToShopping(dish) {
  const epoch = sessionEpoch;
  if (!ready) await loadShopping();
  if (epoch !== sessionEpoch) return;
  if (!ready) throw new Error('清单未读取完成，请刷新待采购后重试。');
  const existing = entries.find(entry => entry.dish.id === dish.id);
  if (existing) return existing;
  if (adding.has(dish.id)) return adding.get(dish.id);
  revision += 1;
  const request = (async () => {
    const entry = await writeApi('/api/shopping', {
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dishId: dish.id })
    });
    if (epoch !== sessionEpoch) return entry;
    revision += 1;
    updateEntry(entry);
    renderShopping(); changed();
    return entry;
  })();
  adding.set(dish.id, request);
  try { return await request; }
  finally {
    if (adding.get(dish.id) === request) adding.delete(dish.id);
    flushShoppingRefresh(epoch);
  }
}

function iconButton(symbol, label, action) {
  const button = element('button', 'icon-button');
  button.type = 'button'; button.title = label; button.setAttribute('aria-label', label);
  button.append(icon(symbol)); button.addEventListener('click', action);
  return button;
}

function shoppingCard(entry) {
  const card = element('article', 'shopping-card');
  card.entryFingerprint = JSON.stringify(entry);
  card.entryBusy = busy.has(entry.id);
  card.dataset.shoppingId = entry.id;
  card.dataset.dishVersion = entry.dish.version;
  const heading = element('div', 'shopping-card-heading');
  const title = element('h2', '', entry.dish.name);
  title.id = `shopping-dish-${entry.id}`;
  card.setAttribute('aria-labelledby', title.id);
  const actions = element('div', 'shopping-card-actions');
  if (chefMode) {
    const remove = iconButton('close', `将${entry.dish.name}移出待采购`, () => removeEntry(entry));
    if (card.entryBusy) setButtonPending(remove, true);
    actions.append(iconButton('edit', `修改${entry.dish.name}的原料与做法`, () => onEditDish(entry.dish)), remove);
  }
  heading.append(title, actions); card.append(heading);
  const checked = item => checkQueues.get(entry.id)?.value(item.id) ?? item.checked;
  if (entry.ingredients.length) {
    const count = entry.ingredients.filter(checked).length;
    const progress = element('span', 'shopping-progress', `${count} / ${entry.ingredients.length}`);
    progress.setAttribute('aria-label', `已采购 ${count} 项，共 ${entry.ingredients.length} 项`);
    card.append(progress);
    const list = element('ul', 'shopping-ingredients');
    for (const ingredient of entry.ingredients) {
      const row = element('li');
      const label = element('label', 'ingredient-row');
      const checkbox = element('input');
      checkbox.type = 'checkbox'; checkbox.checked = checked(ingredient);
      checkbox.disabled = !chefMode;
      checkbox.id = `ingredient-${ingredient.id}`;
      checkbox.dataset.ingredientId = ingredient.id;
      checkbox.addEventListener('change', () => {
        const current = entries.find(item => item.id === entry.id);
        const currentIngredient = current?.ingredients.find(item => item.id === ingredient.id);
        if (currentIngredient) setChecked(current, currentIngredient, checkbox.checked);
      });
      label.append(checkbox, element('span', '', ingredient.text));
      row.append(label); list.append(row);
    }
    card.append(list);
  } else if (chefMode) {
    const add = element('button', 'text-button shopping-add-ingredients', '添加原料');
    add.type = 'button'; add.addEventListener('click', () => onEditDish(entry.dish));
    card.append(add);
  }
  const preparation = getNoteLines(entry.dish).filter(line => line.type !== 'INGREDIENT');
  const video = safeVideoUrl(entry.dish.videoUrl);
  if (preparation.length || video) {
    const details = element('details', 'shopping-prep');
    details.open = expanded.has(entry.id);
    const summary = element('summary');
    summary.append(element('span', '', '做法'), icon('chevron'));
    summary.addEventListener('click', () => signalBackground(details.open ? 'recipe-close' : 'recipe'));
    details.append(summary);
    const notes = renderNoteContent({ noteLines: preparation });
    if (notes) details.append(notes);
    if (video) {
      const link = element('a', 'video-link', videoLabel(video));
      link.href = video; link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', `观看${entry.dish.name}的${videoLabel(video)}（新窗口打开）`);
      details.append(link);
    }
    details.addEventListener('toggle', () => { if (details.open) expanded.add(entry.id); else expanded.delete(entry.id); });
    card.append(details);
  }
  if (card.entryBusy) {
    card.setAttribute('aria-busy', 'true');
    card.querySelectorAll('button, input').forEach(control => { control.disabled = true; });
  }
  return card;
}

function refreshCard(entry, focusId) {
  const card = [...$('#shopping-content').querySelectorAll('.shopping-card')]
    .find(node => node.dataset.shoppingId === String(entry.id));
  if (!card) { renderShopping(focusId); return; }
  const checkboxes = [...card.querySelectorAll('.shopping-ingredients input[type="checkbox"]')];
  const sameRecipe = card.dataset.dishVersion === String(entry.dish.version)
    && checkboxes.length === entry.ingredients.length
    && checkboxes.every((input, index) => input.dataset.ingredientId === String(entry.ingredients[index].id));
  if (sameRecipe) {
    card.entryFingerprint = JSON.stringify(entry);
    card.entryBusy = busy.has(entry.id);
    const disabled = !chefMode || busy.has(entry.id);
    let checkedCount = 0;
    checkboxes.forEach((input, index) => {
      const ingredient = entry.ingredients[index];
      input.checked = checkQueues.get(entry.id)?.value(ingredient.id) ?? ingredient.checked;
      input.disabled = disabled;
      if (input.checked) checkedCount += 1;
    });
    card.querySelectorAll('button').forEach(button => { button.disabled = disabled; });
    card.setAttribute('aria-busy', String(card.entryBusy));
    const progress = card.querySelector('.shopping-progress');
    if (progress) {
      progress.textContent = `${checkedCount} / ${entry.ingredients.length}`;
      progress.setAttribute('aria-label', `已采购 ${checkedCount} 项，共 ${entry.ingredients.length} 项`);
    }
  } else {
    const active = document.activeElement;
    if (card.contains(active) && active.matches('input[type="checkbox"]')) focusId = active.id;
    card.replaceWith(shoppingCard(entry));
  }
  if (focusId && !$('#shopping-view').hidden) document.getElementById(focusId)?.focus({ preventScroll: true });
}

function renderShopping(focusId) {
  const content = $('#shopping-content');
  const active = document.activeElement;
  const activeIngredient = content.contains(active) && active.matches('input[type="checkbox"]') ? active.id : null;
  content.setAttribute('aria-busy', String(refreshVisible));
  content.toggleAttribute('data-page-loading', refreshVisible && ready);
  if (!entries.length) {
    content.replaceChildren(emptyState({ title: '暂无待采购', actionText: '选菜', action: () => {
      const menuLink = document.querySelector('nav a[href="/"]');
      if (menuLink) menuLink.click(); else location.assign('/');
    }, symbol: 'bowl' }));
  } else {
    const grid = content.querySelector('.shopping-grid') || element('div', 'shopping-grid');
    const current = new Map([...grid.children].map(card => [card.dataset.shoppingId, card]));
    const next = entries.map(entry => {
      const card = current.get(String(entry.id));
      return card && card.entryFingerprint === JSON.stringify(entry) && card.entryBusy === busy.has(entry.id)
        ? card : shoppingCard(entry);
    });
    const retained = new Set(next);
    for (const card of [...grid.children]) if (!retained.has(card)) card.remove();
    next.forEach((card, index) => {
      if (grid.children[index] !== card) grid.insertBefore(card, grid.children[index] || null);
    });
    if (grid.parentNode !== content) content.replaceChildren(grid);
  }
  const restoreId = activeIngredient || focusId;
  if (restoreId && !$('#shopping-view').hidden) document.getElementById(restoreId)?.focus({ preventScroll: true });
}

function setChecked(entry, ingredient, checked) {
  if (!chefMode || busy.has(entry.id)) return;
  let queue = checkQueues.get(entry.id);
  if (!queue) {
    queue = new OptimisticCheckQueue(entry.ingredients);
    checkQueues.set(entry.id, queue);
  }
  if (!queue.set(ingredient.id, checked)) {
    if (!queue.pending) checkQueues.delete(entry.id);
    return;
  }
  revision += 1;
  refreshCard(entry);
  signalBackground(checked ? 'shopping-check' : 'shopping-uncheck');
  void drainChecks(entry.id, queue);
}

function rollbackChecksBeforeLogin(error) {
  sessionEpoch += 1; revision += 1;
  refreshRequested = false;
  setShoppingRefreshVisible(false);
  checkQueues.clear(); checkDrains.clear();
  entries.forEach(entry => refreshCard(entry));
  authExpired(error);
}

async function reconcileEntry(entryId, queue, epoch) {
  const data = await api('/api/chef/shopping');
  if (epoch !== sessionEpoch || checkQueues.get(entryId) !== queue) return;
  if (!Array.isArray(data)) throw new Error('清单读取失败，请重试。');
  const entry = data.find(item => item.id === entryId);
  if (!entry) {
    queue.cancel();
    entries = entries.filter(item => item.id !== entryId);
    expanded.delete(entryId);
    renderShopping(); changed();
    return;
  }
  queue.reconcile(entry.ingredients);
  updateEntry(entry);
  refreshCard(entry);
}

function drainChecks(entryId, queue) {
  if (checkDrains.has(entryId)) return checkDrains.get(entryId);
  const epoch = sessionEpoch;
  const motion = captureBackground();
  const request = Promise.resolve().then(async () => {
    try {
      while (epoch === sessionEpoch && checkQueues.get(entryId) === queue) {
        const operation = queue.next();
        if (!operation) break;
        try {
          const updated = await writeApi(`/api/chef/shopping/${encodeURIComponent(entryId)}/ingredients/${encodeURIComponent(operation.id)}`, {
            method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ checked: operation.checked })
          });
          if (epoch !== sessionEpoch || checkQueues.get(entryId) !== queue) return;
          if (updated?.id !== entryId || !Array.isArray(updated.ingredients)) throw new Error('保存结果读取失败，请重试。');
          const result = queue.resolve(operation, updated.ingredients);
          revision += 1; updateEntry(updated); refreshCard(updated);
          if (result.removed) toast('原料已更新', '请核对待采购清单。');
        } catch (error) {
          if (epoch !== sessionEpoch || checkQueues.get(entryId) !== queue) return;
          queue.reject(operation);
          revision += 1;
          const current = entries.find(item => item.id === entryId);
          if (current) refreshCard(current);
          if (error.status === 401 || error.status === 403) { rollbackChecksBeforeLogin(error); return; }
          toast('勾选未能保存', error.message);
          motion('error');
          if (error.status === 404 || error.status === 409) {
            try {
              await reconcileEntry(entryId, queue, epoch);
              if (epoch !== sessionEpoch || checkQueues.get(entryId) !== queue) return;
            } catch (refreshError) {
              if (epoch !== sessionEpoch) return;
              queue.cancel();
              if (refreshError.status === 401 || refreshError.status === 403) { rollbackChecksBeforeLogin(refreshError); return; }
              const retained = entries.find(item => item.id === entryId);
              if (retained) refreshCard(retained);
              return;
            }
          }
        }
      }
    } finally {
      if (checkDrains.get(entryId) === request) checkDrains.delete(entryId);
      if (checkQueues.get(entryId) === queue && !queue.pending) checkQueues.delete(entryId);
      flushShoppingRefresh(epoch);
    }
  });
  checkDrains.set(entryId, request);
  return request;
}

async function removeEntry(entry) {
  if (!chefMode || busy.has(entry.id)) return;
  const epoch = sessionEpoch;
  const motion = captureBackground();
  revision += 1; busy.add(entry.id); renderShopping();
  motion('shopping-remove');
  try {
    // Keep an older PATCH response from recreating an item after its DELETE completes.
    await checkDrains.get(entry.id);
    if (epoch !== sessionEpoch) return;
    await writeApi(`/api/chef/shopping/${encodeURIComponent(entry.id)}`, { method: 'DELETE' });
    if (epoch !== sessionEpoch) return;
    revision += 1;
    entries = entries.filter(item => item.id !== entry.id); expanded.delete(entry.id);
    changed(); toast('已移出待采购', entry.dish.name, 2500);
  } catch (error) {
    if (epoch === sessionEpoch && !authExpired(error)) {
      toast('移除失败', error.message);
      motion('error');
    }
  } finally {
    if (epoch === sessionEpoch) {
      busy.delete(entry.id); renderShopping();
      flushShoppingRefresh(epoch);
    }
  }
}
