// vyxcast: editor de mensajes que se envían a Discord por webhook desde el navegador.
import { draw, toGif, PRESETS, FONTS, SIZES, FRAMES, FPS } from './anim.js';

const $ = s => document.querySelector(s);
const KEY = 'vyxcast';
const HOOK_RE = /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api(?:\/v\d+)?\/webhooks\/\d+\/[\w-]+$/;
const AVATAR = 'https://cdn.discordapp.com/embed/avatars/0.png';
const blankEmbed = () => ({ color: '#8b5cf6', title: '', url: '', description: '', author: '', author_icon: '', thumbnail: '', image: '', footer: '', timestamp: false, fields: [] });
const DEF = {
  hooks: [], hook: 0, giphyKey: '', username: 'vyxcast', avatar_url: '', content: '',
  banner: { on: true, text: '¡BIENVENIDO!', sub: 'al servidor', preset: 'neon', font: 'Bungee', size: 'banner', c1: '#ff2bd6', c2: '#ffffff', bg1: '#0b0420', bg2: '#1a0b3d' },
  embeds: [],
};

// Normaliza datos externos (localStorage o enlace compartido) a la forma esperada.
const normalize = (m = {}) => ({
  ...DEF, ...m,
  hooks: Array.isArray(m.hooks) ? m.hooks.filter(h => HOOK_RE.test(h?.url)) : [],
  banner: { ...DEF.banner, ...m.banner },
  embeds: Array.isArray(m.embeds) ? m.embeds.map(e => ({ ...blankEmbed(), ...e, fields: Array.isArray(e.fields) ? e.fields : [] })) : [],
});
const b64e = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));

let S;
try { S = normalize(JSON.parse(localStorage[KEY] || '{}')); } catch { S = normalize(); }
if (location.hash.startsWith('#m=')) {
  try {
    const { hooks, hook, giphyKey, ...m } = JSON.parse(b64d(decodeURIComponent(location.hash.slice(3))));
    S = normalize({ ...m, hooks: S.hooks, hook: S.hook, giphyKey: S.giphyKey });
  } catch { /* enlace roto: se ignora */ }
  history.replaceState(null, '', location.pathname);
}
const save = () => { localStorage[KEY] = JSON.stringify(S); };

const get = k => k.split('.').reduce((o, p) => o?.[p], S);
const set = (k, v) => { const ps = k.split('.'), last = ps.pop(); ps.reduce((o, p) => o[p], S)[last] = v; };
const fill = (root = document) => root.querySelectorAll('[data-k]').forEach(el => {
  const v = get(el.dataset.k);
  if (el.type === 'checkbox') el.checked = !!v; else el.value = v ?? '';
});

