// vyxcast: estudio de mensajes que se envían a Discord por webhook desde el navegador.
import { draw, toGif, PRESETS, FONTS, SIZES, FRAMES, FPS } from './anim.js';
import { TEMPLATES } from './templates.js';

const $ = (s, r = document) => r.querySelector(s);
const KEY = 'vyxcast';
const HOOK_RE = /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api(?:\/v\d+)?\/webhooks\/\d+\/[\w-]+$/;
const URL_RE = /^https?:\/\/\S+$/;
const AVATAR = 'https://cdn.discordapp.com/embed/avatars/0.png';
const DESIGN = ['username', 'avatar_url', 'content', 'banner', 'embeds', 'buttons']; // lo que forma un "diseño"
const blankEmbed = () => ({ color: '#a78bfa', title: '', url: '', description: '', author: '', author_icon: '', thumbnail: '', image: '', footer: '', timestamp: false, fields: [] });
const DEF = {
  hooks: [], hook: 0, giphyKey: '', username: 'vyxcast', avatar_url: '', content: '',
  thread_id: '', thread_name: '', silent: false, mentions: true,
  banner: { on: true, text: '¡BIENVENIDO!', sub: 'al servidor', preset: 'neon', font: 'Bungee', size: 'banner', c1: '#ff2bd6', c2: '#ffffff', bg1: '#0b0420', bg2: '#1a0b3d', bgImg: '' },
  embeds: [], buttons: [], drafts: [], history: [],
};

// Normaliza datos externos (localStorage, enlace compartido, plantilla) a la forma esperada.
const arr = v => (Array.isArray(v) ? v : []);
const normalize = (m = {}) => ({
  ...DEF, ...m,
  hooks: arr(m.hooks).filter(h => HOOK_RE.test(h?.url)),
  banner: { ...DEF.banner, ...m.banner },
  embeds: arr(m.embeds).slice(0, 10).map(e => ({ ...blankEmbed(), ...e, fields: arr(e.fields).slice(0, 25).map(f => ({ ...f })) })),
  buttons: arr(m.buttons).slice(0, 5).map(b => ({ label: '', url: '', emoji: '', ...b })),
  drafts: arr(m.drafts), history: arr(m.history),
});
const design = () => structuredClone(Object.fromEntries(DESIGN.map(k => [k, S[k]])));
const merge = d => normalize({ ...S, ...Object.fromEntries(DESIGN.filter(k => k in d).map(k => [k, d[k]])) });
function applyDesign(d) { S = merge(d); editing = null; all(); }
const b64e = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));

