// app.js - Menú del cliente de RushBurger.
// Vanilla JS con módulos ES. Sin librerías. Animaciones solo con transform y opacity.
import { CATEGORIAS, PRODUCTOS, CONTACTO } from './menu-data.js';
import * as store from './store.js';

// "whatsapp": el pedido se envía al WhatsApp del dueño. "panel": se guarda con store.js y se sigue su estado.
// El valor se cambia en store.js (ORDER_CHANNEL).
const VIA_WHATSAPP = store.ORDER_CHANNEL === 'whatsapp';

/* ------------------------------------------------------------------ utilidades */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const sheetMQ = window.matchMedia('(max-width: 699px)');   // hoja inferior arrastrable
const dockMQ = window.matchMedia('(min-width: 1100px)');   // carrito como panel lateral fijo
const isSheetMode = () => sheetMQ.matches && !dockMQ.matches;

const fmt = (n) => '$' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, a, b) => (n === 1 ? a : b);
const byId = Object.fromEntries(PRODUCTOS.map((p) => [p.id, p]));
const catById = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c]));
const SCROLL = () => (reduced.matches ? 'auto' : 'smooth');
const ico = (name, size = 20) => `<svg class="ico" width="${size}" height="${size}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

function lsGet(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function lsSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* sin almacenamiento */ }
}

/* ------------------------------------------------------------------ estado */
const params = new URLSearchParams(location.search);
const mesaParam = (() => {
  const m = params.get('mesa');
  return m && /^\d{1,3}$/.test(m) && Number(m) > 0 ? Number(m) : null;
})();

let cart = {}; // id -> { cantidad, nota }
(function loadCart() {
  const saved = lsGet('rb_cart', {});
  for (const [id, it] of Object.entries(saved)) {
    if (byId[id] && it && it.cantidad > 0) cart[id] = { cantidad: Math.min(99, it.cantidad | 0), nota: String(it.nota || '') };
  }
})();
const saveCart = () => lsSet('rb_cart', cart);
const cartCount = () => Object.values(cart).reduce((s, i) => s + i.cantidad, 0);
const cartSubtotal = () => Object.entries(cart).reduce((s, [id, i]) => s + byId[id].precio * i.cantidad, 0);

let activeCat = CATEGORIAS[0].id;
let searchMode = false;
let tipo = 'mesa';
let activeOrder = null;
let unsubActive = null;

/* ------------------------------------------------------------------ fotos: esqueleto y "Foto pendiente" */
function phHTML(label) {
  return `<div class="ph" role="img" aria-label="Foto pendiente de ${esc(label)}">${ico('image', 28)}<span>Foto pendiente</span></div>`;
}
function mediaInner(p, eager) {
  if (p.imagen) {
    return `<img src="${esc(p.imagen)}" width="400" height="300" alt="${esc(p.nombre)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${p.fit === 'contain' ? ' class="is-contain"' : ''}>`;
  }
  return phHTML(p.nombre);
}
const mediaClass = (p) => 'media' + (p.imagen ? ' is-loading' : '');

// Quita el esqueleto cuando la imagen carga (o falla: entonces se muestra "Foto pendiente").
document.addEventListener('load', (e) => {
  const img = e.target;
  if (img && img.tagName === 'IMG') { const m = img.closest('.media'); if (m) m.classList.remove('is-loading'); }
}, true);
document.addEventListener('error', (e) => {
  const img = e.target;
  if (!img || img.tagName !== 'IMG') return;
  const m = img.closest('.media');
  if (!m) return;
  m.classList.remove('is-loading');
  img.remove();
  m.insertAdjacentHTML('beforeend', phHTML(img.alt || 'producto'));
}, true);
function settleImages(root = document) {
  $$('.media.is-loading img', root).forEach((img) => { if (img.complete && img.naturalWidth) img.closest('.media').classList.remove('is-loading'); });
}
// Red de seguridad: el esqueleto nunca esconde una foto para siempre.
setTimeout(() => $$('.media.is-loading').forEach((m) => m.classList.remove('is-loading')), 8000);

/* ------------------------------------------------------------------ productos */
// Sobre la foto va el botón + solo mientras el producto no está en el pedido.
// Con cantidad > 0 la foto queda libre y el control − n + vive en la línea del precio.
function controlHTML(p) {
  const n = cart[p.id] ? cart[p.id].cantidad : 0;
  if (n) return '';
  return `<button type="button" class="add-btn" data-act="add" data-id="${p.id}" aria-label="Agregar ${esc(p.nombre)} al pedido">${ico('plus', 22)}</button>`;
}
function inlineHTML(p) {
  const n = cart[p.id] ? cart[p.id].cantidad : 0;
  if (!n) return '';
  return `<div class="qty" role="group" aria-label="Cantidad de ${esc(p.nombre)}">
    <button type="button" data-act="dec" data-id="${p.id}" aria-label="Quitar uno de ${esc(p.nombre)}">${ico('minus')}</button>
    <output aria-label="${n} en el pedido">${n}</output>
    <button type="button" data-act="inc" data-id="${p.id}" aria-label="Agregar otro ${esc(p.nombre)}">${ico('plus')}</button>
  </div>`;
}

const tagsHTML = (p) => (p.etiquetas || []).map((t) => `<span class="tag ${t === 'Más pedido' ? 'tag-hot' : 'tag-info'}">${esc(t)}</span>`).join('');

function itemHTML(p, eager = false) {
  return `<article class="item" data-id="${p.id}">
    <div class="item-text">
      <h3 class="item-name"><button type="button" class="item-open" data-open="${p.id}" aria-haspopup="dialog">${esc(p.nombre)}</button></h3>
      <p class="item-desc">${esc(p.descripcion)}</p>
      <div class="item-meta"><div class="price-row"><span class="price">${fmt(p.precio)}</span><div class="ctl-inline" data-ctl-inline="${p.id}">${inlineHTML(p)}</div></div>${tagsHTML(p) ? `<div class="tags">${tagsHTML(p)}</div>` : ''}</div>
    </div>
    <div class="item-media">
      <div class="${mediaClass(p)}">${mediaInner(p, eager)}</div>
      <div class="ctl" data-ctl="${p.id}">${controlHTML(p)}</div>
    </div>
  </article>`;
}

