/* =========================================================
   PitStop Greek · cuenta de cliente obligatoria antes de pagar
   - Crear cuenta: nombre, apellidos, cédula o TI, celular, correo,
     edad, usuario y contraseña. Todo queda en la hoja de
     pitstopgreek@gmail.com (Apps Script, carpeta registro/apps_script).
   - La sesión queda guardada en este dispositivo; con el mismo usuario
     y contraseña se entra desde cualquier otro.
   - Sin cuenta no se abre el pago.
   ========================================================= */
(function () {
  'use strict';

  // ====== CONFIGURACIÓN ======
  const CUENTAS = {
    url: 'https://script.google.com/macros/s/AKfycbxc7lRF2MtRjFNwSrMJVP4oZvb6ZIKnjHrTDkIFpaVhSyQvHwKap8SKHcf8SMeYZf_2/exec', // termina en /exec
    version: (typeof LEGAL !== 'undefined' && LEGAL.version) || '3'
  };
  // ===========================

  const CLAVE = 'pitstop-sesion';
  const enviar = document.getElementById('enviar');
  window.PITSTOP_REGISTRO = { urlHoja: CUENTAS.url, version: CUENTAS.version };

  // ---------- sesión guardada en el dispositivo ----------
  // algunos navegadores (cookies bloqueadas, apps de Instagram/Facebook) lanzan error al tocar el almacenamiento
  const st = n => { try { const a = window[n]; a.getItem('x'); return a; } catch (e) { return null; } };
  const LOCAL = st('localStorage'), SESION = st('sessionStorage');
  let memoria = null; // si no hay almacenamiento, la sesión vive solo mientras la página esté abierta
  function leer() {
    for (const a of [LOCAL, SESION]) {
      if (!a) continue;
      try { const s = JSON.parse(a.getItem(CLAVE) || 'null'); if (s && s.token) return s; } catch (e) {}
    }
    return memoria;
  }
  const recordado = () => { try { return !!(LOCAL && LOCAL.getItem(CLAVE)); } catch (e) { return false; } };
  function borrar() { memoria = null; [LOCAL, SESION].forEach(a => { try { if (a) a.removeItem(CLAVE); } catch (e) {} }); }
  function guardar(s, recordar) {
    borrar(); memoria = s;
    const a = recordar ? LOCAL : SESION;
    try { if (a) a.setItem(CLAVE, JSON.stringify(s)); } catch (e) {}
  }
  function fijar(s) { window.PITSTOP_CLIENTE = s ? Object.assign({}, s.cliente, { token: s.token, nombre: s.cliente.nombre + ' ' + s.cliente.apellidos }) : null; pintarBoton(); }

  async function llamar(datos) {
    const r = await fetch(CUENTAS.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // evita la verificación previa (CORS)
      body: JSON.stringify(datos)
    });
    try { return await r.json(); } catch (e) { throw new Error('El servicio de cuentas respondió con un error. Intenta de nuevo en unos minutos.'); }
  }
  const errRed = x => (x && x.message && !/Failed to fetch|NetworkError|Load failed|JSON/i.test(x.message)) ? x.message : 'No pudimos conectar. Revisa tu internet e intenta de nuevo.';

  // ---------- botón de cuenta en la barra ----------
  const acc = document.querySelector('.barra__acc');
  const btnCuenta = document.createElement('button');
  btnCuenta.type = 'button'; btnCuenta.className = 'cuenta-btn';
  if (acc) acc.insertBefore(btnCuenta, acc.firstChild);
  function pintarBoton() {
    const c = window.PITSTOP_CLIENTE;
    btnCuenta.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2"/></svg><span></span>';
    btnCuenta.querySelector('span').textContent = c ? c.nombre.split(' ')[0] : 'Ingresar';
    btnCuenta.setAttribute('aria-label', c ? 'Mi cuenta: ' + c.usuario : 'Ingresar o crear cuenta');
  }

  // ---------- ventana ----------
  const dlg = document.createElement('dialog');
  dlg.className = 'registro cuenta';
  dlg.setAttribute('aria-labelledby', 'cuTit');
  dlg.innerHTML = `
    <button class="cerrar" type="button" data-cerrar aria-label="Cerrar">×</button>
    <p class="eti">Antes de tu parada</p>
    <h2 id="cuTit">Tu cuenta PitStop</h2>
    <p class="registro__txt" id="cuIntro">Para pagar un pedido necesitas una cuenta. Créala una vez y entra con tu usuario y contraseña desde cualquier celular o computador.</p>

    <div class="cuenta__tabs" role="tablist" data-vista="tabs">
      <button type="button" role="tab" id="tabNueva" aria-selected="true" data-tab="nueva">Crear cuenta</button>
      <button type="button" role="tab" id="tabEntrar" aria-selected="false" data-tab="entrar">Ya tengo cuenta</button>
    </div>

    <form class="registro__paso" data-vista="nueva" novalidate autocomplete="on">
      <div class="cuenta__fila">
        <label class="registro__campo"><span>Nombre *</span><input name="nombre" autocomplete="given-name" maxlength="60" required></label>
        <label class="registro__campo"><span>Apellidos *</span><input name="apellidos" autocomplete="family-name" maxlength="60" required></label>
      </div>
      <div class="cuenta__fila">
        <label class="registro__campo"><span>Documento *</span>
          <select name="tipoDoc" required><option value="">Elige…</option><option value="CC">Cédula de ciudadanía (CC)</option><option value="CE">Cédula de extranjería (CE)</option><option value="TI">Tarjeta de identidad (TI)</option></select></label>
        <label class="registro__campo"><span>Número de documento *</span><input name="documento" inputmode="numeric" maxlength="14" placeholder="Sin puntos" required></label>
      </div>
      <div class="cuenta__fila">
        <label class="registro__campo"><span>Celular *</span>
          <span class="registro__tel"><span>+57</span><input name="celular" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="300 123 4567" maxlength="20" required></span></label>
        <label class="registro__campo cuenta__edad"><span>Edad *</span><input name="edad" type="number" inputmode="numeric" min="14" max="110" step="1" required></label>
      </div>
      <label class="registro__campo"><span>Correo *</span><input name="correo" type="email" autocomplete="email" maxlength="100" required></label>
      <label class="registro__campo"><span>Nombre de usuario *</span><input name="usuario" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" placeholder="ej.: piloto.gp" required>
        <small>De 4 a 20: letras, números, punto o guion bajo, sin espacios.</small></label>
      <div class="cuenta__fila">
        <label class="registro__campo"><span>Contraseña *</span><span class="cuenta__clave"><input name="clave" type="password" autocomplete="new-password" minlength="8" maxlength="64" required><button type="button" class="cuenta__ver" aria-label="Mostrar contraseña">Ver</button></span>
          <small>Mínimo 8, con letras y números.</small></label>
        <label class="registro__campo"><span>Repite la contraseña *</span><input name="clave2" type="password" autocomplete="new-password" maxlength="64" required></label>
      </div>
      <fieldset class="cuenta__menor" data-menor hidden>
        <legend>Eres menor de edad: datos de tu padre, madre o acudiente</legend>
        <div class="cuenta__fila">
          <label class="registro__campo"><span>Nombre del acudiente *</span><input name="acudienteNombre" maxlength="60"></label>
          <label class="registro__campo"><span>Celular del acudiente *</span><input name="acudienteCelular" type="tel" inputmode="numeric" maxlength="20" placeholder="300 123 4567"></label>
        </div>
        <label class="acepto"><input type="checkbox" name="acudiente"> <span>Mi padre, madre o acudiente conoce y <b>autoriza</b> este registro y el tratamiento de mis datos. PitStop Greek puede llamarle para confirmarlo.</span></label>
      </fieldset>
      <label class="acepto"><input type="checkbox" name="datos" required> <span>Autorizo a PitStop Greek a tratar mis datos (nombre, apellidos, documento, celular, correo y edad) según la <a href="legal.html#privacidad" target="_blank">Política de tratamiento de datos</a>, incluido su almacenamiento en servidores de Google.</span></label>
      <label class="acepto"><input type="checkbox" name="terminos" required> <span>Acepto los <a href="legal.html#terminos" target="_blank">Términos y condiciones</a> y la <a href="legal.html#registro" target="_blank">cuenta obligatoria</a> para pedir.</span></label>
      <label class="acepto"><input type="checkbox" name="recordar"> <span>Mantener la sesión abierta en este dispositivo</span></label>
      <p class="registro__err" role="alert"></p>
      <button class="btn btn--rojo" type="submit">Crear mi cuenta</button>
    </form>

    <form class="registro__paso" data-vista="entrar" novalidate hidden>
      <label class="registro__campo"><span>Usuario o correo</span><input name="usuario" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="100" required></label>
      <label class="registro__campo"><span>Contraseña</span><span class="cuenta__clave"><input name="clave" type="password" autocomplete="current-password" maxlength="64" required><button type="button" class="cuenta__ver" aria-label="Mostrar contraseña">Ver</button></span></label>
      <label class="acepto"><input type="checkbox" name="recordar"> <span>Mantener la sesión abierta en este dispositivo</span></label>
      <p class="registro__err" role="alert"></p>
      <button class="btn btn--rojo" type="submit">Entrar</button>
      <p class="cuenta__olvido">¿Olvidaste tu contraseña? <a id="cuOlvido" target="_blank" rel="noopener">Escríbenos por WhatsApp</a> desde el celular que registraste y te damos una clave temporal.</p>
    </form>

    <form class="registro__paso" data-vista="cambiar" novalidate hidden>
      <p class="registro__nota" id="cuCambiarTxt">Escribe tu contraseña actual (o la temporal que te dimos) y elige una nueva.</p>
      <input name="usuario" autocomplete="username" hidden>
      <label class="registro__campo"><span>Contraseña actual</span><input name="actual" type="password" autocomplete="current-password" maxlength="64" required></label>
      <label class="registro__campo"><span>Nueva contraseña</span><span class="cuenta__clave"><input name="nueva" type="password" autocomplete="new-password" maxlength="64" required><button type="button" class="cuenta__ver" aria-label="Mostrar contraseña">Ver</button></span>
        <small>Mínimo 8, con letras y números.</small></label>
      <label class="registro__campo"><span>Repite la nueva contraseña</span><input name="nueva2" type="password" autocomplete="new-password" maxlength="64" required></label>
      <p class="registro__err" role="alert"></p>
      <button class="btn btn--rojo" type="submit">Guardar contraseña</button>
      <button class="btn-txt" type="button" data-volver>Volver</button>
      <button class="btn-txt" type="button" data-salir>Cerrar sesión</button>
    </form>

    <div class="registro__paso" data-vista="dentro" hidden>
      <div class="registro__quien"><b id="cuNombre"></b><span id="cuDatos"></span></div>
      <button class="btn btn--rojo" type="button" id="cuSeguir">Continuar al pago</button>
      <button class="btn-txt" type="button" id="cuCambiar">Cambiar contraseña</button>
      <button class="btn-txt" type="button" id="cuSalir">Cerrar sesión en este dispositivo</button>
    </div>`;
  document.body.appendChild(dlg);
  const $ = s => dlg.querySelector(s);
  const fNueva = $('[data-vista=nueva]'), fEntrar = $('[data-vista=entrar]'), fCambiar = $('[data-vista=cambiar]');
  let debeCambiar = false;
  let paraPagar = false;

  function vista(v) {
    if (v === 'dentro' && !window.PITSTOP_CLIENTE) v = 'entrar';
    dlg.querySelectorAll('[data-vista]').forEach(p => {
      p.hidden = p.dataset.vista === 'tabs' ? (v === 'dentro' || v === 'cambiar') : p.dataset.vista !== v;
    });
    $('#tabNueva').setAttribute('aria-selected', String(v === 'nueva'));
    $('#tabEntrar').setAttribute('aria-selected', String(v === 'entrar'));
    $('#cuIntro').hidden = v === 'dentro' || v === 'cambiar';
    $('#cuTit').textContent = v === 'cambiar' ? 'Cambiar contraseña' : v === 'dentro' ? '¡Hola, ' + (window.PITSTOP_CLIENTE.nombre.split(' ')[0]) + '!' : 'Tu cuenta PitStop';
    if (v === 'cambiar') { fCambiar.usuario.value = window.PITSTOP_CLIENTE ? window.PITSTOP_CLIENTE.usuario : ''; fCambiar.querySelector('[data-volver]').hidden = debeCambiar;
      $('#cuCambiarTxt').textContent = debeCambiar ? 'Entraste con una clave temporal. Por seguridad, elige ahora tu nueva contraseña.' : 'Escribe tu contraseña actual y elige una nueva.'; }
    if (v === 'dentro') {
      const c = window.PITSTOP_CLIENTE;
      $('#cuNombre').textContent = c.nombre;
      $('#cuDatos').textContent = '@' + c.usuario + ' · ' + c.celular + ' · ' + c.correo;
      $('#cuSeguir').hidden = !paraPagar;
    }
    dlg.querySelectorAll('.registro__err').forEach(e => { e.textContent = ''; });
  }
  function abrirVentana(v) {
    vista(v);
    if (!dlg.open) { if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); }
  }
  dlg.addEventListener('click', e => {
    if (e.target.closest('[data-cerrar]')) { if (debeCambiar) return; return dlg.close(); }
    const t = e.target.closest('[data-tab]'); if (t) { vista(t.dataset.tab); const i = (t.dataset.tab === 'nueva' ? fNueva : fEntrar).querySelector('input'); if (i) i.focus(); return; }
    const ver = e.target.closest('.cuenta__ver');
    if (ver) { const i = ver.previousElementSibling; const s = i.type === 'password'; i.type = s ? 'text' : 'password'; ver.textContent = s ? 'Ocultar' : 'Ver'; ver.setAttribute('aria-label', s ? 'Ocultar contraseña' : 'Mostrar contraseña'); return; }
    if (e.target !== dlg || debeCambiar) return;
    const b = dlg.getBoundingClientRect(); // solo cierra si el toque fue fuera del recuadro
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dlg.close();
  });
  dlg.addEventListener('cancel', e => { if (debeCambiar) e.preventDefault(); }); // Esc no salta el cambio obligatorio
  dlg.addEventListener('input', e => { const f = e.target.form; if (f) f.querySelector('.registro__err').textContent = ''; });

  // menores de edad: se pide la autorización del acudiente
  const menor = () => { const ed = Number(fNueva.edad.value); return fNueva.tipoDoc.value === 'TI' || (ed > 0 && ed < 18); };
  const revisarMenor = () => { const m = menor(); fNueva.querySelector('[data-menor]').hidden = !m; ['acudiente', 'acudienteNombre', 'acudienteCelular'].forEach(n => { fNueva[n].required = m; }); };
  fNueva.edad.addEventListener('input', revisarMenor); fNueva.tipoDoc.addEventListener('change', revisarMenor);
  fNueva.documento.addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, ''); });
  fNueva.usuario.addEventListener('input', e => { e.target.value = e.target.value.toLowerCase().replace(/\s/g, ''); });

  if (typeof WHATSAPP !== 'undefined' && !/^570*$/.test(String(WHATSAPP))) {
    $('#cuOlvido').href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent('Hola PitStop Greek, olvidé la contraseña de mi cuenta. Mi usuario es: ');
  } else { $('#cuOlvido').href = 'mailto:pitstopgreek@gmail.com?subject=' + encodeURIComponent('Olvidé mi contraseña'); $('#cuOlvido').textContent = 'Escríbenos a pitstopgreek@gmail.com'; }

  function fallo(form, msg, campo) {
    form.querySelector('.registro__err').textContent = msg;
    const i = campo && form.elements[campo]; if (i && i.focus) i.focus();
  }
  async function enviarForm(form, datos, textoBtn) {
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Un momento…';
    try {
      const d = await llamar(datos);
      if (!d.ok) return fallo(form, d.error || 'No se pudo completar.', d.campo);
      const s = { token: d.token, cliente: d.cliente, version: CUENTAS.version };
      guardar(s, form.recordar.checked); fijar(s);
      form.reset(); revisarMenor();
      debeCambiar = !!d.cambiarClave;
      if (debeCambiar) { vista('cambiar'); fCambiar.actual.focus(); return; }
      vista('dentro'); if (paraPagar) $('#cuSeguir').focus();
    } catch (x) { fallo(form, errRed(x)); }
    finally { btn.disabled = false; btn.textContent = textoBtn; }
  }

  fNueva.addEventListener('submit', e => {
    e.preventDefault();
    const f = fNueva, v = n => f.elements[n].value.normalize('NFC').trim();
    const cel = v('celular').replace(/\D/g, '').replace(/^57(?=3\d{9}$)/, '');
    const edad = Number(v('edad'));
    const letras = /^[\p{L}' .-]{2,60}$/u;
    if (!letras.test(v('nombre'))) return fallo(f, 'Escribe tu nombre (solo letras).', 'nombre');
    if (!letras.test(v('apellidos'))) return fallo(f, 'Escribe tus apellidos (solo letras).', 'apellidos');
    if (!v('tipoDoc')) return fallo(f, 'Elige tu tipo de documento.', 'tipoDoc');
    if (!/^\d{5,11}$/.test(v('documento'))) return fallo(f, 'El documento debe tener entre 5 y 11 dígitos, sin puntos.', 'documento');
    if (!/^3\d{9}$/.test(cel)) return fallo(f, 'Escribe un celular colombiano de 10 dígitos que empiece por 3.', 'celular');
    if (!(Number.isInteger(edad) && edad >= 14 && edad <= 110)) return fallo(f, 'Para crear una cuenta debes tener 14 años o más.', 'edad');
    if (v('tipoDoc') !== 'TI' && edad < 18) return fallo(f, 'Si eres menor de 18 años, elige tarjeta de identidad.', 'edad');
    if (v('tipoDoc') === 'TI' && edad >= 18) return fallo(f, 'La tarjeta de identidad es para menores de 18. Si eres mayor, elige cédula.', 'tipoDoc');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('correo'))) return fallo(f, 'Escribe un correo válido.', 'correo');
    if (!/^[a-z0-9._]{4,20}$/.test(v('usuario')) || !/[a-z]/.test(v('usuario'))) return fallo(f, 'El usuario debe tener de 4 a 20 caracteres (al menos una letra): letras, números, punto o guion bajo.', 'usuario');
    const clave = f.clave.value;
    if (clave.length < 8 || !/[A-Za-z]/.test(clave) || !/\d/.test(clave)) return fallo(f, 'La contraseña debe tener mínimo 8 caracteres, con letras y números.', 'clave');
    if (clave.toLowerCase().indexOf(v('usuario')) > -1) return fallo(f, 'La contraseña no puede contener tu usuario.', 'clave');
    if (clave !== f.clave2.value) return fallo(f, 'Las contraseñas no coinciden.', 'clave2');
    const acCel = v('acudienteCelular').replace(/\D/g, '').replace(/^57(?=3\d{9}$)/, '');
    if (menor() && (!letras.test(v('acudienteNombre')) || !/^3\d{9}$/.test(acCel))) return fallo(f, 'Escribe el nombre y el celular (10 dígitos) de tu padre, madre o acudiente.', 'acudienteNombre');
    if (menor() && acCel === cel) return fallo(f, 'El celular del acudiente debe ser diferente al tuyo.', 'acudienteCelular');
    if (menor() && !f.acudiente.checked) return fallo(f, 'Como eres menor de edad, marca la autorización de tu padre, madre o acudiente.', 'acudiente');
    if (!f.datos.checked || !f.terminos.checked) return fallo(f, 'Debes autorizar el tratamiento de datos y aceptar los términos.');
    enviarForm(f, { accion: 'registro', nombre: v('nombre'), apellidos: v('apellidos'), tipoDoc: v('tipoDoc'), documento: v('documento'),
      celular: cel, correo: v('correo'), edad, usuario: v('usuario'), clave, autorizaDatos: true, aceptaTerminos: true,
      recordar: f.recordar.checked, autorizaAcudiente: menor(), acudienteNombre: menor() ? v('acudienteNombre') : '', acudienteCelular: menor() ? acCel : '', version: CUENTAS.version }, 'Crear mi cuenta');
  });

  fEntrar.addEventListener('submit', e => {
    e.preventDefault();
    const u = fEntrar.usuario.value.trim(), c = fEntrar.clave.value;
    if (!u || !c) return fallo(fEntrar, 'Escribe tu usuario y tu contraseña.', u ? 'clave' : 'usuario');
    enviarForm(fEntrar, { accion: 'ingreso', usuario: u, clave: c, recordar: fEntrar.recordar.checked }, 'Entrar');
  });

  $('#cuCambiar').onclick = () => { debeCambiar = false; vista('cambiar'); fCambiar.actual.focus(); };
  fCambiar.querySelector('[data-volver]').onclick = () => vista('dentro');
  fCambiar.addEventListener('submit', async e => {
    e.preventDefault();
    if (!window.PITSTOP_CLIENTE) { debeCambiar = false; return vista('entrar'); }
    const f = fCambiar, a = f.actual.value, n = f.nueva.value;
    if (!a) return fallo(f, 'Escribe tu contraseña actual.', 'actual');
    if (n.length < 8 || !/[A-Za-z]/.test(n) || !/\d/.test(n)) return fallo(f, 'La nueva contraseña debe tener mínimo 8 caracteres, con letras y números.', 'nueva');
    if (n !== f.nueva2.value) return fallo(f, 'Las contraseñas nuevas no coinciden.', 'nueva2');
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      const d = await llamar({ accion: 'cambiarClave', token: window.PITSTOP_CLIENTE.token, actual: a, nueva: n });
      if (!d.ok) { if (d.sesion) { debeCambiar = false; borrar(); fijar(null); vista('entrar'); return; } return fallo(f, d.error, d.campo); }
      f.reset(); debeCambiar = false; vista('dentro');
      $('#cuDatos').textContent += ' · contraseña actualizada';
    } catch (x) { fallo(f, errRed(x)); }
    finally { btn.disabled = false; btn.textContent = 'Guardar contraseña'; }
  });
  $('#cuSeguir').onclick = () => { paraPagar = false; dlg.close(); if (enviar) enviar.click(); };
  fCambiar.querySelector('[data-salir]').onclick = () => $('#cuSalir').onclick();
  $('#cuSalir').onclick = async () => {
    const s = leer(); borrar(); debeCambiar = false; fijar(null); vista('entrar');
    if (s) { try { await llamar({ accion: 'salir', token: s.token }); } catch (e) {} }
  };
  btnCuenta.onclick = () => { paraPagar = false; abrirVentana(window.PITSTOP_CLIENTE ? 'dentro' : 'entrar'); };

  // si la sesión se cerró en el servidor, pago.js llama a esto para volver a entrar
  window.PITSTOP_CAMBIAR = () => { if (!window.PITSTOP_CLIENTE) return window.PITSTOP_REINGRESO(); debeCambiar = true; paraPagar = true; abrirVentana('cambiar'); };
  window.PITSTOP_REINGRESO = () => { borrar(); fijar(null); paraPagar = true; abrirVentana('entrar'); };

  // ---------- arranque: usa la sesión guardada y la confirma con el servidor ----------
  const guardada = leer();
  fijar(guardada && guardada.cliente ? guardada : null);
  if (guardada) {
    llamar({ accion: 'sesion', token: guardada.token }).then(d => {
      if (d.ok) { const s = { token: guardada.token, cliente: d.cliente, version: CUENTAS.version }; guardar(s, recordado()); fijar(s); if (d.cambiarClave) { debeCambiar = true; abrirVentana('cambiar'); } }
      else if (d.sesion) { borrar(); debeCambiar = false; fijar(null); if (dlg.open) vista('entrar'); }
    }).catch(() => {}); // sin internet: se conserva y se vuelve a revisar al pagar
  }

  // ---------- sin cuenta no se abre el pago ----------
  if (enviar) enviar.addEventListener('click', e => {
    if (window.PITSTOP_CLIENTE && window.PITSTOP_CLIENTE.token && !debeCambiar) return; // pago.js sigue
    e.stopImmediatePropagation(); e.preventDefault();
    paraPagar = true;
    abrirVentana(debeCambiar && window.PITSTOP_CLIENTE ? 'cambiar' : 'nueva');
  }, true);
})();
