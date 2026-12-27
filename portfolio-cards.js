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

// One hand of cards, fanned from the bottom. The chosen card moves to the middle and flips.
function hand(items) {
  const node = el('div', 'hand');
  let current = null, width = 0;

  function setFace(box, open) {
    box.classList.toggle('open', open);
    box.querySelector('.cs-front').inert = open;
    box.querySelector('.cs-back').inert = !open;
  }
  const shut = () => {
    if (!current) return;
    setFace(current, false);
    current = null;
    place();
  };
  const cards = items.map((item, i) => {
    const box = card(item, b => { closeAll(); current = b; setFace(b, true); place(); }, shut);
    const index = el('span', 'cs-index', item.name);
    index.setAttribute('aria-hidden', 'true');
    const colour = ['', 'pink', 'green', 'yellow'][i % 4];
    if (colour) box.classList.add(colour);
    box.querySelector('.cs-front').append(index);
    return box;
  });
  node.append(...cards);

  // The cards travel in a loop, so each one takes its turn in the centre.
  const n = cards.length;
  const start = i => (i % 2 ? n - (i + 1) / 2 : i / 2);
  let turns = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const timer = setInterval(() => {
    if (!node.isConnected) return clearInterval(timer);
    const box = node.getBoundingClientRect();
    const onScreen = box.bottom > 0 && box.top < innerHeight;
    if (n < 2 || current || still.matches || document.hidden || !onScreen || node.matches(':hover, :focus-within')) return;
    turns += 1;
    place();
    cards.forEach(c => c.querySelector('.cs-inner').animate(
      [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(360deg)' }],
      { duration: 900, easing: 'ease-in-out' }));
  }, 2800);

  // Card 1 sits in the centre; 2 goes left, 3 right, 4 left, 5 right and so on.
  function place() {
    const w = Math.min(420, width * 0.7), h = w / 1.65;
    const depth = Math.max(1, Math.ceil((cards.length - 1) / 2));
    const step = Math.min(w * 0.42, (width - w - 40) / 2 / depth);
    const turn = Math.min(5, 14 / depth) * Math.PI / 180;
    const stageW = Math.min(540, width - 8), stageH = 360;
    cards.forEach((box, i) => {
      const p = (start(i) - turns % n + n) % n;
      const slot = p <= Math.floor((n - 1) / 2) ? p : p - n;
      const d = Math.abs(slot), side = slot < 0 ? -1 : 1, open = box === current;
      box.classList.toggle('right', slot > 0);
      box.style.width = `${open ? stageW : w}px`;
      box.style.height = `${open ? stageH : h}px`;
      box.style.zIndex = open ? 2 * n + 1 : 2 * (n - d) - (side > 0 ? 1 : 0);
      box.style.transform = open
        ? `translate(${-stageW / 2}px, 8px)`
        : `translate(${side * d * step - w / 2}px, ${30 + Math.min(d, 4) * 9}px) rotate(${side * d * turn}rad) scale(${1 - Math.min(d, 5) * 0.04})`;
    });
    node.style.height = `${current ? stageH + 24 : h + 110}px`;
  }

  return { node, shut, layout(value) { width = value; place(); } };
}

function build(wrap) {
  const items = wrap.items || [];
  const width = wrap.clientWidth;
  if (!width) return;
  wrap.drawnWidth = width;
  for (let i = decks.length - 1; i >= 0; i--) if (decks[i].wrap === wrap) decks.splice(i, 1);
  wrap.replaceChildren();
  if (!items.length) { wrap.append(el('p', 'arc-empty', 'No campaigns added yet.')); return; }
  const one = hand(items);
  one.wrap = wrap;
  decks.push(one);
  wrap.append(one.node);
  one.layout(width);
}

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => document.querySelectorAll('.arc-wrap').forEach(w => {
    if (w.items && w.clientWidth !== w.drawnWidth) build(w);
  }), 150);
});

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