function featHTML(p, eager = false) {
  return `<article class="feat" data-id="${p.id}">
    <span class="tag tag-hot feat-tag">Más pedido</span>
    <div class="item-media">
      <div class="${mediaClass(p)}">${mediaInner(p, eager)}</div>
      <div class="ctl" data-ctl="${p.id}">${controlHTML(p)}</div>
    </div>
    <div class="feat-body">
      <h3 class="item-name"><button type="button" class="item-open" data-open="${p.id}" aria-haspopup="dialog">${esc(p.nombre)}</button></h3>
      <div class="price-row"><span class="price">${fmt(p.precio)}</span><div class="ctl-inline" data-ctl-inline="${p.id}">${inlineHTML(p)}</div></div>
    </div>
  </article>`;
}

function refreshControls(id, focusAct, pop = false) {
  const p = byId[id];
  const inl = $$(`[data-ctl-inline="${id}"]`);
  const photo = $$(`[data-ctl="${id}"]`);
  const hadFocus = [...inl, ...photo].some((b) => b.contains(document.activeElement));
  const popIn = (el) => {
    if (pop && !reduced.matches && el && el.animate) el.animate([{ transform: 'scale(0.9)' }, { transform: 'scale(1.04)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 250, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  };
  photo.forEach((box) => { box.innerHTML = controlHTML(p); });
  inl.forEach((box) => { box.innerHTML = inlineHTML(p); popIn(box.firstElementChild); });
  if (hadFocus || focusAct) {
    const act = focusAct || 'inc';
    const find = (boxes, sel) => { for (const box of boxes) { const t = $(sel, box); if (t) return t; } return null; };
    const target = find(inl, `[data-act="${act}"]`) || find(photo, `[data-act="${act}"]`) || find(photo, 'button') || find(inl, 'button');
    if (target) target.focus({ preventScroll: true });
  }
}

/* ------------------------------------------------------------------ paneles y pestañas */
const chipsEl = $('#chips');
const chipsScroll = $('#chips-scroll');
const indicator = $('#chips-indicator');
const panelsEl = $('#panels');
const resultsEl = $('#search-results');
const statusEl = $('#menu-status');
const featuredEl = $('#featured');

function buildFeatured() {
  const hot = PRODUCTOS.filter((p) => (p.etiquetas || []).includes('Más pedido'));
  if (!hot.length) { featuredEl.hidden = true; return; }
  $('#featured-list').innerHTML = hot.map((p, i) => featHTML(p, i === 0)).join('');
  featuredEl.hidden = searchMode;
}

function buildPanels() {
  CATEGORIAS.forEach((c, ci) => {
    const items = PRODUCTOS.filter((p) => p.categoria === c.id);
    const next = CATEGORIAS[ci + 1];
    let body = '';
    if (c.grupos) {
      body = c.grupos.map((g) => `<h3 class="group-title">${esc(g)}</h3><div class="list">${items.filter((p) => p.grupo === g).map((p) => itemHTML(p)).join('')}</div>`).join('');
    } else {
      body = `<div class="list">${items.map((p, i) => itemHTML(p, ci === 0 && i < 3)).join('')}</div>`;
    }
    const nextBtn = next
      ? `<button type="button" class="btn btn-ghost" data-go="${next.id}"><span>Sigue: ${esc(next.nombre)}</span>${ico('arrow')}</button>`
      : `<button type="button" class="btn btn-ghost" data-go="__fin"><span>Ver mi pedido</span>${ico('arrow')}</button>`;
    const panel = document.createElement('section');
    panel.className = 'panel';
    panel.id = 'panel-' + c.id;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', 'tab-' + c.id);
    panel.hidden = c.id !== activeCat;
    panel.innerHTML = `<div class="panel-head"><h2>${esc(c.nombre)}</h2><span class="panel-count">${items.length} productos</span></div>
      ${c.nota ? `<p class="panel-note">${esc(c.nota)}</p>` : ''}
      ${body}
      <div class="next-cat">${nextBtn}</div>`;
    panelsEl.appendChild(panel);

    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.id = 'tab-' + c.id;
    chip.dataset.cat = c.id;
    chip.setAttribute('role', 'tab');
    chip.setAttribute('aria-controls', 'panel-' + c.id);
    chip.setAttribute('aria-selected', c.id === activeCat ? 'true' : 'false');
    chip.tabIndex = c.id === activeCat ? 0 : -1;
    chip.textContent = c.nombre;
    chipsEl.appendChild(chip);
  });
}

function moveIndicator() {
  const chip = $(`.chip[aria-selected="true"]`, chipsEl);
  if (!chip || searchMode) { indicator.style.transform = 'translateX(0) scaleX(0)'; return; }
  indicator.style.transform = `translateX(${chip.offsetLeft}px) scaleX(${chip.offsetWidth / 100})`;
}

function centerChip(chip, instant) {
  const left = chip.offsetLeft - (chipsScroll.clientWidth - chip.offsetWidth) / 2;
  chipsScroll.scrollTo({ left: Math.max(0, left), behavior: instant || reduced.matches ? 'auto' : 'smooth' });
}

function scrollToMenu(onlyIfAbove) {
  const menu = $('#menu');
  const chipsH = $('#chips-bar').offsetHeight;
  const top = menu.getBoundingClientRect().top;
  if (onlyIfAbove && top >= chipsH - 1) return;
  menu.scrollIntoView({ behavior: SCROLL(), block: 'start' });
}

function selectCategory(id, { scroll = 'always', instant = false, focusChip = false } = {}) {
  if (!catById[id]) return;
  if (searchMode) clearSearch(false);
  activeCat = id;
  $$('.chip', chipsEl).forEach((c) => {
    const on = c.dataset.cat === id;
    c.setAttribute('aria-selected', on ? 'true' : 'false');
    c.tabIndex = on ? 0 : -1;
  });
  $$('.panel[role="tabpanel"]', panelsEl).forEach((p) => { p.hidden = p.id !== 'panel-' + id; });
  const chip = $(`#tab-${id}`);
  if (instant) indicator.classList.add('no-anim');
  moveIndicator();
  if (instant) { void indicator.offsetWidth; indicator.classList.remove('no-anim'); }
  centerChip(chip, instant);
  if (focusChip) chip.focus({ preventScroll: true });
  try { history.replaceState(null, '', location.pathname + location.search + '#' + id); } catch { /* ignorar */ }
  const n = PRODUCTOS.filter((p) => p.categoria === id).length;
  statusEl.textContent = `${catById[id].nombre}: ${n} productos`;
  if (scroll === 'always') scrollToMenu(false);
  else if (scroll === 'above') scrollToMenu(true);
}

chipsEl.addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (chip) selectCategory(chip.dataset.cat, { scroll: 'always' });
});
chipsEl.addEventListener('keydown', (e) => {
  const tabs = $$('.chip', chipsEl);
  const cur = tabs.findIndex((t) => t === document.activeElement);
  if (cur < 0) return;
  let to = -1;
  if (e.key === 'ArrowRight') to = (cur + 1) % tabs.length;
  else if (e.key === 'ArrowLeft') to = (cur - 1 + tabs.length) % tabs.length;
  else if (e.key === 'Home') to = 0;
  else if (e.key === 'End') to = tabs.length - 1;
  if (to < 0) return;
  e.preventDefault();
  selectCategory(tabs[to].dataset.cat, { scroll: 'none', focusChip: true });
});

// Botón "Sigue: ..." al final de cada categoría
panelsEl.addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]');
  if (!go) return;
  const dest = go.dataset.go;
  if (dest === '__fin') {
    if (cartCount() > 0) openSheet(go);
    else selectCategory(CATEGORIAS[0].id, { scroll: 'always' });
  } else selectCategory(dest, { scroll: 'always' });
});

