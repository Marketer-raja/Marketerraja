// Draws the portfolio card stacks and popup from Firestore (managed in admin.html).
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

function who(item, cls) {
  const box = el('span', cls);
  box.append(el('span', 'cs-name', item.name), el('span', 'cs-dur', item.duration || ''));
  return box;
}

function card(item, open, shut) {
  const box = el('div', 'cs-card');
  const inner = el('div', 'cs-inner');

  const front = el('button', 'cs-face cs-front');
  front.type = 'button';
  const pic = el('span', 'cs-pic');
  picture(item, pic);
  front.append(pic, who(item, 'cs-cap'));

  const back = el('div', 'cs-face cs-back');
  back.inert = true;
  const bar = el('span', 'cs-bar');
  const flip = el('button', 'cs-flip', '✕');
  flip.type = 'button';
  flip.setAttribute('aria-label', 'Flip the card back');
  bar.append(who(item), flip);
  const zoom = el('button', 'cs-pic');
  zoom.type = 'button';
  zoom.setAttribute('aria-label', `Open the full ${item.name} story`);
  picture(item, zoom);
  zoom.append(el('em', '', 'Tap image for details'));
  const line = el('p', 'cs-foot-line');
  if (item.headline) line.append(el('b', '', item.headline), ` ${item.headlineLabel || ''}`);
  else line.textContent = item.summary || '';
  back.append(bar, zoom, line);

  front.addEventListener('click', () => { open(box); flip.focus({ preventScroll: true }); });
  flip.addEventListener('click', () => { shut(); front.focus({ preventScroll: true }); });
  zoom.addEventListener('click', () => show(item));

  inner.append(front, back);
  box.append(inner);
  return box;
}

const decks = [];
const closeAll = () => decks.forEach(d => d.shut());

// One deck: the front card flips on click, the others wait behind it.
function deck(items) {
  const node = el('div', 'deck');
  const stack = el('div', 'deck-stack');
  let top = 0, openBox = null, startX = null, swiped = false;

  function setFace(box, open) {
    box.classList.toggle('open', open);
    box.querySelector('.cs-front').inert = open;
    box.querySelector('.cs-back').inert = !open;
  }
  const shut = () => { if (openBox) setFace(openBox, false); openBox = null; };
  const cards = items.map(item => card(item,
    box => { closeAll(); openBox = box; setFace(box, true); }, shut));
  const n = cards.length;
  const count = el('span', 'deck-count');
  count.setAttribute('aria-live', 'polite');

  function place() {
    cards.forEach((box, i) => {
      const d = (i - top + n) % n;
      box.style.transform = `translateY(${-22 * Math.min(d, 3)}px) scale(${1 - 0.06 * Math.min(d, 3)})`;
      box.style.zIndex = n - d;
      box.style.opacity = d > 3 ? 0 : 1;
      box.style.visibility = d > 3 ? 'hidden' : 'visible';
      box.classList.toggle('behind', d > 0);
      box.querySelector('.cs-front').tabIndex = d ? -1 : 0;
    });
    count.textContent = `${top + 1} / ${n}`;
  }
  const go = i => { shut(); top = (i + n) % n; place(); };

  // A click on a card at the back brings it forward; a swipe changes card.
  stack.addEventListener('click', e => {
    const i = cards.indexOf(e.target.closest('.cs-card'));
    if (!swiped && (i < 0 || i === top)) return;
    e.stopPropagation();
    if (!swiped) go(i);
    swiped = false;
  }, true);
  stack.addEventListener('pointerdown', e => { startX = e.clientX; swiped = false; });
  stack.addEventListener('pointerup', e => {
    const dx = e.clientX - startX;
    if (startX !== null && n > 1 && Math.abs(dx) > 40) { swiped = true; go(top + (dx < 0 ? 1 : -1)); }
    startX = null;
  });

  stack.append(...cards);
  node.append(stack);
  if (n > 1) {
    const nav = el('div', 'deck-nav');
    const button = (text, label, move) => {
      const b = el('button', '', text);
      b.type = 'button';
      b.setAttribute('aria-label', label);
      b.addEventListener('click', e => { e.stopPropagation(); go(top + move); });
      return b;
    };
    nav.append(button('‹', 'Previous campaign', -1), count, button('›', 'Next campaign', 1));
    node.append(nav);
  }
  place();
  return { node, shut };
}

function build(wrap) {
  const items = wrap.items || [];
  for (let i = decks.length - 1; i >= 0; i--) if (decks[i].wrap === wrap) decks.splice(i, 1);
  wrap.replaceChildren();
  if (!items.length) { wrap.append(el('p', 'arc-empty', 'No campaigns added yet.')); return; }
  const one = deck(items);
  one.wrap = wrap;
  decks.push(one);
  wrap.append(one.node);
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
  if (!e.target.closest('.cs-card') && !e.target.closest('dialog')) closeAll();
});

function renderCards(items) {
  document.querySelectorAll('.arc-wrap').forEach(wrap => {
    wrap.items = items.filter(i => i.section === wrap.dataset.section && i.published !== false)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    build(wrap);
  });
}

const lines = text => String(text || '').split('\n').map(l => l.trim()).filter(Boolean)
  .map(l => l.split('|').map(c => c.trim()));

// Figures, tables and intro lines all come from the admin panel. Empty ones stay hidden.
function renderPage(page) {
  document.querySelectorAll('[data-intro]').forEach(p => {
    p.textContent = page.intros?.[p.dataset.intro] || '';
    p.hidden = !p.textContent;
  });
  document.querySelectorAll('[data-stats]').forEach(grid => {
    const rows = lines(page.stats?.[grid.dataset.stats]);
    grid.replaceChildren(...rows.map(([num, label]) => {
      const item = el('div', 'port-stat-item');
      item.append(el('span', 'port-stat-num', num), el('span', 'port-stat-label', label || ''));
      return item;
    }));
    grid.parentElement.hidden = !rows.length;
  });
  document.querySelectorAll('[data-table]').forEach(block => {
    const data = page.tables?.[block.dataset.table] || {};
    const [head = [], ...rows] = lines(data.rows);
    block.hidden = !head.length;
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
  });
}

async function start() {
  const fail = error => {
    console.error('Unable to load portfolio:', error);
    document.querySelectorAll('.arc-wrap').forEach(w => w.replaceChildren(el('p', 'arc-empty', 'Campaigns are temporarily unavailable. Please try again later.')));
  };
  try {
    const { db } = await import('/firebase-config.js');
    const { collection, doc, query, orderBy, onSnapshot } = await import('https://www.gstatic.com/firebasejs/10.11.0/firebase-firestore.js');
    onSnapshot(query(collection(db, 'portfolio'), orderBy('timestamp', 'desc')), snap => {
      const cases = [];
      snap.forEach(d => { const data = d.data(); if (data.type === 'case') cases.push(data); });
      renderCards(cases);
    }, fail);
    onSnapshot(doc(db, 'portfolio', 'page-content'), snap => renderPage(snap.exists() ? snap.data() : {}), fail);
  } catch (error) {
    fail(error);
  }
}
start();