let S, editing = null; // editing = { id, url, thread_id } cuando se modifica un mensaje enviado
try { S = normalize(JSON.parse(localStorage[KEY] || '{}')); } catch { S = normalize(); }
if (location.hash.startsWith('#m=')) {
  try { S = merge(JSON.parse(b64d(decodeURIComponent(location.hash.slice(3))))); } catch { /* enlace roto: se ignora */ }
  history.replaceState(null, '', location.pathname);
}
const save = () => {
  try { localStorage[KEY] = JSON.stringify(S); } catch { toast('El navegador no tiene espacio: borra diseños antiguos o la imagen de fondo', 'err'); }
};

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
  .replace(/^- (.*)$/gm, '<li>$1</li>')
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/__(.+?)__/g, '<u>$1</u>')
  .replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/~~(.+?)~~/g, '<s>$1</s>')
  .replace(/\|\|(.+?)\|\|/g, '<span class="sp">$1</span>')
  .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
  .replace(/@(everyone|here)/g, '<span class="men">@$1</span>').replace(/#([\wáéíóúñ-]+)/g, '<span class="men">#$1</span>')
  .replace(/(<\/(?:h\d|pre|blockquote|small|li)>)\n/g, '$1').replace(/\n/g, '<br>');
const now = () => new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
const ago = t => new Date(t).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// ---------- Banner y miniaturas animadas ----------
const bannerCv = document.createElement('canvas');
const bannerInEmbed = () => S.banner.on && S.embeds[0] && !S.embeds[0].image;
const mini = (parent, label, data) => {
  const cv = Object.assign(document.createElement('canvas'), { width: 240, height: 80 });
  const b = Object.assign(document.createElement('button'), { className: 'preset', type: 'button' });
  Object.assign(b.dataset, data); b.append(cv, label); parent.append(b);
  return { cv, b };
};
const presetThumbs = Object.entries(PRESETS).map(([p, name]) => ({ p, ...mini($('#presets'), name, { preset: p }) }));
const tplThumbs = TEMPLATES.map((tp, i) => ({ tp, ...mini($('#templates'), tp.name, { tpl: i }) }));
$('[data-k="banner.font"]').innerHTML = FONTS.map(f => `<option style="font-family:'${f}'">${f}</option>`).join('');

function loop(ms) {
  const t = (ms / (FRAMES / FPS * 1000)) % 1;
  if (S.banner.on) {
    const [w, h] = SIZES[S.banner.size] || SIZES.banner;
    if (bannerCv.width !== w || bannerCv.height !== h) Object.assign(bannerCv, { width: w, height: h });
    draw(bannerCv.getContext('2d'), t, S.banner);
  }
  // solo se dibujan las miniaturas del panel visible
  if (presetThumbs[0].b.offsetParent) for (const { cv, p, b } of presetThumbs) {
    b.classList.toggle('on', p === S.banner.preset);
    draw(cv.getContext('2d'), t, { ...S.banner, preset: p, sub: '', text: S.banner.text || 'vyxcast' });
  }
  if (tplThumbs[0].b.offsetParent) for (const { cv, tp } of tplThumbs) draw(cv.getContext('2d'), t, { ...DEF.banner, ...tp.banner, sub: '' });
  requestAnimationFrame(loop);
}

// ---------- Editores ----------
const imgRow = (i, k, ph) => `<div class="row"><input data-k="embeds.${i}.${k}" placeholder="${ph}"><button class="mini" data-act="gif" data-t="embeds.${i}.${k}">GIF</button></div>`;
function renderEmbeds() {
  $('#embeds').innerHTML = S.embeds.map((e, i) => `
  <fieldset class="embed" style="--c:${esc(e.color)}">
    <div class="row"><input type="color" data-k="embeds.${i}.color" aria-label="Color"><input data-k="embeds.${i}.title" placeholder="Título" maxlength="256"><button class="mini ghost" data-act="delEmbed" data-i="${i}" aria-label="Quitar embed">✕</button></div>
    <input data-k="embeds.${i}.url" placeholder="Enlace del título (opcional)">
    <textarea data-k="embeds.${i}.description" rows="3" maxlength="4096" placeholder="Descripción (admite markdown)"></textarea>
    <div class="row"><input data-k="embeds.${i}.author" placeholder="Autor" maxlength="256"><input data-k="embeds.${i}.author_icon" placeholder="Icono del autor (URL)"></div>
    ${imgRow(i, 'image', i === 0 && S.banner.on ? 'Imagen grande (vacía = banner animado)' : 'Imagen o GIF grande (URL)')}
    ${imgRow(i, 'thumbnail', 'Miniatura (URL)')}
    ${e.fields.map((f, j) => `<div class="row"><input data-k="embeds.${i}.fields.${j}.name" placeholder="Campo" maxlength="256"><input data-k="embeds.${i}.fields.${j}.value" placeholder="Valor" maxlength="1024"><label class="chk"><input type="checkbox" data-k="embeds.${i}.fields.${j}.inline">en línea</label><button class="mini ghost" data-act="delField" data-i="${i}" data-j="${j}" aria-label="Quitar campo">✕</button></div>`).join('')}
    <div class="row"><button class="mini" data-act="addField" data-i="${i}">+ Campo</button><input data-k="embeds.${i}.footer" placeholder="Pie" maxlength="2048"><label class="chk"><input type="checkbox" data-k="embeds.${i}.timestamp">hora</label></div>
  </fieldset>`).join('') || '<p class="empty">Sin embeds. Añade uno para tarjetas con color, campos e imágenes.</p>';
  fill($('#embeds'));
}
function renderButtons() {
  $('#buttons').innerHTML = S.buttons.map((b, i) => `<div class="row">
    <input class="emo" data-k="buttons.${i}.emoji" placeholder="😀" maxlength="8" aria-label="Emoji"><input data-k="buttons.${i}.label" placeholder="Texto" maxlength="80"><input data-k="buttons.${i}.url" placeholder="https://…"><button class="mini ghost" data-act="delBtn" data-i="${i}" aria-label="Quitar botón">✕</button></div>`).join('')
    || '<p class="empty">Sin botones.</p>';
  fill($('#buttons'));
}
function renderHooks() {
  $('#hookSel').innerHTML = S.hooks.length
    ? S.hooks.map((h, i) => `<option value="${i}"># ${esc(h.name)}</option>`).join('')
    : '<option>Conecta un canal</option>';
  $('#hookSel').value = S.hook;
  $('#hookList').innerHTML = S.hooks.map((h, i) => `<div class="item"><span class="dot"></span><b># ${esc(h.name)}</b><button class="mini ghost" data-act="delHook" data-i="${i}">Desconectar</button></div>`).join('')
    || '<p class="empty">Aún no hay canales conectados.</p>';
}
function renderLib() {
  $('#drafts').innerHTML = S.drafts.map((d, i) => `<div class="item"><b>${esc(d.name)}</b><small>${ago(d.at)}</small><button class="mini" data-act="loadDraft" data-i="${i}">Abrir</button><button class="mini ghost" data-act="delDraft" data-i="${i}" aria-label="Borrar diseño">✕</button></div>`).join('')
    || '<p class="empty">Guarda un diseño con «Guardar diseño» para reutilizarlo.</p>';
  $('#history').innerHTML = S.history.map((h, i) => `<div class="item"><b>${esc(h.label)}</b><small># ${esc(h.name)} · ${ago(h.at)}</small><button class="mini" data-act="editMsg" data-i="${i}">Editar</button><button class="mini ghost" data-act="delMsg" data-i="${i}">Borrar</button></div>`).join('')
    || '<p class="empty">Los mensajes que envíes aparecerán aquí para editarlos o borrarlos.</p>';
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
  const hook = S.hooks[S.hook], btns = S.buttons.filter(b => b.label);
  $('#preview').innerHTML = `<div class="chan"># ${esc(hook?.name || 'canal')}${S.thread_name && !S.thread_id ? ` <span>› ${esc(S.thread_name)}</span>` : ''}</div><div class="msg">
    <img class="av" src="${esc(S.avatar_url || AVATAR)}" alt="">
    <div class="body"><div class="meta"><b>${esc(S.username || 'Webhook')}</b><span class="bot">APP</span><time>Hoy a las ${now()}</time>${S.silent ? '<span class="mute" title="Silencioso">🔕</span>' : ''}</div>
    ${S.content ? `<div class="md">${md(S.content)}</div>` : ''}
    ${S.banner.on && !bannerInEmbed() ? '<div class="att" data-banner></div>' : ''}
    ${S.embeds.map((e, i) => embedHTML(e, i === 0 && bannerInEmbed())).join('')}
    ${btns.length ? `<div class="lbtns">${btns.map(b => `<span class="lbtn">${esc(b.emoji)} ${esc(b.label)} <svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M14 3h7v7h-2V6.4l-8.3 8.3-1.4-1.4L17.6 5H14V3ZM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/></svg></span>`).join('')}</div>` : ''}
    </div></div>`;
  $('#preview [data-banner]')?.append(bannerCv);
  const total = embedChars();
  $('#count').innerHTML = `<b class="${S.content.length > 2000 ? 'over' : ''}">${S.content.length}</b>/2000 · <b class="${total > 6000 ? 'over' : ''}">${total}</b>/6000`;
  $('#editBar').hidden = !editing;
  $('#send span').textContent = editing ? 'Actualizar' : 'Enviar';
}
const embedChars = () => S.embeds.reduce((n, e) => n + e.title.length + e.description.length + e.author.length + e.footer.length
  + e.fields.reduce((m, f) => m + f.name.length + f.value.length, 0), 0);

function all() {
  save(); renderHooks(); renderEmbeds(); renderButtons(); renderLib(); fill(); renderPreview();
  $('#bgClear').hidden = !S.banner.bgImg;
}

// ---------- Avisos ----------
function toast(msg, cls = '') {
  const t = Object.assign(document.createElement('div'), { className: 'toast ' + cls, textContent: msg });
  $('#toasts').append(t);
  setTimeout(() => t.classList.add('out'), 4000); setTimeout(() => t.remove(), 4500);
}
function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 70; i++) {
    const s = Object.assign(document.createElement('i'), { className: 'cf' });
    s.style.cssText = `left:${50 + (Math.random() - 0.5) * 60}vw;background:hsl(${280 + Math.random() * 140} 90% 65%);animation-delay:${Math.random() * 0.3}s;--x:${(Math.random() - 0.5) * 400}px;--r:${Math.random() * 1080}deg`;
    document.body.append(s); setTimeout(() => s.remove(), 2400);
  }
}
const busy = label => {
  const b = $('#send'); b.disabled = !!label; b.classList.toggle('busy', !!label);
  $('#send span').textContent = label || (editing ? 'Actualizar' : 'Enviar');
};