// Deslizar con el dedo entre categorías (un gesto horizontal claro)
(function swipe() {
  let sx = 0, sy = 0, st = 0, ok = false;
  panelsEl.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    ok = e.touches.length === 1 && t.clientX > 28 && !e.target.closest('input');
    sx = t.clientX; sy = t.clientY; st = Date.now();
  }, { passive: true });
  panelsEl.addEventListener('touchend', (e) => {
    if (!ok || searchMode) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 1.8 || Date.now() - st > 600) return;
    const i = CATEGORIAS.findIndex((c) => c.id === activeCat);
    const j = dx < 0 ? i + 1 : i - 1;
    if (j >= 0 && j < CATEGORIAS.length) selectCategory(CATEGORIAS[j].id, { scroll: 'above' });
  }, { passive: true });
})();

/* ------------------------------------------------------------------ buscador */
const searchInput = $('#search');
const searchClear = $('#search-clear');
let searchScrolled = false;

function matches(p, words) {
  const hay = norm([p.nombre, p.descripcion, (p.etiquetas || []).join(' '), catById[p.categoria].nombre, p.grupo || ''].join(' '));
  return words.every((w) => hay.includes(w));
}

function runSearch(raw) {
  const q = raw.trim();
  searchClear.hidden = !raw;
  if (!q) { clearSearch(false); return; }
  const words = norm(q).split(/\s+/).filter(Boolean);
  const found = PRODUCTOS.filter((p) => matches(p, words));
  searchMode = true;
  featuredEl.hidden = true;
  $$('.panel[role="tabpanel"]', panelsEl).forEach((p) => { p.hidden = true; });
  $$('.chip', chipsEl).forEach((c) => c.setAttribute('aria-selected', 'false'));
  moveIndicator();
  resultsEl.hidden = false;
  if (!found.length) {
    resultsEl.innerHTML = `<div class="empty">
      <h2>Nada por aquí</h2>
      <p>No encontramos «${esc(q)}». Revisa la ortografía o prueba con otra palabra, por ejemplo: burger, pollo, patacón, cerveza.</p>
      <div class="empty-suggest">${CATEGORIAS.map((c) => `<button type="button" class="chip chip-plain" data-cat="${c.id}">${esc(c.nombre)}</button>`).join('')}</div>
      <div class="empty-actions">
        <button type="button" class="btn btn-ghost" id="empty-clear">Borrar búsqueda</button>
        <a class="btn btn-primary" href="https://wa.me/${CONTACTO.whatsapp}?text=${encodeURIComponent('Hola RushBurger, quiero preguntar por: ' + q)}" target="_blank" rel="noopener">Preguntar por WhatsApp</a>
      </div></div>`;
    statusEl.textContent = `Sin resultados para ${q}`;
  } else {
    const groups = CATEGORIAS.map((c) => ({ c, items: found.filter((p) => p.categoria === c.id) })).filter((g) => g.items.length);
    resultsEl.innerHTML = `<div class="panel-head"><h2>Resultados</h2><span class="panel-count">${found.length} ${plural(found.length, 'producto', 'productos')}</span></div>` +
      groups.map((g) => `<h3 class="group-title search-group-title">${esc(g.c.nombre)}</h3><div class="list">${g.items.map((p) => itemHTML(p)).join('')}</div>`).join('');
    statusEl.textContent = `${found.length} ${plural(found.length, 'resultado', 'resultados')} para ${q}`;
    settleImages(resultsEl);
  }
  if (!searchScrolled) { searchScrolled = true; scrollToMenu(false); }
}

function clearSearch(focusInput) {
  const was = searchMode;
  searchMode = false;
  searchScrolled = false;
  searchInput.value = '';
  searchClear.hidden = true;
  resultsEl.hidden = true;
  resultsEl.innerHTML = '';
  if (was) {
    featuredEl.hidden = !$('#featured-list').children.length;
    $$('.panel[role="tabpanel"]', panelsEl).forEach((p) => { p.hidden = p.id !== 'panel-' + activeCat; });
    $$('.chip', chipsEl).forEach((c) => {
      const on = c.dataset.cat === activeCat;
      c.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    moveIndicator();
    statusEl.textContent = 'Búsqueda borrada';
  }
  if (focusInput) searchInput.focus();
}

searchInput.addEventListener('input', () => runSearch(searchInput.value));
searchClear.addEventListener('click', () => clearSearch(true));
$('#search-form').addEventListener('submit', (e) => { e.preventDefault(); searchInput.blur(); scrollToMenu(false); });
(function searchWatch() {
  if (!('IntersectionObserver' in window)) return;
  const bar = $('#chips-bar');
  new IntersectionObserver(([e]) => { bar.classList.toggle('search-out', !e.isIntersecting && e.boundingClientRect.bottom < 0); }).observe($('#search-form'));
})();
$('#chips-search').addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: SCROLL() });
  searchInput.focus({ preventScroll: true });
});
resultsEl.addEventListener('click', (e) => {
  if (e.target.closest('#empty-clear')) { clearSearch(true); return; }
  const chip = e.target.closest('.chip');
  if (chip) selectCategory(chip.dataset.cat, { scroll: 'always' });
});

