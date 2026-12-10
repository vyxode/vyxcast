// Banners animados: cada efecto dibuja un fotograma para t ∈ [0,1) y el bucle cierra sin saltos.
import { GIFEncoder, quantize, applyPalette } from './vendor/gifenc.js';

export const SIZES = { banner: [600, 200], wide: [640, 360], square: [400, 400] };
export const FONTS = ['Bungee', 'Unbounded', 'Monoton', 'Orbitron', 'Bebas Neue', 'Press Start 2P', 'Pacifico', 'Manrope'];
export const FRAMES = 48, FPS = 24; // 2 s por vuelta
const TAU = Math.PI * 2;
// aleatorio determinista: el mismo fotograma siempre sale igual (vista previa = GIF)
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const font = (o, px) => `${px}px "${o.font}", sans-serif`;
const scratch = new Map(), IMG = new Map();
export const loadImg = src => {
  if (!IMG.has(src)) IMG.set(src, Object.assign(new Image(), { src }));
  return IMG.get(src);
};
const off = (W, H) => {
  const k = W + 'x' + H;
  if (!scratch.has(k)) scratch.set(k, Object.assign(document.createElement('canvas'), { width: W, height: H }));
  return scratch.get(k);
};

// Escribe letra a letra con un desplazamiento/estilo propio por carácter.
function letters(ctx, s, cy, W, each) {
  const ch = [...s], ws = ch.map(c => ctx.measureText(c).width);
  let x = W / 2 - ws.reduce((a, b) => a + b, 0) / 2;
  ctx.textAlign = 'left';
  ch.forEach((c, i) => { each(c, i, ch.length, x + ws[i] / 2); ctx.fillText(c, x, cy); x += ws[i]; });
  ctx.textAlign = 'center';
}