// ---------- Envío ----------
const clean = o => Object.fromEntries(Object.entries(o)
  .filter(([, v]) => v != null && v !== '' && v !== false && !(Array.isArray(v) && !v.length))
  .map(([k, v]) => [k, v && typeof v === 'object' && !Array.isArray(v) ? clean(v) : v]));

export function payload(file, edit = false) {
  const embeds = S.embeds.map((e, i) => clean({
    color: parseInt(e.color.slice(1), 16), title: e.title, url: e.url, description: e.description,
    author: e.author ? { name: e.author, icon_url: e.author_icon } : null,
    thumbnail: e.thumbnail ? { url: e.thumbnail } : null,
    image: e.image ? { url: e.image } : file && i === 0 ? { url: 'attachment://' + file } : null,
    footer: e.footer ? { text: e.footer } : null,
    timestamp: e.timestamp ? new Date().toISOString() : null,
    fields: e.fields.filter(f => f.name && f.value).map(f => ({ name: f.name, value: f.value, inline: !!f.inline })),
  })).filter(e => Object.keys(e).some(k => k !== 'color')); // Discord rechaza embeds vacíos
  const btns = S.buttons.filter(b => b.label && URL_RE.test(b.url))
    .map(b => clean({ type: 2, style: 5, label: b.label, url: b.url, emoji: b.emoji ? { name: b.emoji } : null }));
  const p = { allowed_mentions: { parse: S.mentions ? ['everyone', 'roles', 'users'] : [] } };
  if (S.content || edit) p.content = S.content;
  if (embeds.length || edit) p.embeds = embeds; // al editar, una lista vacía borra los anteriores
  if (btns.length || edit) p.components = btns.length ? [{ type: 1, components: btns }] : [];
  if (edit) p.attachments = file ? [{ id: 0, filename: file }] : []; // sustituye el GIF antiguo
  else {
    if (S.username) p.username = S.username;
    if (S.avatar_url) p.avatar_url = S.avatar_url;
    if (S.thread_name && !S.thread_id) p.thread_name = S.thread_name;
    if (S.silent) p.flags = 4096; // SUPPRESS_NOTIFICATIONS
  }
  return p;
}