/* ------------------------------------------------------------------ carrito */
const cartbar = $('#cartbar');
const cartbarBtn = $('#cartbar-btn');
const cartbarCount = $('#cartbar-count');
const cartbarSum = $('#cartbar-sum');

function updateBar() {
  const n = cartCount();
  const total = cartSubtotal();
  const show = n > 0;
  cartbar.dataset.visible = show ? 'true' : 'false';
  cartbarBtn.tabIndex = show ? 0 : -1;
  document.body.dataset.cart = show ? '1' : '0';
  cartbarCount.textContent = n;
  cartbarSum.innerHTML = show ? `<span class="s-n">${n} ${plural(n, 'producto', 'productos')}</span><span class="s-t">${fmt(total)}</span>` : '';
}

function bump() {
  if (reduced.matches) return;
  cartbarCount.classList.remove('bump');
  void cartbarCount.offsetWidth;
  cartbarCount.classList.add('bump');
}

function setQty(id, n, { focusAct = null, fromSheet = false } = {}) {
  n = Math.max(0, Math.min(99, n));
  const prev = cart[id] ? cart[id].cantidad : 0;
  if (n === 0) delete cart[id];
  else cart[id] = { cantidad: n, nota: cart[id] ? cart[id].nota : '' };
  saveCart();
  refreshControls(id, focusAct, n > prev);
  updateBar();
  if (n > prev) bump();
  if (!sheetRoot.hidden) renderSheet(fromSheet ? { keep: { act: focusAct, id } } : {});
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || !b.dataset.id) return;
  const id = b.dataset.id;
  const cur = cart[id] ? cart[id].cantidad : 0;
  const act = b.dataset.act;
  const fromSheet = !!b.closest('#sheet');
  if (act === 'add') setQty(id, 1, { focusAct: 'inc' });
  else if (act === 'inc') setQty(id, cur + 1, { focusAct: 'inc', fromSheet });
  else if (act === 'dec') setQty(id, cur - 1, { focusAct: cur - 1 > 0 ? 'dec' : 'add', fromSheet });
});

cartbarBtn.addEventListener('click', () => openSheet(cartbarBtn));

/* ------------------------------------------------------------------ capas (hojas inferiores y modales) */
const sheetRoot = $('#sheet-root');
const sheet = $('#sheet');
const sheetHead = $('#sheet-head');
const itemsEl = $('#cart-items');
const form = $('#order-form');
const cliente = lsGet('rb_cliente', {});

function focusables(root) {
  return $$('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), [tabindex]:not([tabindex="-1"])', root)
    .filter((el) => !el.closest('[hidden]') && el.offsetParent !== null);
}

function trapTab(e, root) {
  if (e.key !== 'Tab') return;
  const f = focusables(root);
  if (!f.length) { e.preventDefault(); root.focus(); return; }
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || document.activeElement === root)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

function setBackgroundInert(on) {
  const targets = [$('#app'), cartbar];
  if (dockMQ.matches) targets.push(sheetRoot);
  targets.forEach((el) => { if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); });
  document.body.classList.toggle('is-locked', on);
}

function makeLayer(root, panel) {
  let last = null;
  let timer = null;
  return {
    open(opener) {
      last = opener || document.activeElement;
      clearTimeout(timer);
      root.hidden = false;
      void root.offsetWidth;
      root.classList.add('open');
      setBackgroundInert(true);
      panel.focus({ preventScroll: true });
    },
    close({ immediate = false, restore = true } = {}) {
      if (root.hidden) return;
      root.classList.remove('open');
      if (!root.classList.contains('docked')) setBackgroundInert(false);
      const done = () => { root.hidden = true; panel.style.transform = ''; panel.classList.remove('dragging'); };
      clearTimeout(timer);
      if (immediate || reduced.matches) done(); else timer = setTimeout(done, 320);
      if (restore && last && document.contains(last) && last.offsetParent !== null) last.focus({ preventScroll: true });
      else if (restore) cartbarBtn.focus({ preventScroll: true });
    },
  };
}

// Arrastrar hacia abajo para cerrar (solo hoja inferior en móvil). Sigue al dedo 1:1; un gesto rápido basta.
function enableDrag(panel, handles, onClose) {
  let startY = 0, dy = 0, t0 = 0, active = false, pid = null;
  handles.forEach((h) => {
    h.addEventListener('pointerdown', (e) => {
      if (!isSheetMode() || active || e.target.closest('button, input') || (e.pointerType === 'mouse' && e.button !== 0)) return;
      active = true; pid = e.pointerId; startY = e.clientY; dy = 0; t0 = performance.now();
      try { h.setPointerCapture(pid); } catch { /* sin captura */ }
      panel.classList.add('dragging');
    });
    h.addEventListener('pointermove', (e) => {
      if (!active || e.pointerId !== pid) return;
      const raw = e.clientY - startY;
      dy = raw < 0 ? raw * 0.15 : raw; // fricción hacia arriba
      panel.style.transform = `translateY(${dy}px)`;
    });
    const end = (e) => {
      if (!active || e.pointerId !== pid) return;
      active = false;
      const v = dy / Math.max(1, performance.now() - t0);
      panel.classList.remove('dragging');
      if (dy > 110 || (v > 0.5 && dy > 24)) onClose();
      else panel.style.transform = '';
    };
    h.addEventListener('pointerup', end);
    h.addEventListener('pointercancel', end);
  });
}

/* ------------------------------------------------------------------ hoja del carrito */
const sheetLayer = makeLayer(sheetRoot, sheet);

function thumbHTML(p) {
  return `<div class="${mediaClass(p)}">${mediaInner(p, false)}</div>`;
}

