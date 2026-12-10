// Plantillas listas para usar. Cada una reemplaza el texto, el banner, los embeds y los botones.
// Para añadir una nueva basta con otro objeto en la lista.
export const TEMPLATES = [
  {
    name: 'Bienvenida', content: '',
    banner: { text: '¡BIENVENIDO!', sub: 'a la comunidad', preset: 'pop', font: 'Bungee', c1: '#ffcc00', c2: '#ffffff', bg1: '#1a0b3d', bg2: '#3b0a45' },
    embeds: [{ color: '#ffcc00', title: '👋 ¡Nos alegra tenerte aquí!', description: 'Pásate por **#reglas**, preséntate en **#presentaciones** y elige tus roles.\n\n-# Si necesitas ayuda, menciona a un moderador.' }],
    buttons: [],
  },
  {
    name: 'Anuncio', content: '@everyone',
    banner: { text: 'ANUNCIO', sub: 'importante', preset: 'shine', font: 'Unbounded', c1: '#7c5cff', c2: '#ffffff', bg1: '#0a0f2c', bg2: '#22104a' },
    embeds: [{ color: '#7c5cff', title: '📢 Novedades', description: 'Escribe aquí el anuncio.\n\n> Lo más importante, destacado en una cita.', footer: 'Equipo del servidor', timestamp: true }],
    buttons: [],
  },
  {
    name: 'Evento', content: '@here',
    banner: { text: 'EVENTO', sub: 'este sábado', preset: 'sparks', font: 'Bebas Neue', c1: '#ff7a18', c2: '#fff4e0', bg1: '#1a0700', bg2: '#3d1200' },
    embeds: [{ color: '#ff7a18', title: '🎉 Torneo de la comunidad', description: 'Apúntate y trae a tus amigos.', fields: [
      { name: '📅 Día', value: 'Sábado', inline: true }, { name: '🕗 Hora', value: '20:00', inline: true }, { name: '📍 Dónde', value: '#eventos', inline: true }] }],
    buttons: [{ label: 'Apuntarme', url: '', emoji: '✅' }],
  },
  {
    name: 'Sorteo', content: '@everyone',
    banner: { text: 'SORTEO', sub: '¡participa!', preset: 'neon', font: 'Monoton', c1: '#22d3ee', c2: '#ffffff', bg1: '#020617', bg2: '#0c1a3a' },
    embeds: [{ color: '#22d3ee', title: '🎁 Gran sorteo', description: 'Reacciona con 🎉 para participar.', fields: [
      { name: 'Premio', value: 'Nitro 1 mes', inline: true }, { name: 'Ganadores', value: '1', inline: true }, { name: 'Termina', value: 'Domingo 22:00', inline: true }] }],
    buttons: [],
  },
  {
    name: 'Actualización', content: '',
    banner: { text: 'UPDATE', sub: 'v1.2', preset: 'glitch', font: 'Orbitron', c1: '#00e5ff', c2: '#ffffff', bg1: '#05010d', bg2: '#140a2e' },
    embeds: [{ color: '#00e5ff', title: '🛠️ Registro de cambios', description: '### Novedades\n- Primera novedad\n- Segunda novedad\n### Arreglos\n- Arreglo importante', timestamp: true }],
    buttons: [],
  },
  {
    name: 'Reglas', content: '',
    banner: { text: 'REGLAS', sub: 'léelas antes de hablar', preset: 'warp', font: 'Unbounded', c1: '#a78bfa', c2: '#ffffff', bg1: '#06040f', bg2: '#1b1037' },
    embeds: [{ color: '#a78bfa', title: '📜 Normas del servidor', description: '**1.** Respeta a todo el mundo.\n**2.** Nada de spam ni publicidad.\n**3.** Usa cada canal para lo suyo.\n**4.** Haz caso a los moderadores.', footer: 'Al quedarte aceptas estas normas' }],
    buttons: [],
  },
  {
    name: 'En directo', content: '@here',
    banner: { text: 'EN DIRECTO', sub: '¡conéctate ya!', preset: 'aurora', font: 'Bungee', c1: '#ff2b6a', c2: '#ffffff', bg1: '#12000a', bg2: '#2b0418' },
    embeds: [{ color: '#ff2b6a', title: '🔴 Estamos en directo', description: 'Ven a pasar el rato con nosotros.' }],
    buttons: [{ label: 'Ver directo', url: '', emoji: '📺' }],
  },
];