function validate() {
  if (S.content.length > 2000) return 'El texto supera los 2000 caracteres';
  if (embedChars() > 6000) return 'Los embeds superan los 6000 caracteres en total';
  if (S.buttons.some(b => (b.label || b.url) && !(b.label && URL_RE.test(b.url)))) return 'Cada botón necesita texto y una URL que empiece por https://';
  if (S.thread_id && !/^\d+$/.test(S.thread_id)) return 'El ID del hilo solo lleva números';
}
const discordError = (r, j) => r.status === 429 ? `Demasiados envíos seguidos: espera ${Math.ceil(j.retry_after || 1)} s`
  : j.message ? j.message + (j.errors ? ' · ' + JSON.stringify(j.errors).slice(0, 180) : '') : 'Error HTTP ' + r.status;

async function send() {
  const hook = editing ? S.hooks.find(h => h.url === editing.url) : S.hooks[S.hook];
  if (!hook) return toast(editing ? 'Ese canal ya no está conectado' : 'Conecta un canal en Destino', 'err');
  const bad = validate(); if (bad) return toast(bad, 'err');
  try {
    const fd = new FormData(), file = S.banner.on ? 'banner.gif' : null;
    if (file) {
      busy('Renderizando…');
      const gif = await toGif(S.banner);
      if (gif.size > 10 * 1048576) throw new Error(`El GIF pesa ${(gif.size / 1048576).toFixed(1)} MB (máx. 10): usa el formato Banner`);
      fd.append('files[0]', gif, file);
    }
    const p = payload(file, !!editing);
    if (!p.content && !p.embeds?.length && !file && !p.components?.length) throw new Error('El mensaje está vacío');
    fd.append('payload_json', JSON.stringify(p));
    const thread = editing ? editing.thread_id : S.thread_id;
    const q = new URLSearchParams({ wait: 'true', with_components: 'true', ...(thread && { thread_id: thread }) });
    busy(editing ? 'Actualizando…' : 'Enviando…');
    const r = await fetch(`${hook.url}${editing ? '/messages/' + editing.id : ''}?${q}`, { method: editing ? 'PATCH' : 'POST', body: fd });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(discordError(r, j));
    const label = S.embeds[0]?.title || (S.banner.on && S.banner.text) || S.content.slice(0, 60) || 'Mensaje';
    const entry = { id: j.id, url: hook.url, name: hook.name, thread_id: thread, at: Date.now(), label, design: design() };
    const k = editing ? S.history.findIndex(h => h.id === editing.id) : -1;
    if (k >= 0) S.history[k] = entry; else S.history = [entry, ...S.history].slice(0, 15);
    toast(editing ? 'Mensaje actualizado ✦' : `Enviado a #${hook.name} ✦`, 'ok'); celebrate();
    editing = null; all();
  } catch (e) { toast(e.message, 'err'); } finally { busy(false); }
}

