/* =========================================================
   PitStop Greek · funciones legales
   - Rellena los datos del comerciante (objeto LEGAL en productos.js)
   - Aviso de cookies / almacenamiento local con elección del usuario
   - Exige autorización de datos y términos antes de enviar el pedido
   ========================================================= */
(function () {
  'use strict';
  const D = (typeof LEGAL !== 'undefined') ? LEGAL : {};
  const CLAVE = 'pitstop-consentimiento';
  const VERSION = D.version || '1';

  // ---------- 1. Datos del comerciante ----------
  document.querySelectorAll('[data-legal]').forEach(el => {
    const v = D[el.dataset.legal];
    if (v) { el.textContent = v; el.classList.remove('pendiente'); }
    else { el.textContent = '[pendiente]'; el.classList.add('pendiente'); }
  });

  // ---------- 2. Aviso de cookies ----------
  const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || 'null'); } catch (e) { return null; } };
  const guardar = op => {
    // Se guarda prueba de la elección: fecha, versión del aviso y opción (Decreto 1377/2013, art. 8)
    try { localStorage.setItem(CLAVE, JSON.stringify({ opcion: op, version: VERSION, fecha: new Date().toISOString() })); } catch (e) {}
  };

  function aviso() {
    if (document.getElementById('aviso-cookies')) return;
    const c = document.createElement('section');
    c.id = 'aviso-cookies'; c.className = 'cookies'; c.setAttribute('role', 'dialog');
    c.setAttribute('aria-label', 'Aviso de cookies y almacenamiento');
    c.innerHTML = `
      <p><b>Cookies y almacenamiento.</b> Este sitio solo guarda en tu navegador lo necesario para que funcione la bolsa de compras, mantener abierta tu cuenta y recordar esta elección. No usamos cookies de publicidad ni de análisis. <a href="legal.html#cookies">Política de cookies</a> · <a href="legal.html#privacidad">Privacidad</a></p>
      <div class="cookies__acc">
        <button class="btn btn--rojo" data-op="aceptar">Aceptar</button>
        <button class="btn btn--linea" data-op="necesarias">Solo necesarias</button>
      </div>`;
    document.body.appendChild(c);
    c.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { guardar(b.dataset.op); c.remove(); });
  }
  const previo = leer();
  if (!previo || previo.version !== VERSION) aviso();
  document.querySelectorAll('[data-cookies]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); aviso(); }));

  // ---------- 3. Autorización antes de enviar el pedido ----------
  const enviar = document.getElementById('enviar');
  const chk = document.getElementById('autorizo');
  if (enviar && chk) {
    const estado = () => { enviar.disabled = !chk.checked; enviar.setAttribute('aria-disabled', String(!chk.checked)); };
    chk.addEventListener('change', estado); estado();
    // Bloquea el envío (fase de captura) si no hay autorización
    enviar.addEventListener('click', e => {
      if (!chk.checked) { e.stopImmediatePropagation(); e.preventDefault(); chk.focus(); return; }
      try { localStorage.setItem('pitstop-autorizacion-datos', JSON.stringify({ version: VERSION, fecha: new Date().toISOString() })); } catch (err) {}
    }, true);
  }
})();