function renderSheet({ keep = null } = {}) {
  const ids = Object.keys(cart);
  const empty = ids.length === 0;
  $('#cart-empty').hidden = !empty;
  form.hidden = empty;
  $('#sheet-title').textContent = empty ? 'Tu pedido' : `Tu pedido (${cartCount()})`;
  itemsEl.innerHTML = ids.map((id) => {
    const p = byId[id], it = cart[id];
    return `<li class="ci" data-id="${id}">
      <div class="ci-thumb">${thumbHTML(p)}</div>
      <div><p class="ci-name">${esc(p.nombre)}</p><p class="ci-price">${fmt(p.precio * it.cantidad)}</p></div>
      <div class="qty qty-sm" role="group" aria-label="Cantidad de ${esc(p.nombre)}">
        <button type="button" data-act="dec" data-id="${id}" aria-label="Quitar uno de ${esc(p.nombre)}">${ico('minus', 18)}</button>
        <output aria-label="${it.cantidad} en el pedido">${it.cantidad}</output>
        <button type="button" data-act="inc" data-id="${id}" aria-label="Agregar otro ${esc(p.nombre)}">${ico('plus', 18)}</button>
      </div>
      <div class="ci-note"><label class="sr-only" for="nota-${id}">Nota para ${esc(p.nombre)}</label>
        <input id="nota-${id}" type="text" data-note="${id}" maxlength="80" placeholder="Nota: sin cebolla, poca sal" value="${esc(it.nota)}"></div>
    </li>`;
  }).join('');
  settleImages(itemsEl);
  if (keep) {
    const t = $(`#sheet [data-act="${keep.act || 'inc'}"][data-id="${keep.id}"]`) || $('#sheet .ci .qty button');
    (t || sheet).focus({ preventScroll: true });
  }
  updateTotals();
}

itemsEl.addEventListener('input', (e) => {
  const id = e.target.dataset && e.target.dataset.note;
  if (id && cart[id]) { cart[id].nota = e.target.value; saveCart(); }
});

function updateTotals() {
  const sub = cartSubtotal();
  const dom = tipo === 'domicilio' && cartCount() ? CONTACTO.costoDomicilio : 0;
  $('#t-sub').textContent = fmt(sub);
  $('#t-dom-row').hidden = !dom;
  $('#t-dom').textContent = fmt(CONTACTO.costoDomicilio);
  $('#t-total').textContent = fmt(sub + dom);
  const btn = $('#submit-order');
  btn.disabled = cartCount() === 0;
  if (!btn.dataset.busy) {
    if (VIA_WHATSAPP) btn.innerHTML = `${ico('chat', 20)}<span>Enviar pedido por WhatsApp</span>`;
    else btn.textContent = cartCount() ? `Enviar pedido · ${fmt(sub + dom)}` : 'Enviar pedido';
  }
}

function applyTipo() {
  const dom = tipo === 'domicilio';
  $('#f-mesa').hidden = !!mesaParam || dom;
  $('#f-domicilio').hidden = !dom;
  $('#l-nombre').textContent = dom ? 'Nombre' : 'Tu nombre (opcional)';
  $('#tipo-mesa').checked = !dom;
  $('#tipo-domicilio').checked = dom;
  updateTotals();
}

(function initForm() {
  if (mesaParam) {
    $('#seg').hidden = true;
    const mf = $('#mesa-fixed');
    mf.hidden = false;
    mf.innerHTML = `${ico('utensils', 18)}<span>Tu pedido llega a la mesa ${mesaParam}</span>`;
    const badge = $('#mesa-badge');
    badge.hidden = false;
    badge.innerHTML = `${ico('utensils', 14)}Mesa ${mesaParam}`;
    badge.style.display = 'inline-flex';
    badge.style.alignItems = 'center';
    badge.style.gap = '6px';
  } else if (cliente.tipo === 'domicilio') {
    tipo = 'domicilio';
  }
  if (cliente.nombre) $('#f-nombre').value = cliente.nombre;
  if (cliente.telefono) $('#f-tel').value = cliente.telefono;
  if (cliente.direccion) $('#f-dir').value = cliente.direccion;
  if (!mesaParam && cliente.mesa) $('#mesa-num').value = cliente.mesa;
  applyTipo();
  $$('input[name="tipo"]').forEach((r) => r.addEventListener('change', () => { tipo = r.value; applyTipo(); }));
})();

function openSheet(opener) {
  clearErrors();
  renderSheet();
  if (dockMQ.matches) { sheet.focus({ preventScroll: true }); return; }
  sheetLayer.open(opener);
}
function closeSheet(opts) { if (dockMQ.matches) return; sheetLayer.close(opts); }

$('#sheet-close').addEventListener('click', () => closeSheet());
$('#sheet-backdrop').addEventListener('click', () => closeSheet());
sheet.addEventListener('keydown', (e) => { if (!dockMQ.matches) trapTab(e, sheet); });
enableDrag(sheet, [sheetHead], () => closeSheet());

// En escritorio el carrito es un panel fijo siempre visible; en el resto es una hoja.
function syncDock() {
  const docked = dockMQ.matches;
  if (docked) {
    if (!sheetRoot.hidden && !sheetRoot.classList.contains('docked')) { sheetRoot.classList.remove('open'); setBackgroundInert(false); }
    sheetRoot.classList.add('docked', 'open');
    sheetRoot.hidden = false;
    sheet.setAttribute('role', 'complementary');
    sheet.setAttribute('aria-label', 'Tu pedido');
    sheet.removeAttribute('aria-modal');
    sheet.removeAttribute('aria-labelledby');
    renderSheet();
  } else if (sheetRoot.classList.contains('docked')) {
    sheetRoot.classList.remove('docked', 'open');
    sheetRoot.hidden = true;
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'sheet-title');
    sheet.removeAttribute('aria-label');
  }
}
dockMQ.addEventListener('change', syncDock);

/* ------------------------------------------------------------------ ficha del producto */
const pdRoot = $('#pd-root');
const pdEl = $('#pd');
const pdLayer = makeLayer(pdRoot, pdEl);
let pdId = null;
let pdQty = 1;