const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Markdown de Discord (lo básico) para la vista previa.
const md = (s = '') => esc(s)
  .replace(/```(?:\w+\n)?([\s\S]*?)```/g, '<pre>$1</pre>')
  .replace(/`([^`\n]+)`/g, '<code>$1</code>')
  .replace(/^### (.*)$/gm, '<h3>$1</h3>').replace(/^## (.*)$/gm, '<h2>$1</h2>').replace(/^# (.*)$/gm, '<h1>$1</h1>')
  .replace(/^-# (.*)$/gm, '<small>$1</small>').replace(/^&gt; (.*)$/gm, '<blockquote>$1</blockquote>')
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/__(.+?)__/g, '<u>$1</u>')
  .replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/~~(.+?)~~/g, '<s>$1</s>')
  .replace(/\|\|(.+?)\|\|/g, '<span class="sp">$1</span>')
  .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
  .replace(/@(everyone|here)/g, '<span class="men">@$1</span>')
  .replace(/(<\/(?:h\d|pre|blockquote|small)>)\n/g, '$1').replace(/\n/g, '<br>');
const now = () => new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });

// ---------- Banner y miniaturas animadas ----------
const bannerCv = document.createElement('canvas');
const bannerInEmbed = () => S.banner.on && S.embeds[0] && !S.embeds[0].image;
const thumbs = Object.entries(PRESETS).map(([p, name]) => {
  const cv = Object.assign(document.createElement('canvas'), { width: 240, height: 80 });
  const b = Object.assign(document.createElement('button'), { className: 'preset', title: name });
  b.dataset.preset = p; b.append(cv, name);
  $('#presets').append(b);
  return [cv, p, b];
});
$('[data-k="banner.font"]').innerHTML = FONTS.map(f => `<option style="font-family:'${f}'">${f}</option>`).join('');

function loop(ms) {
  const t = (ms / (FRAMES / FPS * 1000)) % 1;
  if (S.banner.on) {
    const [w, h] = SIZES[S.banner.size] || SIZES.banner;
    if (bannerCv.width !== w || bannerCv.height !== h) Object.assign(bannerCv, { width: w, height: h });
    draw(bannerCv.getContext('2d'), t, S.banner);
  }
  for (const [cv, p, b] of thumbs) {
    b.classList.toggle('on', p === S.banner.preset);
    draw(cv.getContext('2d'), t, { ...S.banner, preset: p, sub: '', text: S.banner.text || 'vyxcast' });
  }
  requestAnimationFrame(loop);
}

// ---------- Editor de embeds ----------
const imgRow = (i, k, ph) => `<div class="row"><input data-k="embeds.${i}.${k}" placeholder="${ph}"><button class="mini" data-act="gif" data-t="embeds.${i}.${k}">GIF</button></div>`;
function renderEmbeds() {
  $('#embeds').innerHTML = S.embeds.map((e, i) => `
  <fieldset class="embed">
    <div class="row"><input type="color" data-k="embeds.${i}.color"><input data-k="embeds.${i}.title" placeholder="Título"><button class="mini ghost" data-act="delEmbed" data-i="${i}">✕</button></div>
    <input data-k="embeds.${i}.url" placeholder="Enlace del título (opcional)">
    <textarea data-k="embeds.${i}.description" rows="3" placeholder="Descripción (admite markdown)"></textarea>
    <div class="row"><input data-k="embeds.${i}.author" placeholder="Autor"><input data-k="embeds.${i}.author_icon" placeholder="Icono del autor (URL)"></div>
    ${imgRow(i, 'image', i === 0 && S.banner.on ? 'Imagen grande (vacía = banner animado)' : 'Imagen o GIF grande (URL)')}
    ${imgRow(i, 'thumbnail', 'Miniatura (URL)')}
    ${e.fields.map((f, j) => `<div class="row"><input data-k="embeds.${i}.fields.${j}.name" placeholder="Campo"><input data-k="embeds.${i}.fields.${j}.value" placeholder="Valor"><label class="sw"><input type="checkbox" data-k="embeds.${i}.fields.${j}.inline">en línea</label><button class="mini ghost" data-act="delField" data-i="${i}" data-j="${j}">✕</button></div>`).join('')}
    <div class="row"><button class="mini" data-act="addField" data-i="${i}">+ Campo</button><input data-k="embeds.${i}.footer" placeholder="Pie"><label class="sw"><input type="checkbox" data-k="embeds.${i}.timestamp">hora</label></div>
  </fieldset>`).join('');
  fill($('#embeds'));
}

// ---------- Vista previa estilo Discord ----------
const embedHTML = (e, banner) => `<div class="emb" style="border-color:${esc(e.color)}"><div class="emb-in">
  ${e.author ? `<div class="au">${e.author_icon ? `<img src="${esc(e.author_icon)}" alt="">` : ''}${esc(e.author)}</div>` : ''}
  ${e.title ? `<div class="ti">${e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener">${md(e.title)}</a>` : md(e.title)}</div>` : ''}
  ${e.description ? `<div class="md">${md(e.description)}</div>` : ''}
  ${e.fields.length ? `<div class="flds">${e.fields.map(f => `<div class="${f.inline ? 'in' : 'full'}"><b>${md(f.name)}</b><div class="md">${md(f.value)}</div></div>`).join('')}</div>` : ''}
  ${banner ? '<div class="att" data-banner></div>' : e.image ? `<img class="big" src="${esc(e.image)}" alt="">` : ''}
  ${e.footer || e.timestamp ? `<div class="ft">${esc(e.footer)}${e.footer && e.timestamp ? ' • ' : ''}${e.timestamp ? 'Hoy a las ' + now() : ''}</div>` : ''}
  </div>${e.thumbnail ? `<img class="th" src="${esc(e.thumbnail)}" alt="">` : ''}</div>`;

