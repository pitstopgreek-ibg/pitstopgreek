/* =========================================================
   PitStop Greek · pago con QR (Nequi / Bre-B) y comprobante obligatorio
   Flujo: bolsa › cuenta del cliente (registro.js) › este paso:
   entrega (domicilio o recoger) › pagar con el QR › subir comprobante ›
   el pedido queda en la hoja "Pedidos" de pitstopgreek@gmail.com.
   ========================================================= */
(function () {
  'use strict';

  // ====== CONFIGURACIÓN DEL PAGO ======
  const PAGO = {
    qr: 'img/pago/qr-nequi.png',     // imagen del QR (cámbiala por el QR de la empresa)
    titular: 'PitStop Greek',       // nombre que aparece en el QR
    llave: 'Próximamente',            // llave Bre-B / Nequi para pagar sin escanear
    maxMB: 8                          // tamaño máximo del comprobante
  };
  // =====================================

  const enviar = document.getElementById('enviar');
  if (!enviar || typeof PRODUCTOS === 'undefined') return;
  enviar.textContent = 'Hacer pedido y pagar';
  enviar.onclick = null; // el pedido ya no sale directo por WhatsApp: siempre pasa por cuenta + pago
  const waOk = typeof WHATSAPP !== 'undefined' && !/^570*$/.test(String(WHATSAPP));

  const esc = t => String(t).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
  const BASES = ['Granola'];
  const pesos = n => '$' + Number(n).toLocaleString('es-CO');
  const porId = id => PRODUCTOS.find(p => p.id === id);
  const bolsa = () => { try { return ((window.PITSTOP_BOLSA ? window.PITSTOP_BOLSA() : JSON.parse(localStorage.getItem('pitstop-bolsa') || '[]')) || []).filter(l => l && porId(l.id) && l.cant > 0 && BASES.indexOf(l.base) > -1); } catch (e) { return []; } };
  const total = b => b.reduce((a, l) => a + porId(l.id).precio * l.cant, 0);
  const cfg = () => window.PITSTOP_REGISTRO || {};

  const dlg = document.createElement('dialog');
  dlg.className = 'registro pago';
  dlg.setAttribute('aria-labelledby', 'pagoTit');
  dlg.innerHTML = `
    <button class="cerrar" type="button" data-cerrar aria-label="Cerrar">×</button>
    <form id="pagoForm" novalidate>
      <p class="eti">Último paso</p>
      <h2 id="pagoTit">Paga y confirma tu pedido</h2>

      <div class="pago__resumen" id="pagoResumen"></div>

      <fieldset class="pago__grupo">
        <legend><span>1</span> ¿Cómo lo recibes?</legend>
        <label class="pago__op"><input type="radio" name="entrega" value="domicilio" required> <b>Domicilio</b> <small>El valor del domicilio te lo confirmamos por WhatsApp y se paga al recibir.</small></label>
        <label class="pago__op"><input type="radio" name="entrega" value="recoger"> <b>Recoger en casa</b> <small>Sin costo. Te enviamos la dirección por WhatsApp al confirmar.</small></label>
        <label class="registro__campo" id="pagoDirCampo" hidden><span>Dirección y barrio *</span>
          <input id="pagoDir" type="text" autocomplete="street-address" maxlength="200" placeholder="Calle 00 # 00-00, barrio…"></label>
      </fieldset>

      <div class="registro__nota" id="pagoRevisa" hidden><span id="pagoRevisaTxt">Revisando que podamos recibir tu pedido…</span> <button type="button" class="btn-txt" id="pagoReintentar" hidden>Reintentar</button></div>
      <fieldset class="pago__grupo" data-pagar>
        <legend><span>2</span> Paga <b id="pagoMonto"></b> con el QR</legend>
        <div class="pago__qr">
          <img id="pagoQr" alt="Código QR para pagar con Nequi o Bre-B">
          <div>
            <p>Escanéalo con <b>Nequi</b> o cualquier app de tu banco con <b>Bre-B</b>.</p>
            <p class="pago__llave">Llave: <b id="pagoLlave"></b> <button type="button" class="btn-txt" id="pagoCopiar">Copiar</button></p>
            <p class="pago__titular">A nombre de <b id="pagoTitular"></b></p>
            <a class="btn-txt" id="pagoBajar" download="QR_pago_PitStop_Greek.png">Descargar QR (si pagas desde este celular)</a>
          </div>
        </div>
        <p class="registro__nota" id="pagoSinQr" hidden>El QR de pago todavía no está disponible. Escríbenos por WhatsApp para pagar.</p>
      </fieldset>

      <fieldset class="pago__grupo" data-pagar>
        <legend><span>3</span> Sube el comprobante *</legend>
        <label class="pago__subir" for="pagoArchivo"><span id="pagoArchivoTxt">Toca para subir la captura del pago (JPG, PNG o WEBP)</span>
          <img id="pagoPrev" alt="Vista previa del comprobante" hidden></label>
        <input id="pagoArchivo" type="file" accept="image/*,.jpg,.jpeg,.png,.webp,.heic,.heif" class="pago__file" required>
        <label class="registro__campo"><span>Notas para tu pedido (opcional)</span>
          <input id="pagoNotas" type="text" maxlength="300" placeholder="Ej.: sin granola, timbre dañado…"></label>
      </fieldset>

      <label class="acepto"><input type="checkbox" id="pagoConfirmo" required> <span>Confirmo que pagué el total y que el comprobante es real. Autorizo el tratamiento de los datos de este pedido (dirección, notas e imagen del comprobante) según la <a href="legal.html#privacidad" target="_blank">política de datos</a>, y sé que se prepara cuando PitStop Greek verifique el pago (<a href="legal.html#pago" target="_blank">condiciones de pago</a>).</span></label>
      <p class="registro__err" id="pagoErr" role="alert"></p>
      <button class="btn btn--rojo" type="submit" id="pagoOk">Enviar pedido</button>
    </form>
    <div class="pago__listo" id="pagoListo" hidden>
      <p class="eti">Pedido recibido</p>
      <h2>¡Listo! Tu número es <span id="pagoNum"></span></h2>
      <p>Estamos verificando tu pago. Te escribimos al celular que registraste para confirmar la entrega.</p>
      <a class="btn btn--wa" id="pagoWa" target="_blank" rel="noopener">Avisar por WhatsApp</a>
      <button class="btn-txt" type="button" data-cerrar>Cerrar</button>
    </div>`;
  document.body.appendChild(dlg);
  const $ = s => dlg.querySelector(s);
  dlg.addEventListener('click', e => {
    if (e.target.closest('[data-cerrar]')) return dlg.close();
    if (e.target !== dlg) return;
    const b = dlg.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dlg.close();
  });

  // QR
  $('#pagoLlave').textContent = PAGO.llave; $('#pagoTitular').textContent = PAGO.titular;
  const qr = $('#pagoQr');
  qr.onerror = () => { $('.pago__qr').hidden = true; $('#pagoSinQr').hidden = false; };
  qr.src = PAGO.qr; $('#pagoBajar').href = PAGO.qr;
  $('#pagoCopiar').onclick = () => {
    const listo = () => { $('#pagoCopiar').textContent = '¡Copiada!'; setTimeout(() => { $('#pagoCopiar').textContent = 'Copiar'; }, 1800); };
    const viejo = () => { const t = document.createElement('textarea'); t.value = PAGO.llave; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); listo(); } catch (e) {} t.remove(); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(PAGO.llave).then(listo, viejo); else viejo();
  };

  dlg.addEventListener('input', () => { $('#pagoErr').textContent = ''; });
  // entrega
  dlg.querySelectorAll('input[name=entrega]').forEach(r => r.addEventListener('change', () => {
    const dom = $('input[name=entrega]:checked').value === 'domicilio';
    $('#pagoDirCampo').hidden = !dom; if (dom) $('#pagoDir').focus();
  }));

  // comprobante: se reduce a máx. 1600 px en JPG para que suba rápido.
  // Si el navegador no puede leer la imagen (p. ej. HEIC de iPhone en Windows/Android),
  // se envía el archivo original tal cual.
  let comprobante = null;
  const TIPOS = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif', gif: 'image/gif' };
  const tipoDe = f => {
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    return (f.type && /^image\//.test(f.type)) ? (f.type === 'image/jpg' ? 'image/jpeg' : f.type) : (TIPOS[ext] || '');
  };
  const leerBase64 = f => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = mal; r.readAsDataURL(f); });
  const cargarImg = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
  function marcarListo(prev) {
    const p = $('#pagoPrev');
    if (prev) { p.src = prev; p.hidden = false; } else { p.hidden = true; }
    $('#pagoArchivoTxt').textContent = prev ? 'Comprobante listo · toca para cambiarlo' : 'Comprobante listo (sin vista previa) · toca para cambiarlo';
    $('.pago__subir').classList.add('listo');
  }
  $('#pagoArchivo').addEventListener('change', async e => {
    const f = e.target.files && e.target.files[0];
    comprobante = null; $('#pagoErr').textContent = ''; $('.pago__subir').classList.remove('listo'); $('#pagoPrev').hidden = true;
    $('#pagoArchivoTxt').textContent = 'Toca para subir la captura del pago (JPG, PNG o WEBP)';
    if (!f) return;
    const tipo = tipoDe(f);
    if (!tipo && f.type) { $('#pagoErr').textContent = 'El comprobante debe ser una imagen (foto o captura de pantalla).'; e.target.value = ''; return; }
    if (f.size > PAGO.maxMB * 1024 * 1024) { $('#pagoErr').textContent = `La imagen pesa más de ${PAGO.maxMB} MB. Envía una captura de pantalla.`; e.target.value = ''; return; }
    $('#pagoArchivoTxt').textContent = 'Preparando la imagen…';
    let url = '';
    try {
      url = URL.createObjectURL(f);
      const img = await cargarImg(url);
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      const dataUrl = c.toDataURL('image/jpeg', 0.85);
      if (!/^data:image\/jpeg/.test(dataUrl) || dataUrl.length < 3000) throw new Error('canvas');
      comprobante = { tipo: 'image/jpeg', datos: dataUrl.split(',')[1] };
      marcarListo(dataUrl);
    } catch (x) {
      try {
        if (!tipo) throw new Error('tipo');
        if (f.size > 1.5 * 1024 * 1024) { comprobante = null; $('#pagoErr').textContent = 'Esa foto no se puede reducir en este dispositivo. Toma una captura de pantalla del pago y súbela.'; $('#pagoArchivoTxt').textContent = 'Toca para subir la captura del pago (JPG, PNG o WEBP)'; e.target.value = ''; return; }
        comprobante = { tipo, datos: await leerBase64(f) }; marcarListo('');
      }
      catch (y) { comprobante = null; $('#pagoErr').textContent = 'No pudimos leer esa imagen. Toma una captura de pantalla del pago y súbela.'; $('#pagoArchivoTxt').textContent = 'Toca para subir la captura del pago (JPG, PNG o WEBP)'; e.target.value = ''; }
    } finally { if (url) URL.revokeObjectURL(url); }
  });

  // El mismo pedido (misma bolsa y mismo comprobante) conserva su código anti-duplicado
  // aunque se cierre y se vuelva a abrir la ventana: así un reintento nunca crea dos pedidos.
  let idem = '', huellaIdem = '';
  const nuevoIdem = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
  function idemPara(b) {
    const h = JSON.stringify(b.map(l => [l.id, l.base, l.cant])) + '|' + (comprobante ? comprobante.datos.length + ':' + comprobante.datos.slice(-40) : '');
    if (h !== huellaIdem) {
      let guardado = null; try { guardado = JSON.parse(sessionStorage.getItem('pitstop-idem') || 'null'); } catch (e) {}
      idem = guardado && guardado.h === h ? guardado.i : nuevoIdem(); huellaIdem = h;
      try { sessionStorage.setItem('pitstop-idem', JSON.stringify({ h, i: idem })); } catch (e) {}
    }
    return idem;
  }
  function abrir() {
    const b = bolsa(); if (!b.length) { alert('Tu bolsa está vacía. Agrega un producto para hacer el pedido.'); return; }
    if (b.some(l => l.cant > 50)) { alert('Máximo 50 unidades por producto en un pedido. Para más, escríbenos por WhatsApp.'); return; }
    $('#pagoResumen').innerHTML = b.map(l => { const p = porId(l.id); return `<div><span>${Number(l.cant)} × ${esc(p.gp)} ${esc(p.nombre)} <small>(${esc(l.base)})</small></span><b>${pesos(p.precio * l.cant)}</b></div>`; }).join('') +
      `<div class="pago__total"><span>Total a pagar</span><b>${pesos(total(b))}</b></div>`;
    $('#pagoMonto').textContent = pesos(total(b));
    $('#pagoForm').hidden = false; $('#pagoListo').hidden = true; $('#pagoErr').textContent = '';
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    revisarAntesDePagar();
  }
  // Antes de mostrar el QR se pregunta si el pedido se puede recibir: así nadie paga un pedido que luego se rechaza
  let turnoRev = 0;
  async function revisarAntesDePagar() {
    const yo = ++turnoRev;
    const ver = v => { dlg.querySelectorAll('[data-pagar]').forEach(f => { f.hidden = !v; }); $('#pagoOk').disabled = !v; $('#pagoConfirmo').closest('label').hidden = !v; };
    const nota = (t, reintentar) => { $('#pagoRevisa').hidden = false; $('#pagoRevisaTxt').textContent = t; $('#pagoReintentar').hidden = !reintentar; };
    ver(false); nota('Revisando que podamos recibir tu pedido…', false);
    const c = window.PITSTOP_CLIENTE || {};
    try {
      const r = await fetch(cfg().urlHoja, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ accion: 'puedePedir', token: c.token, version: cfg().version, items: bolsa().map(l => ({ id: l.id, base: l.base, cant: l.cant })) }) });
      const d = await r.json();
      if (yo !== turnoRev) return;
      if (d.ok) { $('#pagoRevisa').hidden = true; ver(true); return; }
      nota((d.error || 'Ahora no podemos recibir tu pedido.') + ' No pagues todavía.', !(d.cambiarClave || d.sesion));
      if (d.cambiarClave || d.sesion) setTimeout(() => { if (yo !== turnoRev) return; dlg.close(); const f = d.cambiarClave ? window.PITSTOP_CAMBIAR : window.PITSTOP_REINGRESO; if (f) f(); }, 2500);
    } catch (x) {
      if (yo !== turnoRev) return;
      nota('No pudimos conectar con la tienda. Revisa tu internet y toca «Reintentar». No pagues todavía.', true);
    }
  }

  $('#pagoReintentar').onclick = () => revisarAntesDePagar();
  $('#pagoForm').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#pagoErr'); err.textContent = '';
    const b = bolsa(); const c = window.PITSTOP_CLIENTE || {};
    const ent = $('input[name=entrega]:checked');
    if (!b.length) { err.textContent = 'Tu bolsa está vacía.'; return; }
    if (!ent) { err.textContent = 'Elige si es domicilio o si recoges en casa.'; return; }
    const dir = $('#pagoDir').value.trim();
    if (ent.value === 'domicilio' && dir.length < 6) { err.textContent = 'Escribe la dirección y el barrio.'; $('#pagoDir').focus(); return; }
    if (!comprobante) { err.textContent = 'Debes subir la imagen del comprobante de pago.'; return; }
    if (!$('#pagoConfirmo').checked) { err.textContent = 'Marca la casilla para confirmar tu pago.'; return; }
    const btn = $('#pagoOk'); btn.disabled = true; btn.textContent = 'Enviando…';
    try {
      const r = await fetch(cfg().urlHoja, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ accion: 'pedido', token: c.token, entrega: ent.value, direccion: dir, notas: $('#pagoNotas').value.trim(),
          items: b.map(l => ({ id: l.id, base: l.base, cant: l.cant })), comprobante, idem: idemPara(b), totalVisto: total(b), version: cfg().version })
      });
      let d;
      try { d = await r.json(); } catch (y) { throw new Error('El servicio de pedidos respondió con un error. Intenta de nuevo en unos minutos.'); }
      if (!d.ok) {
        if (d.cambiarClave) { respaldo(d.error); setTimeout(() => { dlg.close(); if (window.PITSTOP_CAMBIAR) window.PITSTOP_CAMBIAR(); }, 2500); return; }
        if (d.sesion) { respaldo('Tu sesión se cerró. Vuelve a entrar con tu usuario y envía el pedido otra vez; tu comprobante sigue cargado.'); setTimeout(() => { dlg.close(); if (window.PITSTOP_REINGRESO) window.PITSTOP_REINGRESO(); }, 2500); return; }
        throw new Error(d.error);
      }
      $('#pagoNum').textContent = d.numero;
      const txt = `Hola PitStop Greek, acabo de hacer el pedido ${d.numero} por ${pesos(d.total)} (${d.entrega}) y subí el comprobante de pago. Mi nombre: ${c.nombre || ''}.`;
      $('#pagoWa').href = `https://wa.me/${waOk ? WHATSAPP : ''}?text=${encodeURIComponent(txt)}`;
      $('#pagoWa').hidden = !waOk;
      try { sessionStorage.removeItem('pitstop-idem'); } catch (e) {} huellaIdem = '';
      $('#pagoForm').hidden = true; $('#pagoListo').hidden = false;
      // vaciar la bolsa y el formulario
      const v = document.getElementById('vaciar'); if (v) v.click();
      $('#pagoForm').reset(); comprobante = null; $('#pagoPrev').hidden = true; $('#pagoDirCampo').hidden = true;
      $('#pagoArchivoTxt').textContent = 'Toca para subir la captura del pago (JPG, PNG o WEBP)';
    } catch (x) {
      respaldo(x.message && !/Failed to fetch|NetworkError|JSON|Load failed/i.test(x.message) ? x.message : 'No pudimos enviar tu pedido. Revisa tu internet y toca «Enviar pedido» otra vez.');
    } finally { btn.disabled = false; btn.textContent = 'Enviar pedido'; }
  });

  // si algo falla después de pagar, el cliente siempre tiene una salida: avisar por WhatsApp
  function respaldo(msg) {
    const b = bolsa(), c = window.PITSTOP_CLIENTE || {};
    const lineas = b.map(l => { const p = porId(l.id); return `• ${l.cant} x ${p.gp} ${p.nombre} (${l.base})`; }).join('\n');
    const txt = `Hola PitStop Greek, ya pagué ${pesos(total(b))} pero la web no me dejó enviar el pedido:\n${lineas}\nMi nombre: ${c.nombre || ''}\nTe envío el comprobante por aquí.`;
    $('#pagoErr').innerHTML = esc(msg) + (waOk ? ` <a href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">¿Ya pagaste? Avísanos por WhatsApp</a>` : ' ¿Ya pagaste? Escríbenos a pitstopgreek@gmail.com con el comprobante.');
  }

  // Toma el control del botón cuando la persona ya está registrada
  enviar.addEventListener('click', e => {
    const c = window.PITSTOP_CLIENTE;
    if (!c || !c.token) return; // registro.js se encarga
    e.stopImmediatePropagation(); e.preventDefault();
    abrir();
  }, true);
})();