function updatePDQty() {
  const p = byId[pdId];
  $('#pd-qty').textContent = pdQty;
  $('#pd-dec').disabled = pdQty <= 1;
  $('#pd-dec').style.opacity = pdQty <= 1 ? '0.4' : '';
  $('#pd-add').textContent = `Agregar · ${fmt(p.precio * pdQty)}`;
}

function openProduct(id, opener) {
  const p = byId[id];
  if (!p) return;
  pdId = id;
  pdQty = 1;
  const photo = $('#pd-photo');
  photo.className = mediaClass(p);
  photo.innerHTML = mediaInner(p, true);
  $('#pd-title').textContent = p.nombre;
  $('#pd-price').textContent = fmt(p.precio);
  $('#pd-tags').innerHTML = tagsHTML(p);
  $('#pd-desc').textContent = p.descripcion;
  const inCart = cart[id] ? cart[id].cantidad : 0;
  const incart = $('#pd-incart');
  incart.hidden = !inCart;
  incart.textContent = inCart ? `Ya tienes ${inCart} en tu pedido.` : '';
  $('#pd-note').value = cart[id] ? cart[id].nota : '';
  updatePDQty();
  settleImages(photo);
  pdLayer.open(opener);
  $('.sheet-body', pdEl).scrollTop = 0;
}

function closeProduct(opts) { pdLayer.close(opts); }

document.addEventListener('click', (e) => {
  const open = e.target.closest('[data-open]');
  if (open) openProduct(open.dataset.open, open);
});
$('#pd-close').addEventListener('click', () => closeProduct());
$('#pd-backdrop').addEventListener('click', () => closeProduct());
pdEl.addEventListener('keydown', (e) => trapTab(e, pdEl));
$('#pd-dec').addEventListener('click', () => { if (pdQty > 1) { pdQty--; updatePDQty(); } });
$('#pd-inc').addEventListener('click', () => { if (pdQty < 99) { pdQty++; updatePDQty(); } });
$('#pd-add').addEventListener('click', () => {
  const p = byId[pdId];
  const note = $('#pd-note').value.trim();
  const cur = cart[pdId] ? cart[pdId].cantidad : 0;
  const qty = pdQty;
  setQty(pdId, cur + qty);
  if (cart[pdId] && note) { cart[pdId].nota = note; saveCart(); }
  closeProduct();
  toast(`${qty} × ${p.nombre} en tu pedido`);
});
enableDrag(pdEl, [$('#pd-media')], () => closeProduct());

/* ------------------------------------------------------------------ envío del pedido */
function clearErrors() {
  $$('.field-error').forEach((p) => { p.textContent = ''; });
  $$('#order-form input').forEach((i) => i.removeAttribute('aria-invalid'));
}
function fieldError(inputSel, errSel, msg) {
  const input = $(inputSel);
  input.setAttribute('aria-invalid', 'true');
  input.setAttribute('aria-describedby', errSel.slice(1));
  $(errSel).textContent = msg;
  return input;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();
  if (cartCount() === 0) { $('#err-submit').textContent = 'Agrega al menos un producto.'; return; }
  const nombre = $('#f-nombre').value.trim();
  const tel = $('#f-tel').value.replace(/[\s\-().]/g, '').replace(/^\+?57/, '');
  const dir = $('#f-dir').value.trim();
  const mesaNum = mesaParam || Number($('#mesa-num').value);
  let first = null;
  if (tipo === 'mesa') {
    if (!mesaParam && !(Number.isInteger(mesaNum) && mesaNum >= 1 && mesaNum <= 99)) first = fieldError('#mesa-num', '#err-mesa', 'Escribe tu número de mesa (de 1 a 99).');
  } else {
    if (nombre.length < 2) { const f = fieldError('#f-nombre', '#err-nombre', 'Escribe tu nombre.'); first = first || f; }
    if (!/^\d{10}$/.test(tel)) { const f = fieldError('#f-tel', '#err-tel', 'Escribe un teléfono de 10 dígitos, por ejemplo 3001234567.'); first = first || f; }
    if (dir.length < 6) { const f = fieldError('#f-dir', '#err-dir', 'Escribe la dirección de entrega.'); first = first || f; }
  }
  if (first) { first.focus(); return; }

  if (VIA_WHATSAPP) { sendViaWhatsApp({ tipo, mesa: mesaNum, nombre, tel, dir }); return; }

  const btn = $('#submit-order');
  btn.disabled = true;
  btn.dataset.busy = '1';
  btn.textContent = 'Enviando...';
  try {
    const items = Object.entries(cart).map(([id, it]) => ({ id, nombre: byId[id].nombre, precio: byId[id].precio, cantidad: it.cantidad, nota: it.nota.trim() }));
    const pedido = await store.createOrder({
      tipo,
      mesa: tipo === 'mesa' ? mesaNum : null,
      domicilio: tipo === 'domicilio' ? CONTACTO.costoDomicilio : 0,
      cliente: { nombre, telefono: tipo === 'domicilio' ? tel : '', direccion: tipo === 'domicilio' ? dir : '' },
      items,
    });
    lsSet('rb_cliente', { nombre, telefono: $('#f-tel').value.trim(), direccion: dir, tipo: mesaParam ? undefined : tipo, mesa: mesaParam ? undefined : (tipo === 'mesa' ? mesaNum : cliente.mesa) });
    store.setActiveOrderId(pedido.id);
    const ids = Object.keys(cart);
    cart = {};
    saveCart();
    ids.forEach((id) => refreshControls(id));
    updateBar();
    closeSheet({ immediate: true, restore: false });
    if (dockMQ.matches) renderSheet();
    watchActive(pedido);
    openConfirm(null);
  } catch (err) {
    console.error(err);
    $('#err-submit').textContent = 'No pudimos enviar el pedido. Inténtalo de nuevo o llámanos al ' + CONTACTO.telefono + '.';
  } finally {
    delete btn.dataset.busy;
    updateTotals();
  }
});

