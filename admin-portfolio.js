// Portfolio manager for admin.html: campaign cards, images, page figures and tables.
import { auth, db } from './firebase-config.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.11.0/firebase-auth.js';
import { collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.11.0/firebase-firestore.js';

const ADMIN = 'marketerraja11@gmail.com';
const MAX_IMAGE_CHARS = 200000; // keeps each card small (Firestore's limit is 1 MB per document)
const SECTIONS = { seo: 'SEO', meta: 'Meta Ads', google: 'Google Ads' };
const TABLES = { accounts: 'Meta Ads accounts table', contacts: 'Google Ads contact table', campaigns: 'Google Ads campaigns table' };

const $ = id => document.getElementById(id);
const say = text => { $('pf-message').textContent = text; };
const pageRef = () => doc(db, 'portfolio', 'page-content');
let image = '';

function el(tag, attrs = {}, text) {
  const node = Object.assign(document.createElement(tag), attrs);
  if (text != null) node.textContent = text;
  return node;
}

/* ---- repeating rows ---- */
function removeButton(row) {
  const b = el('button', { type: 'button', className: 'action-btn del-btn' }, 'X');
  b.addEventListener('click', () => row.remove());
  return b;
}
function metricRow(m = {}) {
  const row = el('div', { className: 'metric-row' });
  row.append(el('input', { className: 'm-label', placeholder: 'Label', value: m.label || '' }),
    el('input', { className: 'm-value', placeholder: 'Value', value: m.value || '' }), removeButton(row));
  $('metrics-container').append(row);
}
function storyRow(p = {}) {
  const row = el('div', { className: 'story-row' });
  row.append(el('input', { className: 's-title', placeholder: 'Heading', value: p.title || '' }),
    el('textarea', { className: 's-text', rows: 3, placeholder: 'Text', value: p.text || '' }), removeButton(row));
  $('story-container').append(row);
}

/* ---- image ---- */
function setImage(data) {
  image = data || '';
  $('pf-preview').hidden = $('pf-remove-image').hidden = !image;
  if (image) $('pf-preview').src = image;
}
async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  // Every campaign image is saved as a 1.65 : 1 rectangle, the same shape as the cards.
  let width = Math.min(1200, Math.max(bitmap.width, bitmap.height * 1.65)), quality = 0.85;
  const canvas = document.createElement('canvas');
  for (;;) {
    canvas.width = Math.round(width);
    canvas.height = Math.round(width / 1.65);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#061640';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const pick = $('pf-fit').value === 'fill' ? Math.max : Math.min;
    const scale = pick(canvas.width / bitmap.width, canvas.height / bitmap.height);
    const w = bitmap.width * scale, h = bitmap.height * scale;
    ctx.drawImage(bitmap, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    const data = canvas.toDataURL('image/jpeg', quality);
    if (data.length <= MAX_IMAGE_CHARS) return data;
    if (quality > 0.6) quality -= 0.1; else width *= 0.85;
  }
}
$('pf-image').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  $('save-pf-btn').disabled = true;
  say('Preparing image…');
  try { setImage(await shrink(file)); say('Image ready. Press SAVE CARD to publish it.'); }
  catch { say('That file could not be read as an image. Use a JPG, PNG or WebP.'); }
  $('save-pf-btn').disabled = false;
});
// Changing the fit redraws the file that is currently chosen.
$('pf-fit').addEventListener('change', () => $('pf-image').dispatchEvent(new Event('change')));
$('pf-remove-image').addEventListener('click', () => { setImage(''); $('pf-image').value = ''; });

/* ---- card form ---- */
function fill(id, d = {}) {
  $('portfolio-form').reset();
  $('portfolio-form').dataset.id = id || '';
  $('form-title').textContent = id ? '✏️ Edit Campaign Card' : '+ Add New Campaign Card';
  $('pf-section').value = d.section || 'meta';
  $('pf-name').value = d.name || '';
  $('pf-duration').value = d.duration || '';
  $('pf-industry').value = d.industry || '';
  $('pf-headline').value = d.headline || '';
  $('pf-headline-label').value = d.headlineLabel || '';
  $('pf-summary').value = d.summary || '';
  $('pf-order').value = d.order || 1;
  $('pf-published').checked = d.published !== false;
  setImage(d.image);
  $('metrics-container').replaceChildren();
  (d.metrics?.length ? d.metrics : [{}]).forEach(metricRow);
  $('story-container').replaceChildren();
  (d.story?.length ? d.story : [{}]).forEach(storyRow);
}
$('add-metric-btn').addEventListener('click', () => metricRow());
$('add-story-btn').addEventListener('click', () => storyRow());
$('pf-cancel').addEventListener('click', () => fill());

