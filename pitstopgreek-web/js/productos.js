/* =========================================================
   PitStop Greek · datos de la tienda
   Aquí se cambian precios, número de WhatsApp y productos.
   ========================================================= */

// Número de WhatsApp de la marca (PROVISIONAL).
// Escríbelo con el indicativo de Colombia y sin espacios: 57 + número. Ej.: '573001234567'
const WHATSAPP = '570000000000';
const WHATSAPP_VISIBLE = '000 000 0000';

// Redes sociales: pega el enlace completo entre las comillas. Si queda vacío, no se muestra.
// Ej.: Instagram: 'https://www.instagram.com/pitstopgreek'
const REDES = {
  Instagram: 'https://www.instagram.com/pitstopgreek',
  TikTok: '',
  Facebook: ''
};


// Datos legales del comerciante (Ley 1480 de 2011, art. 50, y Ley 1581 de 2012).
// Complétalos: si un campo queda vacío, el sitio muestra "[pendiente]".
const LEGAL = {
  razonSocial: '',          // Nombre completo de la persona natural o razón social. Ej.: 'PitStop Greek S.A.S.'
  nit: '',                  // NIT o cédula. Ej.: '901.234.567-8'
  direccion: '',            // Dirección física para notificaciones. Ej.: 'Calle 00 # 00-00, Ibagué, Tolima'
  correo: 'pitstopgreek@gmail.com', // Correo para PQR, datos personales y registro de clientes
  telefono: WHATSAPP_VISIBLE,
  registroSanitario: '',    // Registro, permiso o notificación sanitaria INVIMA, si aplica
  matricula: '',            // Matrícula mercantil (Cámara de Comercio de Ibagué), si aplica
  actualizacion: '24 de noviembre de 2026',
  version: '3'              // Si lo subes, cambia también VERSION_POLITICAS en Codigo.gs y publica una «Versión nueva» (si no coinciden, nadie puede registrarse ni pedir)
};