/* ------------------------------------------------------------------ pedido por WhatsApp (ORDER_CHANNEL = 'whatsapp') */
// Arma el mensaje que le llega al dueño. Texto plano con el formato de WhatsApp (*negrita*).
function buildWhatsAppMessage({ tipo: t, mesa, nombre, tel, dir, items }) {
  const one = (s) => String(s).replace(/\s+/g, ' ').trim();
  const lines = ['🍔 *Nuevo pedido RushBurger*'];
  if (t === 'mesa') {
    lines.push(`*Mesa ${mesa}*`);
    if (nombre) lines.push(`Nombre: ${one(nombre)}`);
  } else {
    lines.push('*Domicilio*', `Nombre: ${one(nombre)}`, `Teléfono: ${tel}`, `Dirección: ${one(dir)}`);
  }
  lines.push('');
  let sub = 0;
  items.forEach((i) => {
    sub += i.precio * i.cantidad;
    lines.push(`${i.cantidad}x ${i.nombre} — ${fmt(i.precio * i.cantidad)}`);
    if (i.nota) lines.push(`   Nota: ${one(i.nota)}`);
  });
  lines.push('');
  const dom = t === 'domicilio' ? CONTACTO.costoDomicilio : 0;
  if (dom) lines.push(`Domicilio: ${fmt(dom)}`);
  lines.push(`*Total: ${fmt(sub + dom)}*`);
  return { text: lines.join('\n'), total: sub + dom, dom };
}

function renderWaConfirm(d, url, msg) {
  $('#confirm-badge').dataset.state = 'recibido';
  $('#confirm-badge').innerHTML = ico('check', 28);
  $('#confirm-title').textContent = 'Envía tu pedido por WhatsApp';
  $('#confirm-eyebrow').textContent = 'Falta un paso';
  $('#confirm-where').innerHTML = d.tipo === 'mesa'
    ? `${ico('utensils', 16)}<span>Mesa ${esc(d.mesa)}</span>`
    : `${ico('pin', 16)}<span>${esc(d.dir || 'Domicilio')}</span>`;
  const status = $('#confirm-status');
  status.textContent = 'Te abrimos WhatsApp con tu pedido. Envíalo para que la cocina lo reciba.';
  status.classList.remove('is-alert');
  stepsEl.hidden = true;
  stepsEl.innerHTML = '';
  $('#confirm-items').innerHTML = d.items.map((i) => `<li><span>${i.cantidad} × ${esc(i.nombre)}${i.nota ? `<small>Nota: ${esc(i.nota)}</small>` : ''}</span><span>${fmt(i.precio * i.cantidad)}</span></li>`).join('') +
    (msg.dom ? `<li><span>Domicilio</span><span>${fmt(msg.dom)}</span></li>` : '');
  $('#confirm-total').textContent = fmt(msg.total);
  $('#confirm-actions').innerHTML =
    `<a class="btn btn-primary btn-block" id="wa-reopen" href="${esc(url)}">${ico('chat', 20)}<span>Abrir WhatsApp de nuevo</span></a>` +
    `<button type="button" class="btn btn-ghost btn-block" id="wa-new">Hacer otro pedido</button>`;
  $('#wa-new').addEventListener('click', newOrder);
}

function newOrder() {
  const ids = Object.keys(cart);
  cart = {};
  saveCart();
  ids.forEach((id) => refreshControls(id));
  updateBar();
  if (dockMQ.matches) renderSheet();
  closeConfirm();
  window.scrollTo({ top: 0, behavior: SCROLL() });
}

function sendViaWhatsApp({ tipo: t, mesa, nombre, tel, dir }) {
  const items = Object.entries(cart).map(([id, it]) => ({ id, nombre: byId[id].nombre, precio: byId[id].precio, cantidad: it.cantidad, nota: it.nota.trim() }));
  const msg = buildWhatsAppMessage({ tipo: t, mesa, nombre, tel, dir, items });
  // location.href (y no window.open) para que iOS y Android no lo bloqueen como ventana emergente.
  const url = `https://wa.me/${CONTACTO.whatsapp}?text=${encodeURIComponent(msg.text)}`;
  lsSet('rb_cliente', { nombre, telefono: $('#f-tel').value.trim(), direccion: dir, tipo: mesaParam ? undefined : t, mesa: mesaParam ? undefined : (t === 'mesa' ? mesa : cliente.mesa) });
  store.setActiveOrderId(null);
  closeSheet({ immediate: true, restore: false });
  if (dockMQ.matches) renderSheet();
  renderWaConfirm({ tipo: t, mesa, dir, items }, url, msg);
  openWaConfirm();
  window.location.href = url;
}

/* ------------------------------------------------------------------ confirmación y seguimiento */
const confirmEl = $('#confirm');
const stepsEl = $('#steps');
const pill = $('#order-pill');
let confirmOpener = null;

const MSG = {
  recibido: 'Recibimos tu pedido. En un momento empezamos a prepararlo.',
  preparando: 'Estamos preparando tu pedido.',
  listo: (o) => (o.tipo === 'mesa' ? 'Tu pedido está listo. Enseguida te lo llevamos a la mesa.' : 'Tu pedido está listo. Sale hacia tu dirección.'),
  entregado: 'Entregado. ¡Buen provecho!',
  cancelado: 'Tu pedido fue cancelado. Si tienes dudas, llámanos al ' + CONTACTO.telefono + '.',
};
const STEP_DESC = {
  recibido: () => 'Tu pedido llegó a la cocina',
  preparando: () => 'Lo estamos armando',
  listo: (o) => (o.tipo === 'mesa' ? 'Va hacia tu mesa' : 'Sale hacia tu dirección'),
  entregado: () => 'Buen provecho',
};

