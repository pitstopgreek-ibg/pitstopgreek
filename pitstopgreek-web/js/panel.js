/* =========================================================
   PitStop Greek · Panel de pedidos (uso interno)
   Lee la hoja «Pedidos» de pitstopgreek@gmail.com a través del mismo
   Apps Script de la tienda. Con un clic marca el pago como verificado
   y envía el recibo (PDF + comprobante) al correo del cliente.
   ========================================================= */
(function () {
  'use strict';
  // La misma URL /exec que js/registro.js
  const URL_SERVICIO = 'https://script.google.com/macros/s/AKfycbxc7lRF2MtRjFNwSrMJVP4oZvb6ZIKnjHrTDkIFpaVhSyQvHwKap8SKHcf8SMeYZf_2/exec';
  const CLAVE = 'pitstop-panel';
  const $ = s => document.querySelector(s);
  const pesos = n => '$' + Number(n || 0).toLocaleString('es-CO');

  let token = '';
  try { token = sessionStorage.getItem(CLAVE) || ''; } catch (e) {}
  let pedidos = [], filtro = 'Por verificar', actual = null, ocupado = false, reloj = null, vistos = null;
  const comprobantes = new Map(); // archivo -> url de la imagen ya descargada

  async function llamar(datos) {
    const r = await fetch(URL_SERVICIO, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(datos) });
    let d;
    try { d = await r.json(); } catch (e) { throw new Error('El servicio respondió con un error (¿se publicó la versión nueva del Apps Script?).'); }
    if (!d.ok && d.sesion) { salir(); throw new Error(d.error); }
    return d;
  }
  const errRed = x => (x && x.message && !/Failed to fetch|NetworkError|Load failed|JSON/i.test(x.message)) ? x.message : 'No hay conexión con el servicio. Revisa el internet.';

  let tAviso = null;
  function aviso(txt, tipo) {
    const a = $('#aviso'); a.textContent = txt; a.className = 'aviso' + (tipo ? ' ' + tipo : ''); a.hidden = false;
    clearTimeout(tAviso); tAviso = setTimeout(() => { a.hidden = true; }, 4500);
  }

  /* ---------------- ingreso ---------------- */
  $('#entradaForm').addEventListener('submit', async e => {
    e.preventDefault();
    const u = $('#entradaUsuario').value.trim(), c = $('#entradaClave').value, err = $('#entradaErr'), b = $('#entradaBtn');
    if (!u || !c) { err.textContent = 'Escribe el usuario y la clave.'; return; }
    b.disabled = true; b.textContent = 'Entrando…'; err.textContent = '';
    try {
      const d = await llamar({ accion: 'adminIngreso', usuario: u, clave: c });
      if (!d.ok) { err.textContent = d.error; return; }
      token = d.token; try { sessionStorage.setItem(CLAVE, token); } catch (x) {}
      $('#entradaClave').value = '';
      mostrarPanel();
    } catch (x) { err.textContent = errRed(x); }
    finally { b.disabled = false; b.textContent = 'Entrar'; }
  });

  function salir() {
    if (token) { try { fetch(URL_SERVICIO, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ accion: 'adminSalir', token }), keepalive: true }); } catch (e) {} }
    token = ''; try { sessionStorage.removeItem(CLAVE); } catch (e) {}
    clearInterval(reloj); pedidos = []; actual = null;
    comprobantes.forEach(x => URL.revokeObjectURL(x.u)); comprobantes.clear();
    $('#herrRes').hidden = true; $('#herrRes').textContent = '';
    // no dejar a la vista datos del último cliente
    vistos = null; $('#panel').classList.remove('viendo'); $('#ficha').hidden = true; $('#vacio').hidden = false; $('#lista').textContent = '';
    ['#rNombre', '#rDoc', '#rCel', '#rCorreo', '#rEntrega', '#rItems', '#rUsuario', '#rNotas'].forEach(x => { $(x).textContent = ''; });
    $('#cImg').removeAttribute('src'); $('#cImg').hidden = true; $('#cAbrir').removeAttribute('href'); $('#cAbrir').hidden = true;
    ['#rEnviado', '#confirmaTxt', '#rNum', '#rTotal', '#rEstado', '#rFecha', '#accErr', '#herrErr'].forEach(x => { $(x).textContent = ''; });
    $('#rDom').value = ''; $('#buscar').value = ''; $('#confirma').hidden = true; $('#rechazo').hidden = true; $('#rMotivo').value = '';
    actual = null; ocupado = false;
    $('#panel').hidden = true; $('#entrada').hidden = false; $('#entradaUsuario').focus();
  }
  $('#salir').onclick = salir;

  function mostrarPanel() {
    $('#entrada').hidden = true; $('#panel').hidden = false;
    cargar();
    clearInterval(reloj); reloj = setInterval(() => { if (!document.hidden && !ocupado) cargar(true); }, 60000);
  }

  /* ---------------- lista ---------------- */
  async function cargar(silencioso) {
    const b = $('#actualizar'); b.disabled = true; b.textContent = 'Cargando…';
    try {
      const d = await llamar({ accion: 'adminPedidos', token });
      if (!token) return; // saliste mientras cargaba
      if (!d.ok) { aviso(d.error, 'mal'); return; }
      const antes = vistos;
      pedidos = d.pedidos;
      vistos = new Set(pedidos.map(p => p.numero));
      if (antes && silencioso) {
        const nuevos = pedidos.filter(p => !antes.has(p.numero)).length;
        if (nuevos) aviso(nuevos === 1 ? 'Llegó 1 pedido nuevo' : `Llegaron ${nuevos} pedidos nuevos`, 'ok');
      }
      $('#hora').textContent = 'Actualizado ' + new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
      pintarLista();
      if (actual) { const p = pedidos.find(x => x.numero === actual.numero); if (p) { actual = p; pintarFicha(false); } }
    } catch (x) { if (token) aviso(errRed(x), 'mal'); }
    finally { b.disabled = false; b.textContent = 'Actualizar'; }
  }
  $('#actualizar').onclick = () => cargar();

  document.querySelectorAll('[data-filtro]').forEach(b => b.addEventListener('click', () => {
    filtro = b.dataset.filtro;
    document.querySelectorAll('[data-filtro]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    pintarLista();
  }));
  $('#buscar').addEventListener('input', () => pintarLista());

  function pintarLista() {
    document.querySelectorAll('[data-n]').forEach(s => {
      const e = s.dataset.n; s.textContent = e ? pedidos.filter(p => p.estado === e).length : pedidos.length;
    });
    const q = $('#buscar').value.trim().toLowerCase();
    const ver = pedidos.filter(p => (!filtro || p.estado === filtro) &&
      (!q || [p.numero, p.nombre, p.celular, p.documento, p.correo, p.usuario].join(' ').toLowerCase().indexOf(q) > -1));
    const lista = $('#lista'); lista.textContent = '';
    if (!ver.length) {
      const v = document.createElement('p'); v.className = 'lista__vacia';
      v.textContent = pedidos.length ? 'No hay pedidos con este filtro.' : 'Todavía no hay pedidos.';
      lista.appendChild(v); return;
    }
    ver.forEach(p => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'item';
      if (actual && actual.numero === p.numero) b.setAttribute('aria-current', 'true');
      const num = el('span', 'item__num', p.numero), tot = el('span', 'item__total', pesos(p.total));
      const nom = el('span', 'item__nom', p.nombre), meta = el('span', 'item__meta');
      const est = el('span', 'estado', p.estado); est.dataset.e = p.estado;
      meta.append(est, document.createTextNode(p.fecha + ' · ' + p.entrega));
      if (/REVISAR MONTO/.test(p.notas)) meta.appendChild(el('span', 'item__alerta', '⚠ monto'));
      b.append(num, tot, nom, meta);
      b.onclick = () => abrir(p);
      lista.appendChild(b);
    });
  }
  function el(tag, cls, txt) { const e = document.createElement(tag); e.className = cls; if (txt != null) e.textContent = txt; return e; }

  /* ---------------- ficha / recibo ---------------- */
  function abrir(p) {
    if (ocupado && actual) { aviso('Espera a que termine la acción del pedido ' + actual.numero + '.', 'mal'); return; }
    actual = p; ocultarSub();
    $('#accErr').textContent = '';
    $('#rDom').value = /^\d+$/.test(p.domicilio) && p.domicilio !== '0' ? p.domicilio : '';
    pintarFicha(true);
    pintarLista();
    $('#panel').classList.add('viendo');
    $('#detalle').scrollTop = 0; window.scrollTo(0, 0);
  }
  $('#atras').onclick = () => { $('#panel').classList.remove('viendo'); };

  function pintarFicha(cargarImagen) {
    const p = actual;
    $('#vacio').hidden = true; $('#ficha').hidden = false;
    $('#rNum').textContent = p.numero;
    const e = $('#rEstado'); e.textContent = p.estado; e.dataset.e = p.estado;
    $('#rFecha').textContent = p.fecha;
    $('#rNombre').textContent = p.nombre;
    $('#rUsuario').textContent = '@' + p.usuario;
    $('#rDoc').textContent = p.documento;
    const cel = p.celular.replace(/\D/g, '');
    $('#rCel').textContent = p.celular; $('#rCel').href = 'https://wa.me/' + (cel.length === 10 ? '57' + cel : cel);
    $('#rCorreo').textContent = p.correo;
    $('#rEntrega').textContent = p.entrega + (p.entrega === 'Domicilio' ? ' · ' + p.direccion : '');
    const tb = $('#rItems'); tb.textContent = '';
    p.productos.split('\n').filter(String).forEach(l => {
      const m = l.match(/^(.*) = (\$[\d.,]+)$/);
      const tr = document.createElement('tr');
      tr.append(el('td', '', m ? m[1] : l), el('td', '', m ? m[2] : ''));
      tb.appendChild(tr);
    });
    $('#rDomFila').hidden = p.entrega !== 'Domicilio';
    $('#rTotal').textContent = pesos(p.total);
    const n = $('#rNotas'); n.hidden = !p.notas; n.textContent = p.notas; n.classList.toggle('alerta', /REVISAR MONTO|Rechazo/.test(p.notas));
    const env = $('#rEnviado'); env.hidden = !p.recibo; env.textContent = p.recibo ? '✔ Recibo enviado a ' + p.correo + ' el ' + p.recibo : '';

    const v = $('#aVerificar');
    const verificado = p.estado === 'Pago verificado' || p.estado === 'Entregado';
    v.hidden = p.estado === 'Cancelado';
    v.textContent = p.recibo ? 'Reenviar recibo a ' + p.correo : '✔ Pago correcto · enviar recibo a ' + p.correo;
    v.classList.toggle('btn--linea', !!p.recibo); v.classList.toggle('btn--verde', !p.recibo);
    $('#aEntregado').hidden = !verificado || p.estado === 'Entregado';
    $('#aRechazarAbrir').hidden = p.estado !== 'Por verificar' || !!p.recibo;
    $('#aCancelar').hidden = p.estado === 'Cancelado' || p.estado === 'Entregado';
    $('#aPendiente').hidden = p.estado === 'Por verificar';
    if (cargarImagen) verComprobante(p);
  }

  async function verComprobante(p) {
    const img = $('#cImg'), txt = $('#cTxt'), abrirA = $('#cAbrir');
    img.hidden = true; abrirA.hidden = true; txt.hidden = false;
    if (!p.archivo) { txt.textContent = 'Este pedido no tiene comprobante enlazado. Revísalo en la hoja.'; return; }
    if (comprobantes.has(p.archivo)) return mostrarImg(comprobantes.get(p.archivo).u, comprobantes.get(p.archivo).drive);
    txt.textContent = 'Cargando comprobante…';
    const pedido = p.numero;
    try {
      const d = await llamar({ accion: 'adminComprobante', token, archivo: p.archivo });
      if (!token || !actual || actual.numero !== pedido) return; // ya cambiaste de pedido o saliste
      if (!d.ok) { txt.textContent = d.error; return; }
      const blob = await (await fetch('data:' + d.tipo + ';base64,' + d.datos)).blob();
      const u = URL.createObjectURL(blob);
      comprobantes.set(p.archivo, { u, drive: d.url || '' });
      mostrarImg(u, d.url || '');
    } catch (x) { if (actual && actual.numero === pedido) txt.textContent = errRed(x); }

    function mostrarImg(u, drive) {
      img.onerror = () => { img.hidden = true; txt.hidden = false; txt.textContent = 'Este navegador no puede mostrar la imagen (p. ej. foto HEIC de iPhone). Ábrela en Drive para verla.'; abrirA.hidden = !drive; };
      img.src = u; img.hidden = false; txt.hidden = true;
      abrirA.href = drive || u; abrirA.textContent = drive ? 'Abrir la imagen en Drive' : 'Abrir la imagen en grande'; abrirA.hidden = false;
    }
  }
  $('#cImg').onclick = () => { const a = $('#cAbrir'); if (a.href) window.open(a.href, '_blank', 'noopener'); };

  /* ---------------- acciones ---------------- */
  function ocultarSub() { $('#rechazo').hidden = true; $('#confirma').hidden = true; $('#rMotivo').value = ''; }
  async function accion(tipo, extra) {
    if (ocupado || !actual) return;
    ocupado = true;
    const botones = document.querySelectorAll('#acciones button'); botones.forEach(b => { b.disabled = true; });
    const v = $('#aVerificar'), textoV = v.textContent;
    if (tipo === 'verificar') v.textContent = 'Enviando recibo…';
    $('#accErr').textContent = '';
    const num = actual.numero;
    try {
      const d = await llamar(Object.assign({}, extra, { accion: 'adminAccion', tipo, token, numero: num, domicilio: $('#rDom').value.replace(/\D/g, '') }));
      if (!token || !actual) return;
      if (actual.numero !== num) { await cargar(); return; }
      if (!d.ok) {
        if (d.yaEnviado) { pedirConfirmacion(d.error + ' ¿Enviar otra vez el recibo del pedido ' + num + '?', () => { if (actual && actual.numero === num) accion('verificar', { reenviar: true }); }); }
        else $('#accErr').textContent = d.error;
        return;
      }
      actual.estado = d.estado; if (d.recibo) actual.recibo = d.recibo;
      ocultarSub();
      aviso(d.aviso || (d.correo ? (tipo === 'verificar' ? 'Recibo enviado a ' : 'Correo enviado a ') + d.correo : 'Pedido ' + actual.numero + ': ' + d.estado), 'ok');
      await cargar();
    } catch (x) { $('#accErr').textContent = errRed(x); }
    finally { ocupado = false; botones.forEach(b => { b.disabled = false; }); if (tipo === 'verificar' && actual) pintarFicha(false); else if (v.textContent === 'Enviando recibo…') v.textContent = textoV; }
  }
  function pedirConfirmacion(txt, si) {
    $('#rechazo').hidden = true;
    $('#confirmaTxt').textContent = txt; $('#confirma').hidden = false;
    $('#confirmaSi').onclick = () => { $('#confirma').hidden = true; si(); };
    $('#confirmaSi').focus();
  }
  $('#confirmaNo').onclick = () => { $('#confirma').hidden = true; };

  // Un clic: si el pago está bien, se verifica y el recibo sale al correo del cliente
  $('#aVerificar').onclick = () => {
    if (actual && actual.recibo) return pedirConfirmacion('¿Reenviar el recibo del pedido ' + actual.numero + ' a ' + actual.correo + '?', () => accion('verificar', { reenviar: true }));
    accion('verificar');
  };
  $('#aEntregado').onclick = () => accion('entregado');
  $('#aPendiente').onclick = () => accion('pendiente');
  $('#aCancelar').onclick = () => pedirConfirmacion('¿Cancelar el pedido ' + actual.numero + '? No se envía correo; avísale al cliente por WhatsApp.', () => accion('cancelar'));
  $('#aRechazarAbrir').onclick = () => { $('#confirma').hidden = true; $('#rechazo').hidden = false; $('#rMotivo').focus(); };
  $('#aRechazarNo').onclick = ocultarSub;
  $('#aRechazar').onclick = () => {
    const m = $('#rMotivo').value.trim();
    if (m.length < 5) { $('#accErr').textContent = 'Escribe el motivo del rechazo.'; $('#rMotivo').focus(); return; }
    accion('rechazar', { motivo: m });
  };
  $('#rDom').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 7); });

  /* ---------------- clientes: clave temporal ---------------- */
  $('#herrBtn').onclick = () => { const h = $('#herr'), abrir = h.hidden; h.hidden = !abrir; $('#herrBtn').setAttribute('aria-expanded', String(abrir)); if (abrir) $('#herrUsuario').focus(); };
  $('#herr').addEventListener('submit', async e => {
    e.preventDefault();
    const q = $('#herrUsuario').value.trim(), err = $('#herrErr'), res = $('#herrRes'), b = $('#herrOk');
    res.hidden = true; res.textContent = ''; err.textContent = '';
    if (!q) { err.textContent = 'Escribe el usuario o el correo del cliente.'; return; }
    b.disabled = true; b.textContent = 'Creando…';
    try {
      const d = await llamar({ accion: 'adminRestablecer', token, usuario: q });
      if (!d.ok) { err.textContent = d.error; return; }
      const p1 = el('p', '', ''), clave = el('b', 'herr__clave', d.temporal);
      p1.append(document.createTextNode('Clave temporal para @' + d.usuario + ' (' + d.nombre + ', celular ' + d.celular + '): '), clave);
      const p2 = el('p', '', 'Compruébalo: el mensaje debe venir de ese celular. Dásela por WhatsApp; al entrar, la web le pedirá crear una nueva. Esta clave no se vuelve a mostrar.');
      res.append(p1, p2); res.hidden = false; $('#herrUsuario').value = '';
    } catch (x) { err.textContent = errRed(x); }
    finally { b.disabled = false; b.textContent = 'Crear clave temporal'; }
  });

  document.addEventListener('visibilitychange', () => { if (!document.hidden && token && !ocupado) cargar(true); });

  if (token) mostrarPanel(); else $('#entradaUsuario').focus();
})();