// Precios en pesos colombianos (sin puntos). Todos a $5.000, el de kiwi a $6.000.
// fotos: las 4 tomas de la ficha (con tapa, frontal, picada y cenital).
const PRODUCTOS = [
  {
    id: 'gp-monaco', gp: 'GP Mónaco', nombre: 'Sweet Gold', fruta: 'Durazno', color: '#F28C1B', texto: '#111111',
    categoria: 'clasicos', precio: 5000, img: 'img/productos/gp-monaco.jpg',
    fotos: ['img/productos/vistas/gp-monaco-con-tapa.jpg', 'img/productos/vistas/gp-monaco-frontal.jpg', 'img/productos/vistas/gp-monaco-picada.jpg', 'img/productos/vistas/gp-monaco-cenital.jpg'],
    desc: 'Yogur griego con durazno.',
    momento: ['antes', 'merienda'], perfil: 'dulce',
    opciones: { base: ['Granola'] },
    // Cuánto tiene de cada sabor según la fruta (1 = poco, 5 = mucho)
    sabor: { dulce: 5, fresco: 2, intenso: 2 },
    porque: 'El durazno maduro es la fruta más dulce y suave del menú.'
  },
  {
    id: 'gp-brasil', gp: 'GP Brasil', nombre: 'Red Rush', fruta: 'Fresas', color: '#B5120E', texto: '#FFFFFF',
    categoria: 'clasicos', precio: 5000, img: 'img/productos/gp-brasil.jpg',
    fotos: ['img/productos/vistas/gp-brasil-con-tapa.jpg', 'img/productos/vistas/gp-brasil-frontal.jpg', 'img/productos/vistas/gp-brasil-picada.jpg', 'img/productos/vistas/gp-brasil-cenital.jpg'],
    desc: 'Yogur griego con fresas.',
    momento: ['antes', 'despues'], perfil: 'fresco',
    opciones: { base: ['Granola'] },
    // Cuánto tiene de cada sabor según la fruta (1 = poco, 5 = mucho)
    sabor: { dulce: 3, fresco: 4, intenso: 3 },
    porque: 'La fresa es dulce y ácida a la vez: refresca sin empalagar.'
  },
  {
    id: 'gp-las-vegas', gp: 'GP Las Vegas', nombre: 'Night Race', fruta: 'Uvas + durazno', color: '#2B6CD9', texto: '#FFFFFF',
    categoria: 'mixtos', precio: 5000, img: 'img/productos/gp-las-vegas.jpg',
    fotos: ['img/productos/vistas/gp-las-vegas-con-tapa.jpg', 'img/productos/vistas/gp-las-vegas-frontal.jpg', 'img/productos/vistas/gp-las-vegas-picada.jpg', 'img/productos/vistas/gp-las-vegas-cenital.jpg'],
    desc: 'Durazno y uvas sobre yogur griego.',
    momento: ['despues', 'merienda'], perfil: 'dulce',
    opciones: { base: ['Granola'] },
    // Cuánto tiene de cada sabor según la fruta (1 = poco, 5 = mucho)
    sabor: { dulce: 4, fresco: 2, intenso: 3 },
    porque: 'Durazno con uva: un dulce jugoso, con un toque de fruta oscura.'
  },
  {
    id: 'gp-japon', gp: 'GP Japón', nombre: 'Berry Boost', fruta: 'Uvas + fresas', color: '#A3195B', texto: '#FFFFFF',
    categoria: 'mixtos', precio: 5000, img: 'img/productos/gp-japon.jpg',
    fotos: ['img/productos/vistas/gp-japon-con-tapa.jpg', 'img/productos/vistas/gp-japon-frontal.jpg', 'img/productos/vistas/gp-japon-picada.jpg', 'img/productos/vistas/gp-japon-cenital.jpg'],
    desc: 'Fresas y uvas, mezcla intensa.',
    momento: ['despues'], perfil: 'intenso',
    opciones: { base: ['Granola'] },
    // Cuánto tiene de cada sabor según la fruta (1 = poco, 5 = mucho)
    sabor: { dulce: 3, fresco: 3, intenso: 5 },
    porque: 'Uva y fresa juntas: el sabor más intenso y frutal de todos.'
  },
  {
    id: 'gp-australia', gp: 'GP Australia', nombre: 'Green Flag', fruta: 'Kiwi', color: '#8CC63F', texto: '#111111',
    categoria: 'clasicos', precio: 6000, img: 'img/productos/gp-australia.jpg',
    fotos: ['img/productos/vistas/gp-australia-con-tapa.jpg', 'img/productos/vistas/gp-australia-frontal.jpg', 'img/productos/vistas/gp-australia-picada.jpg', 'img/productos/vistas/gp-australia-cenital.jpg'],
    desc: 'Kiwi fresco y ácido.',
    momento: ['antes', 'merienda'], perfil: 'fresco',
    opciones: { base: ['Granola'] },
    // Cuánto tiene de cada sabor según la fruta (1 = poco, 5 = mucho)
    sabor: { dulce: 2, fresco: 5, intenso: 3 },
    porque: 'El kiwi es ácido y jugoso: el sabor más fresco del menú.'
  },
  {
    id: 'gp-singapur', gp: 'GP Singapur', nombre: 'Purple Speed', fruta: 'Uvas', color: '#6B3FA0', texto: '#FFFFFF',
    categoria: 'clasicos', precio: 5000, img: 'img/productos/gp-singapur.jpg',
    fotos: ['img/productos/vistas/gp-singapur-con-tapa.jpg', 'img/productos/vistas/gp-singapur-frontal.jpg', 'img/productos/vistas/gp-singapur-picada.jpg', 'img/productos/vistas/gp-singapur-cenital.jpg'],
    desc: 'Yogur griego con uvas.',
    momento: ['despues', 'merienda'], perfil: 'intenso',
    opciones: { base: ['Granola'] },
    // Cuánto tiene de cada sabor según la fruta (1 = poco, 5 = mucho)
    sabor: { dulce: 3, fresco: 2, intenso: 4 },
    porque: 'La uva morada da un sabor profundo y concentrado.'
  }
];

const CATEGORIAS = [
  { id: 'todos', nombre: 'Todos' },
  { id: 'clasicos', nombre: 'Una fruta' },
  { id: 'mixtos', nombre: 'Mezclas' }
];
