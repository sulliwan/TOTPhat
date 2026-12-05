// TOTPhat UI: list, search, tag filters, copy, countdown rings, edit panel.

// ---------- Placeholder data ----------

const TAGS = {
  work:     { label: 'Work',     color: '#5aa2ff' },
  personal: { label: 'Personal', color: '#3ddc97' },
  finance:  { label: 'Finance',  color: '#f5b83d' },
  dev:      { label: 'Dev',      color: '#b18cff' },
  email:    { label: 'Email',    color: '#ff7a8a' },
};

const ENTRIES = [
  { id: 1,  issuer: 'GitHub',     account: 'alex@github.com',      code: '482913', tags: ['work'] },
  { id: 2,  issuer: 'Google',     account: 'alex@gmail.com',       code: '730265', tags: ['personal', 'email'] },
  { id: 3,  issuer: 'AWS',        account: 'alex@work',            code: '159753', tags: ['work', 'dev'] },
  { id: 4,  issuer: 'Cloudflare', account: 'ops@totphat.dev',      code: '604827', tags: ['dev'] },
  { id: 5,  issuer: 'Stripe',     account: 'finance@totphat.dev',  code: '918462', tags: ['finance'] },
  { id: 6,  issuer: 'Dropbox',    account: 'alex@github.com',      code: '275139', tags: ['personal'] },
  { id: 7,  issuer: 'Slack',      account: 'alex@work',            code: '536780', tags: ['work'] },
  { id: 8,  issuer: 'Proton Mail', account: 'alex@proton.me',      code: '849216', tags: ['personal', 'email'] },
  { id: 9,  issuer: 'Figma',      account: 'alex@work',            code: '163058', tags: ['work', 'dev'] },
  { id: 10, issuer: 'Coinbase',   account: 'alex@gmail.com',       code: '720945', tags: ['finance'] },
];

const PERIOD = 30; // TOTP time step in seconds.
const RING_RADIUS = 18;
const RING_CIRC = 2 * Math.PI * RING_RADIUS;

// ---------- State ----------

let activeTag = 'all';
let query = '';

// ---------- Element references ----------

const $ = (sel) => document.querySelector(sel);

const codeList = $('#code-list');
const tagList = $('#tag-list');
const searchInput = $('#search');
const emptyState = $('#empty-state');
const clearFiltersBtn = $('#clear-filters');
const toast = $('#toast');

const sidebar = $('#sidebar');
const backdrop = $('#backdrop');
const filterToggle = $('#filter-toggle');

const editPanel = $('#edit-panel');
const editBackdrop = $('#edit-backdrop');
const editTitle = $('#edit-title');
const editSub = $('#edit-sub');
const editClose = $('#edit-close');

// Cached countdown elements (re-populated on every render).
let ringEls = [];
let secondEls = [];

// ---------- Helpers ----------

function formatCode(code) {
  const s = String(code);
  // Group six-digit codes 3 + 3 for easier reading.
  return s.length === 6 ? s.slice(0, 3) + ' ' + s.slice(3) : s;
}

function tagDot(tagKey) {
  const tag = TAGS[tagKey];
  return `<span class="tag-dot" style="--tag:${tag.color}" title="${tag.label}"></span>`;
}

// ---------- Rendering ----------

function rowHTML(entry) {
  const dots = entry.tags.map(tagDot).join('');
  return `
    <li class="code-row" data-id="${entry.id}">
      <div class="row-id">
        <span class="tag-dots">${dots}</span>
        <span class="row-labels">
          <span class="issuer">${entry.issuer}</span>
          <span class="account">${entry.account}</span>
        </span>
      </div>
      <button class="code-btn" type="button" data-action="copy" data-code="${entry.code}"
              aria-label="Copy code for ${entry.issuer}">
        <span class="code">${formatCode(entry.code)}</span>
      </button>
      <span class="countdown" aria-hidden="true">
        <svg class="ring" viewBox="0 0 44 44">
          <circle class="ring-track" cx="22" cy="22" r="${RING_RADIUS}"></circle>
          <circle class="ring-progress" cx="22" cy="22" r="${RING_RADIUS}"></circle>
        </svg>
        <span class="seconds"></span>
      </span>
      <button class="menu-btn" type="button" data-action="edit"
              aria-label="Edit ${entry.issuer}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="5" r="1.8"></circle>
          <circle cx="12" cy="12" r="1.8"></circle>
          <circle cx="12" cy="19" r="1.8"></circle>
        </svg>
      </button>
    </li>`;
}

function getFiltered() {
  const q = query.trim().toLowerCase();
  return ENTRIES.filter((entry) => {
    const matchesTag = activeTag === 'all' || entry.tags.includes(activeTag);
    const matchesQuery =
      !q ||
      entry.issuer.toLowerCase().includes(q) ||
      entry.account.toLowerCase().includes(q) ||
      entry.tags.some((t) => TAGS[t].label.toLowerCase().includes(q));
    return matchesTag && matchesQuery;
  });
}

function renderList() {
  const items = getFiltered();
  codeList.innerHTML = items.map(rowHTML).join('');
  emptyState.hidden = items.length > 0;
  cacheCountdown();
}