$('portfolio-form').addEventListener('submit', async e => {
  e.preventDefault();
  const data = {
    type: 'case',
    section: $('pf-section').value,
    name: $('pf-name').value.trim(),
    duration: $('pf-duration').value.trim(),
    industry: $('pf-industry').value.trim(),
    headline: $('pf-headline').value.trim(),
    headlineLabel: $('pf-headline-label').value.trim(),
    summary: $('pf-summary').value.trim(),
    order: Number($('pf-order').value) || 1,
    published: $('pf-published').checked,
    image,
    metrics: [...document.querySelectorAll('#metrics-container .metric-row')]
      .map(r => ({ label: r.querySelector('.m-label').value.trim(), value: r.querySelector('.m-value').value.trim() }))
      .filter(m => m.label && m.value),
    story: [...document.querySelectorAll('#story-container .story-row')]
      .map(r => ({ title: r.querySelector('.s-title').value.trim(), text: r.querySelector('.s-text').value.trim() }))
      .filter(p => p.text)
  };
  const id = e.target.dataset.id;
  $('save-pf-btn').disabled = true;
  try {
    if (id) await updateDoc(doc(db, 'portfolio', id), data);
    else await addDoc(collection(db, 'portfolio'), { ...data, timestamp: serverTimestamp() });
    fill();
    say(`Saved “${data.name}”.`);
    await list();
  } catch (err) { say('Could not save: ' + err.message); }
  $('save-pf-btn').disabled = false;
});

async function list() {
  const snap = await getDocs(collection(db, 'portfolio'));
  const items = [];
  snap.forEach(d => { if (d.id !== 'page-content') items.push({ id: d.id, ...d.data() }); });
  items.sort((a, b) => String(a.section).localeCompare(String(b.section)) || (a.order || 0) - (b.order || 0));
  const rows = items.map(item => {
    const tr = el('tr');
    const label = item.type === 'case' ? `${SECTIONS[item.section]} #${item.order}${item.published === false ? ' (hidden)' : ''}` : 'Old item (not shown)';
    const actions = el('td');
    const edit = el('button', { type: 'button', className: 'action-btn edit-btn' }, 'Edit');
    const del = el('button', { type: 'button', className: 'action-btn del-btn' }, 'Del');
    edit.addEventListener('click', () => { fill(item.id, item); $('form-title').scrollIntoView({ behavior: 'smooth' }); });
    del.addEventListener('click', async () => {
      if (!confirm(`Delete “${item.name}”?`)) return;
      try { await deleteDoc(doc(db, 'portfolio', item.id)); await list(); }
      catch (err) { say('Could not delete: ' + err.message); }
    });
    actions.append(edit, del);
    const name = el('td', {}, item.name || '-');
    name.append(el('br'), el('small', {}, item.industry || ''));
    tr.append(el('td', {}, label), name, el('td', {}, item.image ? '✅' : '—'), actions);
    return tr;
  });
  if (!rows.length) {
    const tr = el('tr');
    tr.append(el('td', { colSpan: 4 }, 'No cards yet. Add one with the form.'));
    rows.push(tr);
  }
  $('portfolio-list').replaceChildren(...rows);
}

/* ---- delete everything ---- */
$('pf-clear').addEventListener('click', async () => {
  if (prompt('This permanently deletes every campaign card, image, figure and table on the portfolio page. Type DELETE to confirm.') !== 'DELETE') return;
  try {
    const snap = await getDocs(collection(db, 'portfolio'));
    const ids = [];
    snap.forEach(d => { if (d.data().type === 'case' || d.id === 'page-content') ids.push(d.id); });
    for (const id of ids) await deleteDoc(doc(db, 'portfolio', id));
    fill();
    await list();
    await loadPage();
    say('All portfolio data deleted.');
  } catch (err) { say('Could not delete: ' + err.message); }
});

/* ---- page figures and tables ---- */
for (const [key, label] of Object.entries(TABLES)) {
  const box = el('fieldset', { style: 'border:1px solid #234;margin:12px 0;' });
  box.append(el('legend', {}, label),
    el('input', { id: `tb-${key}-title`, placeholder: 'Table title' }),
    el('textarea', { id: `tb-${key}-rows`, rows: 8, placeholder: 'Heading 1 | Heading 2' }),
    el('input', { id: `tb-${key}-note`, placeholder: 'Note under the table' }));
  $('table-editors').append(box);
}
async function loadPage() {
  const saved = (await getDoc(pageRef())).data() || {};
  for (const key of Object.keys(SECTIONS)) {
    $(`st-${key}`).value = saved.stats?.[key] || '';
    $(`in-${key}`).value = saved.intros?.[key] || '';
  }
  for (const key of Object.keys(TABLES)) {
    const t = saved.tables?.[key] || {};
    for (const part of ['title', 'rows', 'note']) $(`tb-${key}-${part}`).value = t[part] || '';
  }
}
$('page-form').addEventListener('submit', async e => {
  e.preventDefault();
  const stats = Object.fromEntries(Object.keys(SECTIONS).map(k => [k, $(`st-${k}`).value.trim()]));
  const intros = Object.fromEntries(Object.keys(SECTIONS).map(k => [k, $(`in-${k}`).value.trim()]));
  const tables = Object.fromEntries(Object.keys(TABLES).map(k => [k,
    Object.fromEntries(['title', 'rows', 'note'].map(p => [p, $(`tb-${k}-${p}`).value.trim()]))]));
  try {
    await setDoc(pageRef(), { intros, stats, tables }, { merge: true });
    say('Page content saved.');
  } catch (err) { say('Could not save: ' + err.message); }
});

fill();
onAuthStateChanged(auth, user => {
  if (user?.email !== ADMIN) return;
  Promise.all([list(), loadPage()]).catch(err => say('Could not load portfolio: ' + err.message));
});