function renderConfirm(o) {
  if (!o) {
    $('#confirm-num').textContent = '';
    $('#confirm-status').textContent = 'No encontramos este pedido en este dispositivo.';
    stepsEl.innerHTML = '';
    return;
  }
  const cancelado = o.estado === 'cancelado';
  $('#confirm-eyebrow').textContent = o.estado === 'entregado' ? 'Entregado' : cancelado ? 'Pedido cancelado' : 'Seguimiento en vivo';
  $('#confirm-num').textContent = '#' + o.numero;
  const badge = $('#confirm-badge');
  badge.dataset.state = o.estado;
  badge.innerHTML = ico(cancelado ? 'alert' : 'check', 28);
  $('#confirm-where').innerHTML = o.tipo === 'mesa'
    ? `${ico('utensils', 16)}<span>Mesa ${esc(o.mesa)}</span>`
    : `${ico('pin', 16)}<span>${esc(o.cliente.direccion || 'Domicilio')}</span>`;
  const idx = store.ESTADOS.indexOf(o.estado);
  stepsEl.hidden = cancelado;
  stepsEl.innerHTML = store.ESTADOS.map((s, i) => {
    const st = i < idx || o.estado === 'entregado' ? 'done' : i === idx ? 'current' : 'todo';
    const label = store.ESTADO_NOMBRE[s];
    return `<li data-state="${st}"${st === 'current' ? ' aria-current="step"' : ''}><span class="dot" aria-hidden="true">${st === 'done' ? ico('check', 16) : i + 1}</span><span><span class="t-label">${label}<span class="sr-only">${st === 'done' ? ' (listo)' : st === 'current' ? ' (ahora)' : ' (pendiente)'}</span></span>${st === 'todo' ? '' : `<span class="t-desc">${esc(STEP_DESC[s](o))}</span>`}</span></li>`;
  }).join('');
  const m = MSG[o.estado];
  const status = $('#confirm-status');
  status.textContent = typeof m === 'function' ? m(o) : m;
  status.classList.toggle('is-alert', cancelado);
  $('#confirm-items').innerHTML = o.items.map((i) => `<li><span>${i.cantidad} × ${esc(i.nombre)}${i.nota ? `<small>Nota: ${esc(i.nota)}</small>` : ''}</span><span>${fmt(i.precio * i.cantidad)}</span></li>`).join('') +
    (o.domicilio ? `<li><span>Domicilio</span><span>${fmt(o.domicilio)}</span></li>` : '');
  $('#confirm-total').textContent = fmt(o.total);
}

function updatePill() {
  const o = activeOrder;
  if (!o) { pill.hidden = true; return; }
  pill.hidden = false;
  pill.innerHTML = `<span class="live" aria-hidden="true"></span><span class="grow">Pedido #${esc(o.numero)} · ${esc(store.ESTADO_NOMBRE[o.estado])}</span>${ico('chevron', 20)}`;
  pill.setAttribute('aria-label', `Ver mi pedido número ${o.numero}, estado ${store.ESTADO_NOMBRE[o.estado]}`);
}

function watchActive(initial = null) {
  if (unsubActive) { unsubActive(); unsubActive = null; }
  const id = store.getActiveOrderId();
  activeOrder = initial;
  updatePill();
  if (!id) return;
  unsubActive = store.subscribeOrder(id, (o) => {
    if (!o) { store.setActiveOrderId(null); activeOrder = null; updatePill(); if (!confirmEl.hidden) closeConfirm(); return; }
    activeOrder = o;
    updatePill();
    if (!confirmEl.hidden) renderConfirm(o);
  });
}

function openConfirm(opener) {
  if (!activeOrder) return;
  confirmOpener = opener && opener.focus ? opener : document.activeElement;
  renderConfirm(activeOrder);
  confirmEl.hidden = false;
  void confirmEl.offsetWidth;
  confirmEl.classList.add('open');
  setBackgroundInert(true);
  confirmEl.scrollTop = 0;
  confirmEl.focus({ preventScroll: true });
}

function openWaConfirm() {
  confirmOpener = document.activeElement;
  confirmEl.hidden = false;
  void confirmEl.offsetWidth;
  confirmEl.classList.add('open');
  setBackgroundInert(true);
  confirmEl.scrollTop = 0;
  confirmEl.focus({ preventScroll: true });
}

function closeConfirm() {
  if (confirmEl.hidden) return;
  confirmEl.classList.remove('open');
  confirmEl.hidden = true;
  setBackgroundInert(false);
  if (activeOrder && (activeOrder.estado === 'entregado' || activeOrder.estado === 'cancelado')) {
    store.setActiveOrderId(null);
    watchActive();
  }
  const back = confirmOpener && document.contains(confirmOpener) && confirmOpener.offsetParent !== null ? confirmOpener : null;
  (back || $('#menu')).focus({ preventScroll: true });
  confirmOpener = null;
}

$('#confirm-back').addEventListener('click', closeConfirm);
$('#confirm-x').addEventListener('click', closeConfirm);
confirmEl.addEventListener('keydown', (e) => trapTab(e, confirmEl));
pill.addEventListener('click', () => openConfirm(pill));

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!confirmEl.hidden) closeConfirm();
  else if (!pdRoot.hidden) closeProduct();
  else if (!sheetRoot.hidden && !dockMQ.matches) closeSheet();
});

/* ------------------------------------------------------------------ toast */
const toastEl = $('#toast');
let toastTimer = null;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

/* ------------------------------------------------------------------ arranque */
buildFeatured();
buildPanels();
const hash = location.hash.replace('#', '');
if (catById[hash]) {
  activeCat = hash;
  $$('.chip', chipsEl).forEach((c) => { const on = c.dataset.cat === hash; c.setAttribute('aria-selected', String(on)); c.tabIndex = on ? 0 : -1; });
  $$('.panel[role="tabpanel"]', panelsEl).forEach((p) => { p.hidden = p.id !== 'panel-' + hash; });
}
settleImages();
updateBar();
syncDock();
indicator.classList.add('no-anim');
moveIndicator();
void indicator.offsetWidth;
indicator.classList.remove('no-anim');
centerChip($(`#tab-${activeCat}`), true);
if ('ResizeObserver' in window) new ResizeObserver(() => { indicator.classList.add('no-anim'); moveIndicator(); void indicator.offsetWidth; indicator.classList.remove('no-anim'); }).observe(chipsEl);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { indicator.classList.add('no-anim'); moveIndicator(); void indicator.offsetWidth; indicator.classList.remove('no-anim'); });

if (VIA_WHATSAPP) {
  // Sin seguimiento: si quedó un pedido activo de una versión anterior, se olvida para que no reaparezca.
  store.setActiveOrderId(null);
} else {
  watchActive();
}
// Si el cliente recarga la página con un pedido activo, vuelve a ver su estado.
if (!VIA_WHATSAPP && store.getActiveOrderId()) {
  const check = store.subscribeOrder(store.getActiveOrderId(), (o) => {
    check();
    if (o) { activeOrder = o; updatePill(); openConfirm(null); }
  });
}
