import { videoLabel } from './video-label.js';
import { $, element, icon, api, writeApi, safeVideoUrl, safeImageUrl, dateText, toast, showError, loading, emptyState, setButtonPending, setDialogBusy, authExpired } from './common.js';
import { renderNoteContent } from './notes.js';
import { renderTagChips } from './tags.js';
import { captureBackground, signalBackground } from './background-motion.js';

let submissions = [];
let activeStatus = 'PENDING';
let counts = {};
let currentPage = 0;
let pageSize = 10;
let deleteApproval = null;
let activeLoad = null;
let initialized = false;
let reviewsLoaded = false;
let reviewRevision = 0;
let refreshAfterDecision = false;
const drafts = new Map();
const busyCards = new Map();
const openReviews = new Set();
const content = $('#reviews-content');
const pager = element('nav', 'review-pagination');
const previous = element('button', 'text-button', '上一页');
const next = element('button', 'text-button', '下一页');
const pageNumber = element('span', 'review-page-number');
const deleteDialog = $('#approve-delete-dialog');
const operations = { CREATE: '新增', UPDATE: '修改', DELETE: '删除' };
const statuses = { PENDING: '待审核', APPROVED: '已通过', REJECTED: '已驳回' };

function snapshot(data, side, operation) {
  const after = side === 'after';
  const panel = element('section', `snapshot ${after ? 'after' : 'before'}${after && operation === 'DELETE' ? ' delete-snapshot' : ''}`);
  panel.append(element('div', 'snapshot-label', after ? '修改后' : '修改前'));
  if (!data) {
    const placeholder = element('div', 'snapshot-placeholder');
    placeholder.append(icon(after ? 'trash' : 'plus'), element('span', '', after ? '删除' : '无'));
    panel.append(placeholder);
    return panel;
  }
  panel.append(element('h4', '', data.name));
  panel.append(renderTagChips(data.tags));
  const imageUrl = safeImageUrl(data.imageUrl);
  if (imageUrl) {
    const image = element('img', 'snapshot-image');
    image.src = imageUrl; image.alt = data.name; image.loading = 'lazy';
    image.addEventListener('error', () => { image.replaceWith(element('p', 'snapshot-notes', '图片加载失败')); }, { once: true });
    panel.append(image);
  }
  const notes = renderNoteContent(data);
  if (notes) panel.append(notes);
  const video = safeVideoUrl(data.videoUrl);
  if (video) {
    const link = element('a', 'video-link');
    link.href = video; link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.append(icon('play'), element('span', '', videoLabel(video) + ' ↗'));
    link.setAttribute('aria-label', `查看${data.name}的${videoLabel(video)}（新窗口打开）`);
    panel.append(link);
  }
  return panel;
}

function reviewCard(submission) {
  const card = element('details', 'review-card review-entry');
  card.dataset.submissionId = submission.id;
  card.open = openReviews.has(submission.id);
  card.addEventListener('toggle', () => {
    if (card.open) openReviews.add(submission.id); else openReviews.delete(submission.id);
  });
  const summary = element('summary', 'review-summary');
  summary.append(element('span', 'review-name', submission.after?.name || submission.before?.name || '菜品申请'), icon('chevron', 'icon review-chevron'));
  summary.addEventListener('click', event => {
    if (busyCards.has(submission.id)) { event.preventDefault(); return; }
    signalBackground(card.open ? 'review-close' : 'review-open');
  });
  const details = element('div', 'review-details');
  card.append(summary, details);
  const heading = element('div', 'review-card-header');
  const titleBlock = element('div');
  const titleRow = element('div', 'review-title-row');
  titleRow.append(element('span', `pill pill-${String(submission.operation).toLowerCase()}`, operations[submission.operation] || submission.operation));
  titleBlock.append(titleRow, element('p', 'review-id', `#${submission.id}`));
  const dateBlock = element('div', 'review-date');
  dateBlock.append(element('div', '', dateText(submission.createdAt, true)), element('span', `pill pill-${String(submission.status).toLowerCase()}`, statuses[submission.status] || submission.status));
  heading.append(titleBlock, dateBlock);
  const comparison = element('div', 'comparison');
  comparison.append(snapshot(submission.before, 'before', submission.operation), snapshot(submission.after, 'after', submission.operation));
  details.append(heading, comparison);
  if (submission.status === 'PENDING') {
    const actions = element('div', 'review-actions');
    const field = element('div', 'field');
    const noteId = `review-note-${submission.id}`;
    const label = element('label', '', '审核备注'); label.htmlFor = noteId;
    const note = element('textarea'); note.id = noteId; note.rows = 1; note.maxLength = 1000; note.value = drafts.get(submission.id) || '';
    note.addEventListener('input', () => drafts.set(submission.id, note.value));
    field.append(label, note);
    const buttons = element('div', 'button-row');
    const reject = element('button', 'button secondary');
    reject.type = 'button'; reject.append(icon('close'), element('span', '', '驳回'));
    reject.addEventListener('click', () => decide(submission, 'reject', card, reject));
    const approve = element('button', 'button primary');
    approve.type = 'button'; approve.append(icon('check'), element('span', '', '通过'));
    approve.addEventListener('click', () => {
      if (submission.operation === 'DELETE') {
        deleteApproval = { submission, card };
        $('#approve-delete-name').textContent = submission.before?.name || '这道菜';
        showError($('#approve-delete-error'), '');
        deleteDialog.showModal();
        signalBackground('editor-delete');
        $('[data-close="approve-delete-dialog"]').focus();
      } else decide(submission, 'approve', card, approve);
    });
    buttons.append(reject, approve); actions.append(field, buttons);
    const error = element('p', 'form-error review-error'); error.hidden = true; error.setAttribute('role', 'alert');
    details.append(actions, error);
  } else {
    const result = element('div', 'review-result');
    result.append(element('span', '', `审核：${submission.reviewedBy || '厨师'}`), element('span', '', dateText(submission.reviewedAt, true) || '—'));
    if (submission.reviewNote) result.append(element('p', 'review-note', `审核备注：${submission.reviewNote}`));
    details.append(result);
  }
  return card;
}

