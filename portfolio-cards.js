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

const arcs = [];
const closeAll = () => arcs.forEach(a => a.shut());

// One half circle. Cards point outwards from its centre; the chosen card
// moves to the middle, turns upright and flips.
function arc(items) {
  const node = el('div', 'arc');
  const line = el('div', 'arc-line');
  node.append(line);
  let current = null, geo = null;
  const cards = items.map(item => card(item,
    box => { closeAll(); current = box; place(); setFace(box, true);
      setTimeout(() => box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 650); },
    () => api.shut()));
  node.append(...cards);

  function setFace(box, open) {
    box.classList.toggle('open', open);
    box.querySelector('.cs-front').inert = open;
    box.querySelector('.cs-back').inert = !open;
  }

  function place() {
    const { w, h, r, step, stageW, stageH } = geo;
    const pad = 16, maxA = step * (cards.length - 1) / 2;
    const arcHeight = pad + r * (1 - Math.cos(maxA)) + h + 24;
    cards.forEach((box, i) => {
      if (box === current) {
        box.style.width = `${stageW}px`;
        box.style.height = `${stageH}px`;
        box.style.transform = `translate(${-stageW / 2}px, ${h / 2}px)`;
        return;
      }
      const a = i * step - maxA;
      box.style.width = `${w}px`;
      box.style.height = `${h}px`;
      box.style.transform = `translate(${r * Math.sin(a) - w / 2}px, ${pad + r * (1 - Math.cos(a))}px) rotate(${a}rad)`;
    });
    node.style.height = `${current ? Math.max(arcHeight, h / 2 + stageH + 24) : arcHeight}px`;
  }

  const api = {
    node,
    layout(g) {
      geo = g;
      node.classList.toggle('small', g.w < 100);
      // the dashed guide runs through the middle of every card
      line.style.cssText = `top:${16 + g.h / 2}px;width:${2 * (g.r - g.h / 2)}px;height:${g.r - g.h / 2}px;`
        + `margin-left:${-(g.r - g.h / 2)}px;border-radius:${g.r}px ${g.r}px 0 0;`;
      line.style.top = `${16 + g.h}px`;
      place();
    },
    shut() {
      if (!current) return;
      setFace(current, false);
      current = null;
      place();
    }
  };
  return api;
}

// Works out the circle for the available width, and how many cards fit on it without covering each other.
function geometry(width) {
  const small = width < 700;
  const w = small ? 60 : 132, h = small ? 96 : 204;
  // how far round the circle the outermost cards may sit (each side of the top)
  const maxAngle = (small ? 80 : 72) * Math.PI / 180;
  const r = Math.max(h * 0.9, Math.min(500, width / 2 - (h * Math.sin(maxAngle) + w * Math.cos(maxAngle)) / 2 - 2));
  const minStep = (w + (small ? 4 : 8)) / (r - h / 2);
  const fit = Math.floor(2 * maxAngle / minStep) + 1;
  const stageW = Math.min(320, width - 8);
  return { w, h, r, minStep, maxAngle, fit: Math.max(2, fit), stageW, stageH: small ? 380 : 420 };
}

function build(wrap) {
  const items = wrap.items || [];
  const width = wrap.clientWidth;
  if (!width) return;
  wrap.drawnWidth = width;
  for (let i = arcs.length - 1; i >= 0; i--) if (arcs[i].wrap === wrap) arcs.splice(i, 1);
  wrap.replaceChildren();
  if (!items.length) { wrap.append(el('p', 'arc-empty', 'No campaigns added yet.')); return; }
  const g = geometry(width);
  const rows = Math.ceil(items.length / g.fit);
  const perRow = Math.ceil(items.length / rows);
  for (let i = 0; i < items.length; i += perRow) {
    const group = items.slice(i, i + perRow);
    const step = group.length < 2 ? 0 : Math.max(g.minStep, Math.min(36 * Math.PI / 180, 2 * g.maxAngle / (group.length - 1)));
    const one = arc(group);
    one.wrap = wrap;
    arcs.push(one);
    wrap.append(one.node);
    one.layout({ ...g, step });
  }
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