function renderPreview() {
  const hook = S.hooks[S.hook];
  $('#preview').innerHTML = `<div class="chan"># ${esc(hook?.name || 'canal')}</div><div class="msg">
    <img class="av" src="${esc(S.avatar_url || AVATAR)}" alt="">
    <div class="body"><div class="meta"><b>${esc(S.username || 'Webhook')}</b><span class="bot">BOT</span><time>Hoy a las ${now()}</time></div>
    ${S.content ? `<div class="md">${md(S.content)}</div>` : ''}
    ${S.banner.on && !bannerInEmbed() ? '<div class="att" data-banner></div>' : ''}
    ${S.embeds.map((e, i) => embedHTML(e, i === 0 && bannerInEmbed())).join('')}</div></div>`;
  $('#preview [data-banner]')?.append(bannerCv);
}

function renderHooks() {
  $('#hookSel').innerHTML = S.hooks.length
    ? S.hooks.map((h, i) => `<option value="${i}">${esc(h.name)}</option>`).join('')
    : '<option>— añade un webhook —</option>';
  $('#hookSel').value = S.hook;
}

const status = (msg, cls = '') => Object.assign($('#status'), { textContent: msg, className: cls });
const all = () => { save(); renderHooks(); renderEmbeds(); fill(); renderPreview(); };

// ---------- Envío ----------
const clean = o => Object.fromEntries(Object.entries(o)
  .filter(([, v]) => v != null && v !== '' && v !== false && !(Array.isArray(v) && !v.length))
  .map(([k, v]) => [k, v && typeof v === 'object' && !Array.isArray(v) ? clean(v) : v]));

export function payload(bannerFile) {
  const embeds = S.embeds.map((e, i) => clean({
    color: parseInt(e.color.slice(1), 16), title: e.title, url: e.url, description: e.description,
    author: e.author ? { name: e.author, icon_url: e.author_icon } : null,
    thumbnail: e.thumbnail ? { url: e.thumbnail } : null,
    image: e.image ? { url: e.image } : bannerFile && i === 0 ? { url: 'attachment://' + bannerFile } : null,
    footer: e.footer ? { text: e.footer } : null,
    timestamp: e.timestamp ? new Date().toISOString() : null,
    fields: e.fields.filter(f => f.name && f.value).map(f => ({ name: f.name, value: f.value, inline: !!f.inline })),
  })).filter(e => Object.keys(e).some(k => k !== 'color')); // Discord rechaza embeds vacíos
  return clean({ content: S.content, username: S.username, avatar_url: S.avatar_url, embeds });
}

async function send() {
  const hook = S.hooks[S.hook];
  if (!hook) return status('Añade un webhook primero', 'err');
  const btn = $('#send'); btn.disabled = true;
  try {
    const fd = new FormData(), file = S.banner.on ? 'banner.gif' : null;
    if (file) { status('Renderizando GIF…'); fd.append('files[0]', await toGif(S.banner), file); }
    const p = payload(file);
    if (!p.content && !p.embeds && !file) throw new Error('El mensaje está vacío');
    fd.append('payload_json', JSON.stringify(p));
    status('Enviando…');
    const r = await fetch(hook.url + '?wait=true', { method: 'POST', body: fd });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw new Error(j.message ? j.message + (j.errors ? ' · ' + JSON.stringify(j.errors).slice(0, 200) : '') : 'HTTP ' + r.status);
    }
    status('¡Enviado a ' + hook.name + '! ✅', 'ok'); confetti();
  } catch (e) { status(e.message, 'err'); } finally { btn.disabled = false; }
}

function confetti() {
  for (let i = 0; i < 60; i++) {
    const s = Object.assign(document.createElement('i'), { className: 'cf' });
    s.style.cssText = `left:${Math.random() * 100}vw;background:hsl(${Math.random() * 360} 90% 60%);animation-delay:${Math.random() * 0.4}s;--x:${(Math.random() - 0.5) * 200}px`;
    document.body.append(s); setTimeout(() => s.remove(), 2200);
  }
}