function syncPagination() {
  const total = activeStatus === 'ALL' ? Object.values(counts).reduce((sum, count) => sum + count, 0) : counts[activeStatus];
  const pages = Math.ceil(total / pageSize);
  const blocked = Boolean(activeLoad) || busyCards.size > 0;
  pager.hidden = !reviewsLoaded || pages < 2;
  previous.disabled = blocked || currentPage === 0;
  next.disabled = blocked || currentPage + 1 >= pages;
  if (!pager.hidden) pageNumber.textContent = `${currentPage + 1} / ${pages}`;
  $('#review-count').textContent = reviewsLoaded ? `${total} 条` : '';
}

function renderReviews() {
  $('#stat-pending').textContent = String(counts.PENDING);
  $('#stat-approved').textContent = String(counts.APPROVED);
  $('#stat-rejected').textContent = String(counts.REJECTED);
  const visible = submissions.filter(item => activeStatus === 'ALL' || item.status === activeStatus);
  if (!visible.length) {
    const pending = activeStatus === 'PENDING';
    content.replaceChildren(emptyState({ title: pending ? '暂无待审核' : '暂无记录', symbol: pending ? 'check' : 'bowl' }));
    return;
  }
  const list = element('div', 'review-list');
  visible.forEach(submission => {
    const activeCard = submission.status === 'PENDING' ? busyCards.get(submission.id) : null;
    list.append(activeCard || reviewCard(submission));
  });
  content.replaceChildren(list);
}

export async function loadReviews({ manual = false, page = currentPage, switchStatus = false } = {}) {
  if (busyCards.size) { refreshAfterDecision = true; return; }
  if (activeLoad && !switchStatus) return;
  activeLoad?.abort();
  const request = new AbortController();
  activeLoad = request;
  syncPagination();
  const motion = manual ? captureBackground() : null;
  motion?.('refresh');
  const revision = reviewRevision;
  const refreshButton = $('#refresh-reviews');
  setButtonPending(refreshButton, true);
  content.toggleAttribute('data-page-loading', reviewsLoaded);
  if (!reviewsLoaded) loading(content, '加载中…');
  else content.setAttribute('aria-busy', 'true');
  try {
    const params = new URLSearchParams({ status: activeStatus, page, size: pageSize });
    const data = await api(`/api/chef/submissions/page?${params}`, { signal: request.signal });
    if (request.signal.aborted) return;
    if (revision !== reviewRevision) { refreshAfterDecision = true; return; }
    if (!Array.isArray(data?.items) || !data.counts) throw new Error('记录读取失败，请重试。');
    const direction = Math.sign(data.page - currentPage);
    const unchanged = reviewsLoaded && JSON.stringify(submissions) === JSON.stringify(data.items)
      && JSON.stringify(counts) === JSON.stringify(data.counts);
    submissions = data.items; counts = data.counts;
    currentPage = data.page; pageSize = data.size; reviewsLoaded = true;
    if (!unchanged) renderReviews();
    if (direction && content.getClientRects().length) {
      $('.review-toolbar').scrollIntoView({ block: 'start' });
      $('.review-summary', content)?.focus({ preventScroll: true });
      document.dispatchEvent(new CustomEvent('menu:filter-changed', { detail: { scope: 'review', key: activeStatus, direction } }));
    }
  } catch (error) {
    if (request.signal.aborted) return;
    if (revision !== reviewRevision) { refreshAfterDecision = true; return; }
    if (authExpired(error)) return;
    content.setAttribute('aria-busy', 'false');
    motion?.('error');
    if (reviewsLoaded) toast('刷新失败', error.message);
    else content.replaceChildren(emptyState({ title: '加载失败', message: error.message, actionText: '重试', action: () => loadReviews({ manual: true }), symbol: 'refresh' }));
  } finally {
    if (activeLoad === request) {
      activeLoad = null;
      content.removeAttribute('data-page-loading');
      content.setAttribute('aria-busy', 'false');
      setButtonPending(refreshButton, false);
      refreshButton.disabled = busyCards.size > 0;
      syncPagination();
      flushReviewRefresh();
    }
  }
}