async function deleteMsg(i) {
  const h = S.history[i];
  if (!confirm(`¿Borrar en Discord el mensaje «${h.label}»? No se puede deshacer.`)) return;
  const r = await fetch(`${h.url}/messages/${h.id}${h.thread_id ? '?thread_id=' + h.thread_id : ''}`, { method: 'DELETE' });
  if (!r.ok && r.status !== 404) return toast(discordError(r, await r.json().catch(() => ({}))), 'err'); // 404 = ya no existe
  S.history.splice(i, 1); if (editing?.id === h.id) editing = null;
  all(); toast('Mensaje borrado', 'ok');
}

async function addHook() {
  const url = $('#hookUrl').value.trim().split('?')[0];
  if (!HOOK_RE.test(url)) return toast('Esa URL no es un webhook de Discord', 'err');
  const r = await fetch(url).catch(() => null); // comprueba que existe y toma su nombre
  if (!r?.ok) return toast('Discord no reconoce ese webhook (¿lo borraron?)', 'err');
  const w = await r.json();
  S.hooks.push({ name: $('#hookName').value.trim().replace(/^#/, '') || w.name || 'canal', url });
  S.hook = S.hooks.length - 1; $('#hookUrl').value = $('#hookName').value = '';
  all(); toast('Canal conectado ✦', 'ok');
}

// ---------- Buscador de GIFs (GIPHY) ----------
let gifTarget = null, gifTimer;
async function gifSearch(q) {
  if (!S.giphyKey) return $('#gifGrid').innerHTML = '<p class="hint">Pon tu API key de GIPHY en Opciones, o pega la URL de un GIF directamente.</p>';
  const r = await fetch(`https://api.giphy.com/v1/gifs/${q ? 'search' : 'trending'}?api_key=${encodeURIComponent(S.giphyKey)}&q=${encodeURIComponent(q)}&limit=30&rating=pg-13&lang=es`).catch(() => null);
  const { data = [], meta } = await r?.json().catch(() => ({})) || {};
  $('#gifGrid').innerHTML = data.length
    ? data.map(g => `<img loading="lazy" src="${esc(g.images.fixed_width.url)}" data-url="${esc(g.images.original.url)}" alt="${esc(g.title)}">`).join('')
    : `<p class="hint">${esc(meta?.msg || 'Sin resultados')}</p>`;
}

// ---------- Programar ----------
let sched = null;
function schedule() {
  if (sched) { clearInterval(sched); sched = null; $('#schedBtn').textContent = 'Programar'; return $('#schedInfo').textContent = 'Programación cancelada.'; }
  const at = new Date($('#schedAt').value).getTime();
  if (!(at > Date.now())) return toast('Elige una fecha y hora futuras', 'err');
  $('#schedBtn').textContent = 'Cancelar';
  const tick = () => {
    const left = at - Date.now();
    if (left > 0) return $('#schedInfo').textContent = 'Se enviará en ' + new Date(left).toISOString().slice(11, 19) + (left > 864e5 ? ` (+${Math.floor(left / 864e5)} d)` : '') + '. No cierres la pestaña.';
    clearInterval(sched); sched = null; $('#schedBtn').textContent = 'Programar'; $('#schedInfo').textContent = 'Enviado a la hora programada.'; send();
  };
  sched = setInterval(tick, 1000); tick();
}

// ---------- Eventos ----------
document.addEventListener('input', e => {
  const k = e.target.dataset.k; if (!k) return;
  set(k, e.target.type === 'checkbox' ? e.target.checked : e.target.value);
  save(); renderPreview();
  if (k === 'banner.on') renderEmbeds();
  if (k.endsWith('.color')) e.target.closest('.embed')?.style.setProperty('--c', e.target.value);
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act],[data-preset],[data-tpl],[data-tab],[data-pv],[data-wrap],[data-line]'); if (!b) return;
  const { act, i, j, t, preset, tpl, tab, pv, wrap, line } = b.dataset;
  if (tab) {
    document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== tab; });
    return;
  }
  if (pv) { document.querySelectorAll('[data-pv]').forEach(x => x.classList.toggle('on', x === b)); return $('#preview').classList.toggle('mob', pv === 'mob'); }
  if (wrap || line) return format(wrap, line);
  if (preset) { S.banner.preset = preset; return save(); }
  if (tpl) { applyDesign(TEMPLATES[tpl]); return toast(`Plantilla «${TEMPLATES[tpl].name}» cargada`, 'ok'); }
  if (act === 'gif') { gifTarget = t; $('#gifDlg').showModal(); $('#gifQ').focus(); return gifSearch($('#gifQ').value.trim()); }
  if (act === 'delMsg') return deleteMsg(i);
  if (act === 'editMsg') {
    const h = S.history[i];
    applyDesign(h.design); editing = { id: h.id, url: h.url, thread_id: h.thread_id }; renderPreview();
    return toast('Cambia lo que quieras y pulsa Actualizar', 'ok');
  }
  if (act === 'loadDraft') { applyDesign(S.drafts[i].design); return toast(`«${S.drafts[i].name}» abierto`, 'ok'); }
  if (act === 'delDraft' && !confirm(`¿Borrar el diseño «${S.drafts[i].name}»?`)) return;
  if (act === 'delHook' && !confirm(`¿Desconectar #${S.hooks[i].name} de este navegador?`)) return;
  ({
    delEmbed: () => S.embeds.splice(i, 1),
    addField: () => S.embeds[i].fields.length < 25 && S.embeds[i].fields.push({ name: '', value: '', inline: true }),
    delField: () => S.embeds[i].fields.splice(j, 1),
    delBtn: () => S.buttons.splice(i, 1),
    delDraft: () => S.drafts.splice(i, 1),
    delHook: () => { S.hooks.splice(i, 1); S.hook = 0; },
  })[act]?.();
  all();
});

