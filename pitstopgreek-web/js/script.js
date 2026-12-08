/* =========================================================
   PitStop Greek · funcionamiento de la web y la tienda
   Sirve para las 3 páginas: index.html, tienda.html y marca.html
   (cada parte solo se activa si su sección existe en la página).
   ========================================================= */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const pesos = n => '$' + n.toLocaleString('es-CO');
  const porId = id => PRODUCTOS.find(p => p.id === id);
  const waLink = txt => `https://wa.me/${WHATSAPP}${txt ? '?text=' + encodeURIComponent(txt) : ''}`;
  const enTienda = !!$('#grilla');

  // ---------------- bolsa (se guarda en este navegador) ----------------
  let bolsa = [];
  try { bolsa = JSON.parse(localStorage.getItem('pitstop-bolsa') || '[]'); } catch (e) { bolsa = []; }
  if (!Array.isArray(bolsa)) bolsa = [];
  bolsa = bolsa.filter(l => l && porId(l.id) && l.cant > 0 && ['Granola'].includes(l.base)); // quita productos que ya no existen
  const guardar = () => { try { localStorage.setItem('pitstop-bolsa', JSON.stringify(bolsa)); } catch (e) {} };
  window.PITSTOP_BOLSA = () => bolsa.map(l => ({ id: l.id, base: l.base, cant: l.cant })); // la bolsa que se ve (aunque no haya almacenamiento)

  function agregar(id, base, cant = 1) {
    const linea = bolsa.find(l => l.id === id && l.base === base);
    if (linea) linea.cant = Math.min(50, linea.cant + cant); else bolsa.push({ id, base, cant: Math.min(50, cant) });
    guardar(); pintarBolsa();
    const p = porId(id);
    avisar(`${p.gp} (${base}) agregado a tu bolsa`);
    const b = $('#abrirBolsa'); b.classList.remove('salta'); void b.offsetWidth; b.classList.add('salta');
  }

  const total = () => bolsa.reduce((a, l) => a + porId(l.id).precio * l.cant, 0);
  function pintarBolsa() {
    $('#contador').textContent = bolsa.reduce((a, l) => a + l.cant, 0);
    const lista = $('#lista');
    if (!bolsa.length) {
      lista.innerHTML = `<div class="bolsa__vacia"><img src="img/logo/isotipo.svg" alt=""><p>Tu bolsa está vacía.<br>¡Es hora de hacer tu parada!</p>
        <a class="btn btn--rojo" id="irTienda" href="tienda.html#tienda">Ir a la tienda</a></div>`;
      if (enTienda) $('#irTienda').onclick = e => { e.preventDefault(); cerrarBolsa(); location.hash = '#tienda'; };
      $('#bolsaPie').hidden = true;
      return;
    }
    $('#bolsaPie').hidden = false;
    lista.innerHTML = bolsa.map((l, i) => {
      const p = porId(l.id);
      return `<div class="item"><img src="${p.img}" alt="">
        <div><h4>${p.gp} · ${p.nombre}</h4><small>Base: ${l.base}</small>
          <div class="cant" aria-label="Cantidad"><button data-menos="${i}" aria-label="Quitar uno">−</button><output>${l.cant}</output><button data-mas="${i}" aria-label="Agregar uno">+</button></div></div>
        <div class="item__der"><b>${pesos(p.precio * l.cant)}</b><button class="item__quitar" data-quitar="${i}">Quitar</button></div></div>`;
    }).join('');
    $('#total').textContent = pesos(total());
  }

  $('#lista').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.mas) bolsa[+t.dataset.mas].cant = Math.min(50, bolsa[+t.dataset.mas].cant + 1);
    if (t.dataset.menos) { const l = bolsa[+t.dataset.menos]; l.cant--; if (l.cant < 1) bolsa.splice(+t.dataset.menos, 1); }
    if (t.dataset.quitar) bolsa.splice(+t.dataset.quitar, 1);
    guardar(); pintarBolsa();
  });
  $('#vaciar').onclick = () => { bolsa = []; guardar(); pintarBolsa(); };

  function mensajePedido() {
    const lineas = bolsa.map(l => { const p = porId(l.id); return `• ${l.cant} x ${p.gp} ${p.nombre} (base ${l.base.toLowerCase()}) = ${pesos(p.precio * l.cant)}`; });
    const c = window.PITSTOP_CLIENTE || {};
    return `Hola PitStop Greek, quiero hacer esta parada:\n\n${lineas.join('\n')}\n\nTotal productos: ${pesos(total())}\n\nMi nombre: ${c.nombre || ''}\nMi celular: ${c.celular || c.telefono || ''}\nDirección y barrio:`;
  }
  $('#enviar').onclick = () => { if (bolsa.length) window.open(waLink(mensajePedido()), '_blank', 'noopener'); };

  let focoAntes = null;
  function abrirBolsa() {
    focoAntes = document.activeElement;
    $('#bolsa').classList.add('abierta'); $('#bolsa').setAttribute('aria-hidden', 'false'); $('#velo').hidden = false;
    document.body.style.overflow = 'hidden'; $('#cerrarBolsa').focus();
  }
  function cerrarBolsa() {
    $('#bolsa').classList.remove('abierta'); $('#bolsa').setAttribute('aria-hidden', 'true'); $('#velo').hidden = true;
    document.body.style.overflow = ''; if (focoAntes) focoAntes.focus();
  }
  $('#abrirBolsa').onclick = abrirBolsa; $('#cerrarBolsa').onclick = cerrarBolsa; $('#velo').onclick = cerrarBolsa;
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#bolsa').classList.contains('abierta')) cerrarBolsa(); });

  // ---------------- aviso ----------------
  let tAviso;
  function avisar(txt) { const a = $('#aviso'); a.textContent = txt; a.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), 2400); }

  // ---------------- tarjetas de producto (tienda y destacados) ----------------
  const tarjeta = p => `
      <article class="card">
        <button class="card__foto" data-ficha="${p.id}" aria-label="Ver ${p.gp}"><img src="${p.img}" alt="Vaso de PitStop Greek ${p.gp}, ${p.fruta}" loading="lazy" width="800" height="1000"></button>
        <div class="card__cuerpo">
          <span class="tag" style="--c:${p.color};--t:${p.texto}">${p.gp}</span>
          <span class="card__nombre">${p.nombre}</span>
          <span class="card__fruta">${p.fruta}</span>
          <button class="card__ver" data-ficha="${p.id}">Ver detalles</button>
          <div class="card__pie"><span class="precio">${pesos(p.precio)}</span><button class="card__add" data-add="${p.id}">+ Agregar</button></div>
        </div>
      </article>`;
  document.addEventListener('click', e => {
    const f = e.target.closest('.card [data-ficha]'); if (f) return abrirFicha(f.dataset.ficha);
    const a = e.target.closest('.card [data-add]'); if (a) agregar(a.dataset.add, porId(a.dataset.add).opciones.base[0]);
  });

  // destacados (página de inicio)
  if ($('#destacados')) $('#destacados').innerHTML = ['gp-monaco', 'gp-brasil', 'gp-japon'].map(id => tarjeta(porId(id))).join('');

  // ---------------- tienda ----------------
  let filtro = 'todos', texto = '';
  function pintarTienda() {
    const sin = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const lista = PRODUCTOS.filter(p => (filtro === 'todos' || p.categoria.split(' ').includes(filtro)) &&
      (!texto || sin(`${p.gp} ${p.nombre} ${p.fruta}`).includes(sin(texto))));
    $('#grilla').innerHTML = lista.map(tarjeta).join('');
    $('#vacio').hidden = lista.length > 0;
  }
  if (enTienda) {
    const chips = $('#chips');
    chips.innerHTML = CATEGORIAS.map(c => `<button class="chip" role="tab" data-cat="${c.id}" aria-selected="${c.id === 'todos'}">${c.nombre}</button>`).join('');
    chips.addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; filtro = b.dataset.cat; $$('.chip').forEach(c => c.setAttribute('aria-selected', c === b)); pintarTienda(); });
    $('#buscar').addEventListener('input', e => { texto = e.target.value.trim().toLowerCase(); pintarTienda(); });
    pintarTienda();
  }

  // ---------------- ficha de producto ----------------
  function abrirFicha(id) {
    const p = porId(id); let base = p.opciones.base[0], cant = 1;
    const fotos = p.fotos || [p.img, p.img2].filter(Boolean);
    const vistas = ['Con tapa', 'Frontal', 'Picada', 'Cenital'];
    $('#fichaIn').innerHTML = `
      <div class="ficha__fotos"><img id="fichaFoto" src="${fotos[0]}" alt="${p.gp}">
        ${fotos.length > 1 ? `<div class="ficha__mini">${fotos.map((f, i) => `<button data-foto="${f}" aria-current="${i === 0}" aria-label="${p.fotos ? vistas[i] : 'Foto ' + (i + 1)}" title="${p.fotos ? vistas[i] : ''}"><img src="${f}" alt=""></button>`).join('')}</div>` : ''}</div>
      <div class="ficha__txt">
        <span class="tag" style="--c:${p.color};--t:${p.texto};align-self:flex-start">${p.gp}</span>
        <h2 id="fichaTit">${p.nombre}</h2>
        <p style="margin:0;font-weight:700;font-size:20px">${p.fruta}</p>
        <p style="margin:0;color:var(--asfalto)">${p.desc}</p>
        <span class="precio">${pesos(p.precio)}</span>
        <div class="op"><h3>Base crujiente</h3><div class="op__btns">${p.opciones.base.map((b, i) => `<button data-base="${b}" aria-pressed="${i === 0}">${b}</button>`).join('')}</div></div>
        <div class="op"><h3>Cantidad</h3><div class="cant"><button data-c="-1" aria-label="Quitar uno">−</button><output id="fichaCant">1</output><button data-c="1" aria-label="Agregar uno">+</button></div></div>
        <button class="btn btn--rojo" id="fichaAdd">Agregar a la bolsa</button>
        <a class="btn-txt" href="${waLink(`Hola PitStop Greek, quiero preguntar por el ${p.gp} ${p.nombre}.`)}" target="_blank" rel="noopener">Preguntar por WhatsApp</a>
      </div>`;
    const d = $('#ficha');
    d.onclick = e => {
      if (e.target === d) return d.close();
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.base) { base = t.dataset.base; $$('[data-base]', d).forEach(b => b.setAttribute('aria-pressed', b === t)); }
      if (t.dataset.c) { cant = Math.max(1, cant + +t.dataset.c); $('#fichaCant').textContent = cant; }
      if (t.dataset.foto) { $('#fichaFoto').src = t.dataset.foto; $$('[data-foto]', d).forEach(b => b.setAttribute('aria-current', b === t)); }
      if (t.id === 'fichaAdd') { agregar(p.id, base, cant); d.close(); }
      if (t.hasAttribute('data-cerrar')) d.close();
    };
    d.showModal();
  }
  // abrir una ficha desde otra página: tienda.html#ver=gp-monaco
  const ver = location.hash.match(/^#ver=([\w-]+)$/);
  if (ver && porId(ver[1])) abrirFicha(ver[1]);

  // ---------------- quiz: la recomendación depende del sabor (según la fruta) ----------------
  // Se recalcula en vivo cada vez que se marca una opción (sin tocar ningún botón)
  function recomendar(form) {
    const f = new FormData(form), r = $('#quizRes');
    const pf = f.get('perfil'), m = f.get('momento'), base = f.get('base') || 'Granola';
    if (!pf) { r.innerHTML = '<p class="quiz__espera">Elige un sabor y aquí aparece tu vaso.</p>'; r.classList.add('quiz__res--vacio'); return; }
    // 1) El sabor manda: se ordenan los vasos por cuánto tienen de ese sabor.
    // 2) Si dos empatan, gana el que mejor encaja con el momento elegido.
    const orden = PRODUCTOS.slice().sort((a, b) =>
      (b.sabor[pf] - a.sabor[pf]) || ((m && b.momento.includes(m) ? 1 : 0) - (m && a.momento.includes(m) ? 1 : 0)));
    const p = orden[0];
    r.classList.remove('quiz__res--vacio');
    r.innerHTML = `<img src="${p.img}" alt="Vaso de PitStop Greek ${p.gp}, ${p.fruta}">
      <button type="button" class="btn btn--rojo" id="quizAdd">Agregar al carrito</button>`;
    r.classList.remove('cambia'); void r.offsetWidth; r.classList.add('cambia');
    $('#quizAdd').onclick = () => agregar(p.id, base);
  }
  if ($('#quiz')) {
    const q = $('#quiz');
    q.addEventListener('change', () => recomendar(q));
    q.addEventListener('submit', e => { e.preventDefault(); recomendar(q); $('#quizAdd')?.click(); });
    recomendar(q);
  }

  // ---------------- marca: colores, patrones y membretes ----------------
  if ($('#colores')) {
    const COLORES = [['Negro pista', '#111111'], ['Rojo largada', '#D5140F'], ['Blanco yogur', '#FFFFFF'], ['Gris pit', '#EDEDEB']]
      .concat(PRODUCTOS.map(p => [p.gp, p.color]));
    $('#colores').innerHTML = COLORES.map(([n, c]) => `<button class="m-color" data-hex="${c}" style="border:1px solid #e3e3e1;background:#fff;padding:0;text-align:left" aria-label="Copiar ${n} ${c}"><i style="background:${c}"></i><div><b>${n}</b>${c}</div></button>`).join('');
    $('#colores').addEventListener('click', e => {
      const b = e.target.closest('[data-hex]'); if (!b) return;
      (navigator.clipboard ? navigator.clipboard.writeText(b.dataset.hex) : Promise.reject()).then(() => avisar(`Color ${b.dataset.hex} copiado`), () => avisar(b.dataset.hex));
    });
  }
  if ($('#patrones')) {
    const PAT = ['isotipo', 'isotipo_tono', 'logotipo', 'mixto', 'cuadros', 'velocidad', 'sabores', 'grandes_premios', 'pista'];
    const FON = ['blanco', 'gris', 'negro', 'rojo'];
    $('#patrones').innerHTML = PAT.flatMap(k => FON.filter(f => !(k === 'grandes_premios' && f === 'rojo'))
      .map(f => `<button data-big="img/patrones/${k}_${f}.png" aria-label="Patrón ${k.replace('_', ' ')} sobre ${f}"><img src="img/patrones/${k}_${f}.png" alt="" loading="lazy"></button>`)).join('');
  }
  if ($('#membretes')) $('#membretes').innerHTML = ['Clásica', 'Vertical centrada', 'Franja lateral', 'Encabezado negro', 'Marca de agua']
    .map((n, i) => `<figure><button data-big="img/marca/membrete_${i + 1}.jpg" aria-label="Membrete ${n}" style="border:0;padding:0;background:none;width:100%"><img src="img/marca/membrete_${i + 1}.jpg" alt="" loading="lazy"></button><figcaption>Membrete · ${n}</figcaption></figure>`).join('');

  // ---------------- menú móvil, animaciones ----------------
  const hamb = $('#hamb'), menu = $('#menu');
  hamb.onclick = () => { const a = hamb.getAttribute('aria-expanded') !== 'true'; hamb.setAttribute('aria-expanded', a); menu.classList.toggle('abierto', a); };
  menu.addEventListener('click', e => { if (e.target.closest('a')) { hamb.setAttribute('aria-expanded', 'false'); menu.classList.remove('abierto'); } });
  if ('IntersectionObserver' in window) {
    const rv = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('visto'); rv.unobserve(en.target); } }), { threshold: .12 });
    $$('.sec__cab, .pasos li, .m-tar, .nos__txt, .ben, .linea li, .mom, .proc li, .intro__txt, .cifra').forEach(el => { el.classList.add('revelar'); rv.observe(el); });
    // contador animado de las cifras
    const cio = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return; cio.unobserve(en.target);
      const el = en.target, fin = +el.dataset.n, t0 = performance.now();
      const paso = t => { const k = Math.min(1, (t - t0) / 900); el.textContent = Math.round(fin * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
    }), { threshold: .6 });
    $$('[data-n]').forEach(el => cio.observe(el));
  }

  // ---------------- WhatsApp, redes y año ----------------
  $('#waFlot').href = waLink('Hola PitStop Greek, quiero hacer un pedido.');
  $$('[data-wa]').forEach(a => { a.href = waLink(a.dataset.wa || ''); a.target = '_blank'; a.rel = 'noopener'; });
  $$('.wa-num').forEach(el => { el.textContent = WHATSAPP_VISIBLE; });
  const redes = $('#redes');
  if (redes) {
    const ICON = {
      Instagram: '<path d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/>',
      TikTok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3-3.46V8.1A6.5 6.5 0 1 0 17 14.5V8.3a7 7 0 0 0 4 1.2V6.4A4 4 0 0 1 17 3Z" fill="currentColor"/>',
      Facebook: '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H7v4h3v7h4v-7h3l1-4h-4V8.5c0-.3.2-.5.5-.5Z" fill="currentColor"/>'
    };
    const lista = Object.entries(REDES).filter(([, url]) => url);
    redes.innerHTML = lista.length
      ? lista.map(([n, url]) => `<a href="${url}" target="_blank" rel="noopener" aria-label="${n}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${ICON[n] || ''}</svg></a>`).join('')
      : '<span class="pie__nota">Redes sociales: muy pronto.</span>';
  }
  $('#anio').textContent = new Date().getFullYear();

  pintarBolsa();
})();