// ---------- Buscador de GIFs (GIPHY) ----------
let gifTarget = null;
async function gifSearch(q) {
  if (!S.giphyKey) return $('#gifGrid').innerHTML = '<p class="hint">Pon tu API key de GIPHY en Ajustes, o pega la URL de un GIF directamente.</p>';
  const r = await fetch(`https://api.giphy.com/v1/gifs/${q ? 'search' : 'trending'}?api_key=${encodeURIComponent(S.giphyKey)}&q=${encodeURIComponent(q)}&limit=30&rating=pg-13&lang=es`);
  const { data = [], meta } = await r.json().catch(() => ({}));
  $('#gifGrid').innerHTML = data.length
    ? data.map(g => `<img loading="lazy" src="${esc(g.images.fixed_width.url)}" data-url="${esc(g.images.original.url)}" alt="${esc(g.title)}">`).join('')
    : `<p class="hint">${esc(meta?.msg || 'Sin resultados')}</p>`;
}

// ---------- Eventos ----------
document.addEventListener('input', e => {
  const k = e.target.dataset.k; if (!k) return;
  set(k, e.target.type === 'checkbox' ? e.target.checked : e.target.value);
  save(); renderPreview();
  if (k === 'banner.on') renderEmbeds();
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act],[data-preset]'); if (!b) return;
  const { act, i, j, t, preset } = b.dataset;
  if (preset) { S.banner.preset = preset; return save(); }
  if (act === 'delEmbed') S.embeds.splice(i, 1);
  if (act === 'addField') S.embeds[i].fields.push({ name: '', value: '', inline: true });
  if (act === 'delField') S.embeds[i].fields.splice(j, 1);
  if (act === 'gif') { gifTarget = t; $('#gifDlg').showModal(); $('#gifQ').focus(); return gifSearch($('#gifQ').value); }
  all();
});
$('#embedAdd').onclick = () => { if (S.embeds.length < 10) S.embeds.push(blankEmbed()); all(); };
$('#hookSel').onchange = e => { S.hook = +e.target.value; save(); renderPreview(); };
$('#hookAdd').onclick = () => {
  const url = $('#hookUrl').value.trim().split('?')[0], name = $('#hookName').value.trim() || 'Canal ' + (S.hooks.length + 1);
  if (!HOOK_RE.test(url)) return status('Esa URL no es un webhook de Discord', 'err');
  S.hooks.push({ name, url }); S.hook = S.hooks.length - 1;
  $('#hookUrl').value = $('#hookName').value = ''; all(); status('Webhook guardado', 'ok');
};
$('#hookDel').onclick = () => {
  if (!S.hooks[S.hook] || !confirm(`¿Borrar el webhook "${S.hooks[S.hook].name}" de este navegador?`)) return;
  S.hooks.splice(S.hook, 1); S.hook = 0; all();
};
$('#send').onclick = send;
$('#gifDl').onclick = async () => {
  status('Renderizando GIF…');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(await toGif(S.banner)), download: 'banner.gif' });
  a.click(); status('GIF descargado', 'ok');
};
$('#share').onclick = async () => {
  const { hooks, hook, giphyKey, ...m } = S; // nunca se comparten los webhooks ni la key
  await navigator.clipboard.writeText(location.origin + location.pathname + '#m=' + encodeURIComponent(b64e(JSON.stringify(m))));
  status('Enlace copiado: abre este mismo diseño en cualquier navegador', 'ok');
};
$('#reset').onclick = () => { if (confirm('¿Empezar un mensaje nuevo?')) { S = normalize({ hooks: S.hooks, hook: S.hook, giphyKey: S.giphyKey }); all(); } };
let gifTimer;
$('#gifQ').oninput = e => { clearTimeout(gifTimer); gifTimer = setTimeout(() => gifSearch(e.target.value.trim()), 350); };
$('#gifGrid').onclick = e => {
  const url = e.target.dataset?.url; if (!url) return;
  set(gifTarget, url); $('#gifDlg').close(); all();
};

all();
requestAnimationFrame(loop);