function flushReviewRefresh() {
  if (refreshAfterDecision && !activeLoad && !busyCards.size) {
    refreshAfterDecision = false;
    void loadReviews();
  }
}

async function decide(submission, decision, card, button, dialog = null) {
  if (busyCards.has(submission.id)) return;
  const motion = captureBackground();
  reviewRevision += 1;
  busyCards.set(submission.id, card);
  syncPagination();
  card.setAttribute('aria-busy', 'true');
  $('.review-summary', card).setAttribute('aria-disabled', 'true');
  document.querySelectorAll('[data-status], #refresh-reviews').forEach(control => { control.disabled = true; });
  const errorNode = dialog ? $('#approve-delete-error') : $('.review-error', card);
  showError(errorNode, '');
  setButtonPending(button, true, '处理中…');
  card.querySelectorAll('button, textarea').forEach(control => { control.disabled = true; });
  if (dialog) setDialogBusy(dialog, true);
  motion(decision === 'approve' ? 'review-approve' : 'review-reject');
  try {
    const updated = await writeApi(`/api/chef/submissions/${encodeURIComponent(submission.id)}/${decision}`, { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note: (drafts.get(submission.id) || '').trim() }) });
    reviewRevision += 1;
    if (dialog) dialog.close();
    drafts.delete(submission.id);
    openReviews.delete(submission.id);
    const index = submissions.findIndex(item => item.id === submission.id);
    toast(decision === 'approve' ? '已通过' : '已驳回');
    if (index !== -1 && updated?.id) {
      submissions[index] = updated;
      counts.PENDING -= 1;
      counts[updated.status] += 1;
      renderReviews();
      // Refill the page after a pending row moves to history.
      if (activeStatus === 'PENDING' && counts.PENDING > 0) {
        refreshAfterDecision = true;
        if (!submissions.some(item => item.status === 'PENDING')) reviewsLoaded = false;
      }
    } else refreshAfterDecision = true;
    if (decision === 'approve') {
      document.dispatchEvent(new CustomEvent('menu:changed', { detail: { approved: true } }));
    }
  } catch (error) {
    if (!authExpired(error)) {
      showError(errorNode, error.message);
      motion('error');
    }
  } finally {
    busyCards.delete(submission.id);
    card.removeAttribute('aria-busy');
    $('.review-summary', card).removeAttribute('aria-disabled');
    document.querySelectorAll('[data-status]').forEach(control => { control.disabled = busyCards.size > 0; });
    $('#refresh-reviews').disabled = Boolean(activeLoad) || busyCards.size > 0;
    syncPagination();
    setButtonPending(button, false);
    card.querySelectorAll('button, textarea').forEach(control => { control.disabled = false; });
    if (dialog) setDialogBusy(dialog, false);
    flushReviewRefresh();
  }
}

export function initializeReviews() {
  if (initialized) return;
  initialized = true;
  pager.hidden = true;
  pager.setAttribute('aria-label', '审核记录分页');
  pageNumber.setAttribute('aria-live', 'polite');
  previous.type = next.type = 'button';
  previous.addEventListener('click', () => loadReviews({ page: currentPage - 1 }));
  next.addEventListener('click', () => loadReviews({ page: currentPage + 1 }));
  pager.append(previous, pageNumber, next);
  content.after(pager);
  document.querySelectorAll('[data-status]').forEach(button => button.addEventListener('click', () => {
    if (activeStatus === button.dataset.status) return;
    const options = [...document.querySelectorAll('[data-status]')].map(tab => tab.dataset.status);
    const direction = Math.sign(options.indexOf(button.dataset.status) - options.indexOf(activeStatus)) || 1;
    activeStatus = button.dataset.status;
    document.querySelectorAll('[data-status]').forEach(tab => { const active = tab === button; tab.classList.toggle('active', active); tab.setAttribute('aria-pressed', String(active)); });
    currentPage = 0;
    reviewsLoaded = false;
    void loadReviews({ switchStatus: true });
    document.dispatchEvent(new CustomEvent('menu:filter-changed', { detail: { scope: 'review', key: activeStatus, direction } }));
  }));
  $('#refresh-reviews').addEventListener('click', () => loadReviews({ manual: true }));
  $('#approve-delete-form').addEventListener('submit', event => {
    event.preventDefault();
    if (deleteApproval) decide(deleteApproval.submission, 'approve', deleteApproval.card, $('#approve-delete-submit'), deleteDialog);
  });
}
