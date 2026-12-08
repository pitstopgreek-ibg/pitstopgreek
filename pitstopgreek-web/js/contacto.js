/* =========================================================
   PitStop Greek · formulario de contacto
   Envía el mensaje directo al correo de la marca (FormSubmit).
   La primera vez, FormSubmit manda un correo de activación a
   pitstopgreek@gmail.com: hay que abrirlo y confirmar una sola vez.
   ========================================================= */
(function () {
  'use strict';
  const CORREO_DESTINO = 'pitstopgreek@gmail.com';
  const f = document.getElementById('cform');
  if (!f) return;
  const estado = document.getElementById('cformEstado');
  const boton = f.querySelector('button[type="submit"]');
  const decir = (txt, tipo) => { estado.textContent = txt; estado.className = 'cform__estado ' + (tipo || ''); };

  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    if (d._honey) return; // bot
    const nombre = (d.nombre || '').trim(), correo = (d.correo || '').trim();
    const asunto = (d.asunto || '').trim(), mensaje = (d.mensaje || '').trim();
    if (!nombre || !asunto || mensaje.length < 10) return decir('Completa tu nombre, el asunto y el mensaje.', 'error');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return decir('Revisa tu correo: así te respondemos.', 'error');
    if (!f.autorizo.checked) return decir('Marca la casilla de autorización de datos para enviar.', 'error');

    boton.disabled = true; decir('Enviando…');
    try {
      const r = await fetch('https://formsubmit.co/ajax/' + CORREO_DESTINO, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          _subject: 'Web PitStop Greek · ' + asunto,
          _template: 'table',
          _captcha: 'false',
          _replyto: correo,
          Nombre: nombre,
          Correo: correo,
          Asunto: asunto,
          Mensaje: mensaje,
          Pagina: location.href
        })
      });
      const res = await r.json().catch(() => ({}));
      if (!r.ok || String(res.success) === 'false') throw new Error(res.message || 'error');
      f.reset();
      decir('¡Listo! Tu mensaje llegó a PitStop Greek. Te respondemos pronto a tu correo.', 'ok');
    } catch (err) {
      const asuntoUrl = encodeURIComponent(asunto);
      const cuerpo = encodeURIComponent(mensaje + '\n\n' + nombre + ' · ' + correo);
      estado.className = 'cform__estado error';
      estado.innerHTML = 'No se pudo enviar ahora. <a href="mailto:' + CORREO_DESTINO + '?subject=' + asuntoUrl + '&body=' + cuerpo + '">Envíalo desde tu correo</a>.';
    } finally {
      boton.disabled = false;
    }
  });
})();
