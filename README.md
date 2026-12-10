# vyxcast

Estudio para diseñar mensajes de Discord con **banners animados**, GIFs, embeds y botones, y enviarlos a tu servidor desde el navegador.

**Web:** https://vyxode.github.io/vyxcast/

## Qué hace

- **Banners animados generados en tu navegador**: texto, subtítulo, 10 efectos (Neón, Glitch, Ola arcoíris, Máquina de escribir, Brillo metálico, Chispas, Hiperespacio, Rebote, Matrix, Aurora), 8 fuentes, 3 formatos, colores y tu propia imagen de fondo. Se convierte en un GIF que viaja adjunto al mensaje.
- **Embeds completos**: color, título con enlace, descripción, autor, campos, imagen, miniatura, pie y hora (hasta 10).
- **Buscador de GIFs** (GIPHY) para imágenes y miniaturas.
- **Botones de enlace** con emoji (hasta 5).
- **Vista previa en directo** con el aspecto de Discord, en modo escritorio o móvil.
- **Biblioteca**: 7 plantillas (Bienvenida, Anuncio, Evento, Sorteo, Actualización, Reglas, En directo), tus diseños guardados y el historial de mensajes enviados, que puedes **editar o borrar** después.
- **Opciones de entrega**: envío silencioso, permitir o bloquear menciones, publicar en hilos o crear posts en canales foro, y programar el envío.
- **Varios canales**: conecta varios webhooks y elige a cuál enviar.
- **Compartir**: copia un enlace con el diseño (nunca incluye tus webhooks ni tu API key).
- Atajo **Ctrl + Enter** para enviar.

## Puesta en marcha

1. En Discord: *Editar canal → Integraciones → Webhooks → Nuevo webhook → Copiar URL del webhook*.
2. Abre la web, pega la URL en **Destino** y pulsa *Conectar*.
3. (Opcional) Para buscar GIFs, crea una app gratis en [developers.giphy.com](https://developers.giphy.com) y pega la API key en **Opciones**.
4. Diseña el mensaje y pulsa **Enviar**.

## Cómo funciona

Es una web estática: no hay servidor ni bot que mantener encendido. El navegador manda el mensaje directamente al webhook de Discord, que publica con el nombre y el avatar que elijas. Los webhooks, la API key, los diseños y el historial se guardan solo en el `localStorage` de tu navegador.

> ⚠️ Quien tenga la URL de un webhook puede publicar en ese canal. No la compartas; si se filtra, bórrala en Discord y crea otra.

El envío programado necesita que la pestaña siga abierta hasta la hora indicada.

```
index.html          interfaz
css/app.css         estilos
js/app.js           editor, vista previa, biblioteca y envío
js/anim.js          efectos animados y exportación a GIF
js/templates.js     plantillas
js/vendor/          gifenc (MIT) para codificar el GIF
```

- **Nuevo efecto**: añade una función a `FX` en `js/anim.js` que dibuje un fotograma para `t` entre 0 y 1, y su nombre a `PRESETS`.
- **Nueva plantilla**: añade un objeto a la lista de `js/templates.js`.

## Desarrollo local

```
python -m http.server
```

y abre http://localhost:8000 (los módulos ES no funcionan abriendo el archivo directamente).
