# vyxcast

Diseña mensajes de Discord con **banners animados**, GIFs y embeds, y envíalos a tu servidor desde el navegador.

**Web:** https://vyxode.github.io/vyxcast/

## Qué hace

- **Banners animados generados en tu navegador**: escribes un texto, eliges un efecto (Neón, Glitch, Ola arcoíris, Máquina de escribir, Brillo metálico, Chispas, Hiperespacio, Rebote), fuente, formato y colores, y se convierte en un GIF que se adjunta al mensaje.
- **Buscador de GIFs** (GIPHY) para la imagen grande o la miniatura de cada embed.
- **Embeds completos**: color, título con enlace, descripción, autor, campos, imagen, miniatura, pie y hora (hasta 10).
- **Vista previa en directo** con el aspecto de Discord, markdown incluido.
- **Varios canales**: guarda varios webhooks y elige a cuál enviar.
- **Copiar enlace**: comparte un diseño por URL (nunca incluye tus webhooks ni tu API key).

## Puesta en marcha

1. En Discord: *Editar canal → Integraciones → Webhooks → Nuevo webhook → Copiar URL del webhook*.
2. Abre la web, pega la URL en **Destino** y pulsa *Guardar webhook*.
3. (Opcional) Para buscar GIFs, crea una app gratis en [developers.giphy.com](https://developers.giphy.com) y pega la API key en **Ajustes**.
4. Diseña el mensaje y pulsa **Enviar**.

## Cómo funciona

Es una web estática: no hay servidor ni bot alojado. El navegador manda el mensaje directamente al webhook de Discord, que publica con el nombre y el avatar que elijas (aparece con la etiqueta BOT). Los webhooks y la API key se guardan solo en el `localStorage` de tu navegador.

> ⚠️ Quien tenga la URL de un webhook puede publicar en ese canal. No la compartas; si se filtra, bórrala en Discord y crea otra.

```
index.html        interfaz
css/app.css       estilos
js/app.js         editor, vista previa y envío
js/anim.js        efectos animados y exportación a GIF
js/vendor/        gifenc (MIT) para codificar el GIF
```

Para añadir un efecto nuevo: escribe una función en `FX` (`js/anim.js`) que dibuje un fotograma para `t` entre 0 y 1, y añade su nombre a `PRESETS`.

## Desarrollo local

```
python -m http.server
```

y abre http://localhost:8000 (los módulos ES no funcionan abriendo el archivo directamente).