const FX = {
  neon(ctx, t, o, W, H, s, px, cy) {
    const flick = (t > 0.62 && t < 0.66) || (t > 0.7 && t < 0.72) ? 0.35 : 1;
    const pulse = 0.75 + 0.25 * Math.sin(t * TAU);
    ctx.lineWidth = Math.max(2, px / 22);
    ctx.shadowColor = ctx.strokeStyle = o.c1;
    ctx.shadowBlur = px * 0.5 * pulse * flick;
    ctx.globalAlpha = flick; ctx.strokeText(s, W / 2, cy);
    ctx.shadowBlur = px * 0.2 * pulse; ctx.fillStyle = o.c2; ctx.fillText(s, W / 2, cy);
    ctx.globalAlpha = 1;
  },
  glitch(ctx, t, o, W, H, s, px, cy) {
    const f = Math.floor(t * FRAMES), hit = rnd(f) > 0.6, d = px * (hit ? 0.08 : 0.02);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#ff0040'; ctx.fillText(s, W / 2 - d, cy);
    ctx.fillStyle = '#00e5ff'; ctx.fillText(s, W / 2 + d, cy + (hit ? d / 2 : 0));
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = o.c2; ctx.fillText(s, W / 2, cy);
    if (hit) for (let i = 0; i < 4; i++) { // franjas desplazadas
      const y = rnd(f * 7 + i) * H, h = 3 + rnd(f + i) * H * 0.08;
      ctx.drawImage(ctx.canvas, 0, y, W, h, (rnd(f * 3 + i) - 0.5) * px * 0.5, y, W, h);
    }
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
  },
  wave(ctx, t, o, W, H, s, px, cy) {
    letters(ctx, s, cy, W, (c, i, n) => {
      ctx.fillStyle = ctx.shadowColor = `hsl(${(i * 360 / n + t * 360) % 360} 95% 62%)`;
      ctx.shadowBlur = px * 0.25;
      ctx.setTransform(1, 0, 0, 1, 0, Math.sin(TAU * (t - i / n)) * px * 0.12);
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  },
  type(ctx, t, o, W, H, s, px, cy) {
    const ch = [...s], shown = ch.slice(0, Math.min(ch.length, Math.floor(t * 1.6 * (ch.length + 1)))).join('');
    const x0 = W / 2 - ctx.measureText(s).width / 2;
    ctx.textAlign = 'left'; ctx.fillStyle = o.c2; ctx.shadowColor = o.c1; ctx.shadowBlur = px * 0.3;
    ctx.fillText(shown, x0, cy);
    if (Math.floor(t * 8) % 2 === 0) { ctx.fillStyle = o.c1; ctx.fillRect(x0 + ctx.measureText(shown).width + px * 0.05, cy - px * 0.42, px * 0.08, px * 0.84); }
    ctx.textAlign = 'center';
  },
  shine(ctx, t, o, W, H, s, px, cy) {
    const g = ctx.createLinearGradient(0, cy - px / 2, 0, cy + px / 2);
    g.addColorStop(0, o.c2); g.addColorStop(1, o.c1);
    ctx.fillStyle = g; ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = px * 0.15; ctx.shadowOffsetY = px * 0.06;
    ctx.fillText(s, W / 2, cy);
    ctx.shadowOffsetY = ctx.shadowBlur = 0;
    // banda de brillo recortada a la forma del texto
    const cv = off(W, H), c = cv.getContext('2d'), x = -W * 0.3 + t * W * 1.6;
    c.clearRect(0, 0, W, H); c.font = ctx.font; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#fff'; c.fillText(s, W / 2, cy);
    c.globalCompositeOperation = 'source-in';
    const b = c.createLinearGradient(x - px * 0.6, 0, x + px * 0.6, px * 0.5);
    b.addColorStop(0, 'rgba(255,255,255,0)'); b.addColorStop(0.5, 'rgba(255,255,255,.95)'); b.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = b; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
    ctx.drawImage(cv, 0, 0);
  },
  sparks(ctx, t, o, W, H, s, px, cy) {
    ctx.shadowColor = o.c1; ctx.shadowBlur = 8;
    for (let i = 0; i < 70; i++) {
      const p = (rnd(i) + t) % 1, x = rnd(i + 99) * W + Math.sin(TAU * (p * 2 + rnd(i + 7))) * 12;
      ctx.globalAlpha = Math.sin(Math.PI * p);
      ctx.fillStyle = i % 3 ? o.c1 : o.c2;
      ctx.beginPath(); ctx.arc(x, H * (1.1 - p * 1.25), 1 + rnd(i + 3) * 2.5 * (1 - p), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = px * (0.3 + 0.15 * Math.sin(TAU * t));
    ctx.fillStyle = o.c2; ctx.fillText(s, W / 2, cy);
  },
  warp(ctx, t, o, W, H, s, px, cy) {
    const R = Math.hypot(W, H) * 0.6;
    for (let i = 0; i < 120; i++) {
      const a = rnd(i) * TAU, z = (rnd(i + 50) + t) % 1, d = z * z * R, d0 = Math.max(0, z - 0.06) ** 2 * R;
      ctx.strokeStyle = i % 4 ? '#fff' : o.c1; ctx.globalAlpha = z; ctx.lineWidth = 0.5 + z * 2;
      ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * d0, H / 2 + Math.sin(a) * d0);
      ctx.lineTo(W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d); ctx.stroke();
    }
    const k = 1 + 0.04 * Math.sin(TAU * t);
    ctx.globalAlpha = 1; ctx.shadowColor = o.c1; ctx.shadowBlur = px * 0.35; ctx.fillStyle = o.c2;
    ctx.setTransform(k, 0, 0, k, W / 2 * (1 - k), cy * (1 - k)); ctx.fillText(s, W / 2, cy);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  },
  pop(ctx, t, o, W, H, s, px, cy) {
    ctx.shadowColor = o.c1; ctx.shadowBlur = px * 0.25;
    letters(ctx, s, cy, W, (c, i, n, mx) => {
      const k = Math.min(1, Math.max(0, (t - i * 0.035) / 0.25));
      const sc = 1 - Math.cos(k * Math.PI * 3) * Math.exp(-5 * k); // rebote elástico
      ctx.fillStyle = i % 2 ? o.c1 : o.c2;
      ctx.setTransform(sc, 0, 0, sc, mx * (1 - sc), cy * (1 - sc));
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  },
  matrix(ctx, t, o, W, H, s, px, cy) {
    const fs = 12;
    ctx.save(); ctx.font = `${fs}px monospace`;
    for (let i = 0; i < Math.ceil(W / fs); i++) {
      const sp = 1 + Math.floor(rnd(i) * 2), head = ((rnd(i + 9) + t * sp) % 1) * H * 1.6; // velocidad entera = bucle perfecto
      for (let k = 0; k < 12; k++) {
        const y = head - k * fs; if (y < 0 || y > H) continue;
        ctx.globalAlpha = (1 - k / 12) * 0.8; ctx.fillStyle = k ? o.c1 : '#fff';
        ctx.fillText(String.fromCharCode(0x30A0 + Math.floor(rnd(i * 31 + k + Math.floor(t * 12)) * 96)), i * fs + fs / 2, y);
      }
    }
    ctx.restore();
    ctx.shadowColor = o.c1; ctx.shadowBlur = px * 0.4; ctx.fillStyle = o.c2; ctx.fillText(s, W / 2, cy);
  },
  aurora(ctx, t, o, W, H, s, px, cy) {
    ctx.globalCompositeOperation = 'lighter';
    [o.c1, '#7c5cff', '#22d3ee'].forEach((c, i) => {
      const a = TAU * (t + i / 3), x = W / 2 + Math.cos(a) * W * 0.3, y = H / 2 + Math.sin(a * 2) * H * 0.2;
      const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(W, H) * 0.45);
      g.addColorStop(0, c + '99'); g.addColorStop(1, c + '00');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    });
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = px * 0.2; ctx.fillStyle = o.c2; ctx.fillText(s, W / 2, cy);
  },
};
export const PRESETS = { neon: 'Neón', glitch: 'Glitch', wave: 'Ola arcoíris', type: 'Máquina de escribir', shine: 'Brillo metálico', sparks: 'Chispas', warp: 'Hiperespacio', pop: 'Rebote', matrix: 'Matrix', aurora: 'Aurora' };

// Ajusta el tamaño de letra para que el texto quepa a lo ancho.
function fit(ctx, s, o, W, max) {
  ctx.font = font(o, max);
  const w = ctx.measureText(s).width;
  return w > W * 0.88 ? max * W * 0.88 / w : max;
}

export function draw(ctx, t, o) {
  const { width: W, height: H } = ctx.canvas, s = o.text || ' ';
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  Object.assign(ctx, { globalAlpha: 1, globalCompositeOperation: 'source-over', shadowBlur: 0, shadowOffsetY: 0, textAlign: 'center', textBaseline: 'middle' });
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, o.bg1); g.addColorStop(1, o.bg2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const im = o.bgImg && loadImg(o.bgImg);
  if (im?.complete && im.naturalWidth) { // imagen propia con zoom lento y el degradado encima para que el texto se lea
    const k = Math.max(W / im.naturalWidth, H / im.naturalHeight) * (1.04 + 0.04 * Math.sin(TAU * t));
    const w = im.naturalWidth * k, h = im.naturalHeight * k;
    ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
    ctx.globalAlpha = 0.55; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  }
  const px = fit(ctx, s, o, W, H * (o.sub ? 0.36 : 0.46)), cy = H * (o.sub ? 0.44 : 0.5);
  ctx.font = font(o, px);
  (FX[o.preset] || FX.neon)(ctx, t, o, W, H, s, px, cy);
  if (o.sub) {
    Object.assign(ctx, { globalAlpha: 1, shadowBlur: 0 });
    ctx.font = font(o, fit(ctx, o.sub, o, W, px * 0.4));
    ctx.fillStyle = o.c2; ctx.fillText(o.sub, W / 2, cy + px * 0.78);
  }
}

// Renderiza el bucle completo a un GIF (Blob) dentro del navegador.
export async function toGif(o) {
  const [W, H] = SIZES[o.size] || SIZES.banner;
  const ctx = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true });
  await document.fonts.load(font(o, 40)).catch(() => {});
  if (o.bgImg) await loadImg(o.bgImg).decode().catch(() => {});
  const gif = GIFEncoder();
  for (let i = 0; i < FRAMES; i++) {
    draw(ctx, i / FRAMES, o);
    const { data } = ctx.getImageData(0, 0, W, H), pal = quantize(data, 256);
    gif.writeFrame(applyPalette(data, pal), W, H, { palette: pal, delay: 1000 / FPS });
    if (i % 6 === 5) await new Promise(r => setTimeout(r)); // no bloquear la interfaz
  }
  gif.finish();
  return new Blob([gif.bytes()], { type: 'image/gif' });
}