// Botones de formato del texto: envuelven la selección o añaden un prefijo a la línea.
function format(wrap, line) {
  const ta = $('#content'), { selectionStart: a, selectionEnd: z, value: v } = ta;
  if (wrap) ta.setRangeText(wrap + v.slice(a, z) + wrap, a, z, 'select');
  else { const ls = v.lastIndexOf('\n', a - 1) + 1; ta.setRangeText(line, ls, ls, 'end'); }
  ta.focus(); ta.dispatchEvent(new Event('input', { bubbles: true }));
}

$('#embedAdd').onclick = () => { if (S.embeds.length < 10) S.embeds.push(blankEmbed()); all(); };
$('#btnAdd').onclick = () => { if (S.buttons.length < 5) S.buttons.push({ label: '', url: '', emoji: '' }); all(); };
$('#hookSel').onchange = e => { S.hook = +e.target.value; save(); renderPreview(); };
$('#hookAdd').onclick = addHook;
$('#send').onclick = send;
$('#editCancel').onclick = () => { editing = null; renderPreview(); };
$('#schedBtn').onclick = schedule;
$('#gifDl').onclick = async () => {
  toast('Renderizando GIF…');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(await toGif(S.banner)), download: 'banner.gif' });
  a.click(); toast('GIF descargado ✦', 'ok');
};
$('#bgFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { // se reduce y comprime para que quepa en el almacenamiento del navegador
    const bm = await createImageBitmap(f), k = Math.min(1, 800 / Math.max(bm.width, bm.height));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(bm.width * k), height: Math.round(bm.height * k) });
    c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    S.banner.bgImg = c.toDataURL('image/jpeg', 0.82); all();
  } catch { toast('No se pudo leer esa imagen', 'err'); }
};
$('#bgClear').onclick = () => { S.banner.bgImg = ''; all(); };
$('#saveDraft').onclick = () => {
  const name = prompt('Nombre del diseño', S.embeds[0]?.title || S.banner.text || 'Mi diseño'); if (!name) return;
  S.drafts.unshift({ name, at: Date.now(), design: design() }); all(); toast('Diseño guardado en Biblioteca ✦', 'ok');
};
$('#share').onclick = async () => {
  const d = design(); d.banner.bgImg = ''; // la imagen no cabe en un enlace; webhooks y key nunca se incluyen
  const link = location.origin + location.pathname + '#m=' + encodeURIComponent(b64e(JSON.stringify(d)));
  try { await navigator.clipboard.writeText(link); toast('Enlace copiado: abre este diseño en cualquier navegador', 'ok'); }
  catch { prompt('Copia el enlace:', link); }
};
$('#reset').onclick = () => {
  if (!confirm('¿Empezar un mensaje nuevo? Se perderán los cambios sin guardar.')) return;
  applyDesign(Object.fromEntries(DESIGN.filter(k => k !== 'username' && k !== 'avatar_url').map(k => [k, structuredClone(DEF[k])])));
};
$('#gifQ').oninput = e => { clearTimeout(gifTimer); gifTimer = setTimeout(() => gifSearch(e.target.value.trim()), 350); };
$('#gifGrid').onclick = e => { const url = e.target.dataset?.url; if (url) { set(gifTarget, url); $('#gifDlg').close(); all(); } };
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !$('#send').disabled) send(); });
// Foco de luz que sigue al ratón en los paneles
document.addEventListener('pointermove', e => {
  const p = e.target.closest?.('.glow'); if (!p) return;
  const r = p.getBoundingClientRect();
  p.style.setProperty('--mx', e.clientX - r.left + 'px'); p.style.setProperty('--my', e.clientY - r.top + 'px');
});

all();
requestAnimationFrame(loop);