/* ---------- inicio: un vaso distinto cada 6 segundos ---------- */
(() => {
  const fig = document.getElementById('heroVasos'); if (!fig) return;
  const vasos = [...fig.querySelectorAll('.vaso')], puntos = [...fig.querySelectorAll('#heroPuntos button')];
  const tag = document.getElementById('heroTag'), nom = document.getElementById('heroNombre');
  let i = 0, timer;
  function mostrar(n) {
    if (n === i) return;
    vasos[i].classList.remove('activo'); vasos[i].classList.add('sale');
    const viejo = vasos[i]; setTimeout(() => viejo.classList.remove('sale'), 900);
    i = (n + vasos.length) % vasos.length;
    const v = vasos[i]; v.classList.add('activo');
    fig.style.setProperty('--c', v.dataset.c);
    tag.textContent = v.dataset.gp; tag.style.setProperty('--c', v.dataset.c); tag.style.setProperty('--t', v.dataset.t);
    nom.textContent = v.dataset.nombre;
    puntos.forEach((p, k) => p.setAttribute('aria-current', k === i));
  }
  const iniciar = () => { clearInterval(timer); timer = setInterval(() => mostrar(i + 1), 6000); };
  puntos.forEach((p, k) => p.addEventListener('click', () => { mostrar(k); iniciar(); }));
  document.addEventListener('visibilitychange', () => document.hidden ? clearInterval(timer) : iniciar());
  iniciar();
})();
