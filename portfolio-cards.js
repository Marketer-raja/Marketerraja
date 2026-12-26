// Draws the portfolio card stacks and popup from Firestore (managed in admin.html).
import { CASES, PAGE } from '/portfolio-data.js';

const popup = document.getElementById('case-popup');
const $ = id => document.getElementById(id);

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = String(text);
  return node;
}
const initials = name => String(name || '?').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const safeImage = src => typeof src === 'string' && /^(data:image\/|https:\/\/|\/)/.test(src);

function picture(item, parent) {
  if (safeImage(item.image)) {
    const img = el('img');
    img.src = item.image;
    img.alt = `${item.name} campaign, ${item.duration || ''}`;
    img.loading = 'lazy';
    parent.append(img);
  } else {
    parent.append(el('span', '', initials(item.name)));
  }
}

function bar(item, extra) {
  const row = el('span', 'cs-bar');
  const who = el('span');
  who.append(el('span', 'cs-name', item.name), el('span', 'cs-dur', item.duration || ''));
  row.append(who, extra);
  return row;
}

function close(card) {
  card.classList.remove('open');
  card.querySelector('.cs-front').inert = false;
  card.querySelector('.cs-back').inert = true;
}

function card(item) {
  const box = el('div', 'cs-card');
  const inner = el('div', 'cs-inner');

  const front = el('button', 'cs-face cs-front');
  front.type = 'button';
  const figure = el('span', 'cs-fig');
  figure.append(el('b', '', item.headline || ''), el('small', '', item.headlineLabel || ''));
  const pic = el('span', 'cs-pic');
  picture(item, pic);
  front.append(bar(item, figure), pic);

  const back = el('div', 'cs-face cs-back');
  back.inert = true;
  const flip = el('button', 'cs-flip', 'Flip back');
  flip.type = 'button';
  const open = el('button', 'cs-pic');
  open.type = 'button';
  open.setAttribute('aria-label', `Open the full ${item.name} story`);
  picture(item, open);
  open.append(el('em', '', 'Tap image for full story'));
  back.append(bar(item, flip), open, el('p', 'cs-foot-line', item.summary || ''));

  front.addEventListener('click', () => {
    document.querySelectorAll('.cs-card.open').forEach(close);
    box.classList.add('open');
    front.inert = true;
    back.inert = false;
    flip.focus({ preventScroll: true });
  });
  flip.addEventListener('click', () => { close(box); front.focus({ preventScroll: true }); });
  open.addEventListener('click', () => show(item));

  inner.append(front, back);
  box.append(inner);
  return box;
}

function show(item) {
  $('cp-kind').textContent = item.industry || '';
  $('cp-title').textContent = item.name;
  $('cp-dur').textContent = item.duration || '';
  $('cp-sum').textContent = item.summary || '';
  $('cp-image').replaceChildren();
  picture(item, $('cp-image'));
  $('cp-facts').replaceChildren(...(item.metrics || []).map(m => {
    const d = el('div');
    d.append(el('dt', '', m.label), el('dd', '', m.value));
    return d;
  }));
  $('cp-story').replaceChildren(...(item.story || []).flatMap(p => [el('h4', '', p.title), el('p', '', p.text)]));
  popup.showModal();
  popup.scrollTop = 0;
  document.body.style.overflow = 'hidden';
}

popup.querySelector('.cp-close').addEventListener('click', () => popup.close());
popup.addEventListener('click', e => { if (e.target === popup) popup.close(); });
popup.addEventListener('close', () => { document.body.style.overflow = ''; });
document.addEventListener('click', e => {
  if (!e.target.closest('.cs-card') && !e.target.closest('dialog')) document.querySelectorAll('.cs-card.open').forEach(close);
});

function renderCards(items) {
  document.querySelectorAll('.cstack').forEach(stack => {
    const list = items.filter(i => i.section === stack.dataset.section && i.published !== false)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    stack.replaceChildren(...list.map(card));
  });
}

const lines = text => String(text || '').split('\n').map(l => l.trim()).filter(Boolean)
  .map(l => l.split('|').map(c => c.trim()));

function renderPage(page) {
  for (const [key, text] of Object.entries(page.stats || {})) {
    const grid = document.querySelector(`[data-stats="${key}"]`);
    if (!grid) continue;
    grid.replaceChildren(...lines(text).map(([num, label]) => {
      const item = el('div', 'port-stat-item');
      item.append(el('span', 'port-stat-num', num), el('span', 'port-stat-label', label || ''));
      return item;
    }));
  }
  for (const [key, data] of Object.entries(page.tables || {})) {
    const block = document.querySelector(`[data-table="${key}"]`);
    if (!block) continue;
    const [head = [], ...rows] = lines(data.rows);
    block.querySelector('.port-camp-name').textContent = data.title || '';
    block.querySelector('.port-note').textContent = data.note || '';
    const headRow = el('tr');
    headRow.append(...head.map(c => el('th', '', c)));
    block.querySelector('thead').replaceChildren(headRow);
    block.querySelector('tbody').replaceChildren(...rows.map(r => {
      const tr = el('tr');
      tr.append(...r.map((c, i) => el('td', i === r.length - 1 ? 'td-cost' : '', c)));
      return tr;
    }));
  }
}

async function start() {
  let cases, page, done = false;
  const backup = () => { if (!done) { done = true; renderCards(CASES); } };
  const timer = setTimeout(backup, 6000);
  const draw = () => {
    if (cases === undefined || page === undefined) return;
    clearTimeout(timer);
    done = true;
    // Until something is added in the admin panel, show the starting content.
    renderCards(cases.length || page?.managed ? cases : CASES);
    if (page) renderPage(page);
  };
  const fail = error => { console.error('Unable to load portfolio:', error); clearTimeout(timer); backup(); };
  try {
    const { db } = await import('/firebase-config.js');
    const { collection, doc, query, orderBy, onSnapshot } = await import('https://www.gstatic.com/firebasejs/10.11.0/firebase-firestore.js');
    onSnapshot(query(collection(db, 'portfolio'), orderBy('timestamp', 'desc')), snap => {
      cases = [];
      snap.forEach(d => { const data = d.data(); if (data.type === 'case') cases.push(data); });
      draw();
    }, fail);
    onSnapshot(doc(db, 'portfolio', 'page-content'), snap => { page = snap.exists() ? snap.data() : null; draw(); }, fail);
  } catch (error) {
    fail(error);
  }
}
start();