function renderTags() {
  const counts = {};
  for (const entry of ENTRIES) {
    for (const t of entry.tags) counts[t] = (counts[t] || 0) + 1;
  }

  const allItem = `
    <button class="tag-item${activeTag === 'all' ? ' active' : ''}" type="button" data-tag="all">
      <span class="tag-dot all"></span> All codes
      <span class="tag-count">${ENTRIES.length}</span>
    </button>`;

  const tagItems = Object.entries(TAGS)
    .map(([key, tag]) => `
      <button class="tag-item${activeTag === key ? ' active' : ''}" type="button" data-tag="${key}">
        <span class="tag-dot" style="--tag:${tag.color}"></span> ${tag.label}
        <span class="tag-count">${counts[key] || 0}</span>
      </button>`)
    .join('');

  tagList.innerHTML = allItem + tagItems;
}

function render() {
  renderTags();
  renderList();
}

// ---------- Countdown ring ----------

function cacheCountdown() {
  ringEls = Array.from(codeList.querySelectorAll('.ring-progress'));
  secondEls = Array.from(codeList.querySelectorAll('.seconds'));
}

function tick() {
  const now = Date.now() / 1000;
  const elapsed = now % PERIOD;
  const remaining = PERIOD - elapsed;
  const offset = (elapsed / PERIOD) * RING_CIRC;
  const secs = Math.ceil(remaining);

  for (const ring of ringEls) ring.style.strokeDashoffset = offset;
  for (const el of secondEls) el.textContent = secs;

  requestAnimationFrame(tick);
}

// ---------- Copy to clipboard ----------

let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1600);
}

function legacyCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (_) {
    ok = false;
  }
  ta.remove();
  showToast(ok ? 'Code copied' : 'Copy failed');
}

async function copyCode(code) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(code);
      showToast('Code copied');
      return;
    } catch (err) {
      console.warn('Clipboard API failed, falling back:', err);
    }
  }
  legacyCopy(code);
}

// ---------- Sidebar drawer (narrow screens) ----------

function setDrawer(open) {
  sidebar.classList.toggle('open', open);
  backdrop.hidden = !open;
  filterToggle.setAttribute('aria-expanded', String(open));
}

// ---------- Edit slide-over (placeholder) ----------

let lastFocused = null;

function openEdit(entry) {
  editTitle.textContent = 'Edit ' + entry.issuer;
  editSub.textContent = entry.account;
  lastFocused = document.activeElement;
  editPanel.classList.add('open');
  editPanel.removeAttribute('inert');
  editBackdrop.hidden = false;
  editClose.focus();
}

function closeEdit() {
  editPanel.classList.remove('open');
  editPanel.setAttribute('inert', '');
  editBackdrop.hidden = true;
  if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
}

// ---------- Events ----------

searchInput.addEventListener('input', () => {
  query = searchInput.value;
  renderList();
});

tagList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-tag]');
  if (!btn) return;
  activeTag = btn.dataset.tag;
  render();
  // Close the drawer after picking a filter on narrow screens.
  if (sidebar.classList.contains('open')) setDrawer(false);
});

codeList.addEventListener('click', (e) => {
  const copyBtn = e.target.closest('[data-action="copy"]');
  if (copyBtn) {
    copyCode(copyBtn.dataset.code);
    return;
  }
  const editBtn = e.target.closest('[data-action="edit"]');
  if (editBtn) {
    const row = editBtn.closest('.code-row');
    const entry = ENTRIES.find((x) => x.id === Number(row.dataset.id));
    if (entry) openEdit(entry);
  }
});

clearFiltersBtn.addEventListener('click', () => {
  activeTag = 'all';
  query = '';
  searchInput.value = '';
  render();
});

filterToggle.addEventListener('click', () => {
  setDrawer(!sidebar.classList.contains('open'));
});

backdrop.addEventListener('click', () => setDrawer(false));

editClose.addEventListener('click', closeEdit);
editBackdrop.addEventListener('click', closeEdit);

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (editPanel.classList.contains('open')) closeEdit();
  else if (sidebar.classList.contains('open')) setDrawer(false);
});

// ---------- Initial render ----------

render();
requestAnimationFrame(tick);

// ---------- WASM backend bootstrap ----------
// Kept separate from the UI so the layout works even if the module is not
// built yet. Real TOTP generation will hook in here later.

(function initWasm() {
  if (typeof Go === 'undefined') return;
  const go = new Go();

  async function instantiate() {
    const url = 'totphat.wasm';
    if (WebAssembly.instantiateStreaming) {
      try {
        return await WebAssembly.instantiateStreaming(fetch(url), go.importObject);
      } catch (err) {
        console.warn('instantiateStreaming failed, falling back:', err);
      }
    }
    const buffer = await (await fetch(url)).arrayBuffer();
    return WebAssembly.instantiate(buffer, go.importObject);
  }

  instantiate()
    .then(({ instance }) => go.run(instance))
    .catch((err) => console.warn('WASM backend unavailable:', err));
})();

// ---------- Service worker ----------

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js');
  });
}