(function () {
  'use strict';

  var WHATSAPP = 'https://wa.me/51987654321?text=';
  var ENVIO_GRATIS = 14900;
  // Precios en céntimos para sumar sin errores de redondeo.
  var PRODUCTOS = {
    polo: { nombre: 'Polo básico', regular: 3990, cyber: 2790 },
    vestido: { nombre: 'Vestido midi', regular: 12990, cyber: 7790 },
    jean: { nombre: 'Jean mom', regular: 12990, cyber: 9090 }
  };
  // Hora de Lima (UTC-5).
  var INICIO = new Date('2026-12-07T00:00:00-05:00');
  var CIERRE = new Date('2026-12-10T00:00:00-05:00');
  var CLAVE = 'moda-andina-lista';

  var $ = function (s) { return document.querySelector(s); };
  var todos = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var soles = function (c) { return 'S/ ' + (c / 100).toFixed(2); };
  var dialogo = $('#mi-lista');
  var lista = leer();

  function leer() {
    try {
      return (JSON.parse(localStorage.getItem(CLAVE)) || []).filter(function (r) {
        return PRODUCTOS.hasOwnProperty(r.id) && typeof r.talla === 'string' && r.cantidad > 0;
      });
    } catch (e) { return []; }
  }
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(lista)); } catch (e) { /* sin almacenamiento, la lista dura lo que la visita */ }
  }
  function sumar(campo) {
    return lista.reduce(function (t, r) { return t + (campo ? PRODUCTOS[r.id][campo] : 1) * r.cantidad; }, 0);
  }
  function escribir(selector, texto) {
    todos(selector).forEach(function (n) { n.textContent = texto; });
  }
  function crear(etiqueta, clase, texto) {
    var n = document.createElement(etiqueta);
    if (clase) n.className = clase;
    if (texto) n.textContent = texto;
    return n;
  }

  function mensaje() {
    var ahora = new Date();
    var renglones = lista.map(function (r) {
      return r.cantidad + ' × ' + PRODUCTOS[r.id].nombre + ', talla ' + r.talla;
    }).join('\n');
    // Los precios de campaña no se extienden: fuera de fecha se pide aviso del próximo Cyber.
    if (ahora >= CIERRE) return 'Hola, me interesan estas prendas:\n' + renglones + '\n¿Me avisan de la próxima campaña?';
    return 'Hola, quiero separar estas prendas del Cyber:\n' + renglones + '\nTotal: ' + soles(sumar('cyber')) + '\n¿Tienen stock?';
  }

  function renglon(r, i) {
    var p = PRODUCTOS[r.id], li = crear('li'), img = crear('img');
    img.src = 'img/' + r.id + '.svg';
    img.alt = '';
    var titulo = crear('h3', '', p.nombre);
    titulo.appendChild(crear('small', '', 'Talla ' + r.talla));
    var cantidad = crear('div', 'cantidad');
    [['−', 'Quitar una unidad de ', -1], ['+', 'Agregar una unidad de ', 1], ['Eliminar', 'Eliminar ', 0]].forEach(function (b) {
      var boton = crear('button', b[2] ? '' : 'quitar', b[0]);
      boton.type = 'button';
      boton.setAttribute('aria-label', b[1] + p.nombre + ', talla ' + r.talla);
      boton.dataset.i = i;
      boton.dataset.cambio = b[2];
      cantidad.appendChild(boton);
      if (b[2] === -1) cantidad.appendChild(crear('output', '', String(r.cantidad)));
    });
    [img, titulo, crear('strong', '', soles(p.cyber * r.cantidad)), cantidad].forEach(function (n) { li.appendChild(n); });
    return li;
  }

  function pintar() {
    var n = sumar(), total = sumar('cyber'), falta = ENVIO_GRATIS - total;
    var ul = $('.renglones');
    ul.textContent = '';
    lista.forEach(function (r, i) { ul.appendChild(renglon(r, i)); });
    $('.vacia').hidden = n > 0;
    $('.llena').hidden = $('.barra').hidden = n === 0;
    document.body.classList.toggle('con-lista', n > 0);
    escribir('[data-cuenta]', String(n));
    escribir('[data-total]', soles(total));
    escribir('[data-regular]', soles(sumar('regular')));
    escribir('[data-ahorro]', soles(sumar('regular') - total));
    escribir('[data-resumen]', n + (n === 1 ? ' prenda' : ' prendas'));
    $('#texto-envio').textContent = falta > 0
      ? 'Te faltan ' + soles(falta) + ' para el envío gratis en Lima.'
      : 'Tu compra tiene envío gratis en Lima.';
    $('progress').value = Math.min(total, ENVIO_GRATIS) / 100;
    $('[data-enviar]').href = WHATSAPP + encodeURIComponent(mensaje());
    guardar();
  }

  todos('form[data-producto]').forEach(function (f) {
    var id = f.dataset.producto, p = PRODUCTOS[id], error = f.querySelector('.error');
    var consulta = f.querySelector('[data-consulta]');
    var talla = function () { var r = f.querySelector('input:checked'); return r && r.value; };

    f.addEventListener('change', function () {
      error.textContent = '';
      consulta.href = WHATSAPP + encodeURIComponent('Hola, vi el ' + p.nombre.toLowerCase() + ' en el Cyber Moda Andina. ¿La talla ' + talla() + ' me quedará bien?');
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!talla()) {
        error.textContent = 'Elige tu talla para agregar la prenda.';
        f.querySelector('input').focus();
        return;
      }
      var igual = lista.filter(function (r) { return r.id === id && r.talla === talla(); })[0];
      if (igual) igual.cantidad++; else lista.push({ id: id, talla: talla(), cantidad: 1 });
      pintar();
      $('#anuncio').textContent = p.nombre + ', talla ' + talla() + ', está en tu lista. Total: ' + soles(sumar('cyber')) + '.';
      var boton = f.querySelector('.boton');
      boton.textContent = 'Agregado a tu lista';
      clearTimeout(boton.espera);
      boton.espera = setTimeout(function () { boton.textContent = 'Agregar a mi lista'; }, 1800);
    });
  });

  $('.renglones').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var i = +b.dataset.i, cambio = +b.dataset.cambio;
    lista[i].cantidad = cambio ? lista[i].cantidad + cambio : 0;
    if (lista[i].cantidad < 1) lista.splice(i, 1);
    pintar();
    var foco = document.querySelector('.renglones [data-i="' + i + '"][data-cambio="' + cambio + '"]') || $('.cerrar');
    foco.focus();
  });

  todos('[data-abrir]').forEach(function (b) { b.addEventListener('click', function () { dialogo.showModal(); }); });
  todos('[data-cerrar]').forEach(function (b) {
    b.addEventListener('click', function () {
      dialogo.close();
      if (b.classList.contains('boton')) $('#prendas').scrollIntoView();
    });
  });
  dialogo.addEventListener('click', function (e) { if (e.target === dialogo) dialogo.close(); });

  function falta(ms) {
    var min = Math.max(1, Math.ceil(ms / 60000));
    var d = Math.floor(min / 1440), h = Math.floor(min % 1440 / 60);
    return (d ? d + ' d ' : '') + (d || h ? h + ' h ' : '') + min % 60 + ' min';
  }
  function estado() {
    var ahora = new Date();
    $('#estado').textContent =
      ahora < INICIO ? 'Empieza en ' + falta(INICIO - ahora) + '.' :
      ahora < CIERRE ? 'Termina en ' + falta(CIERRE - ahora) + '.' :
      'Esta edición ya terminó: escríbenos y te avisamos de la próxima.';
    $('[data-enviar]').href = WHATSAPP + encodeURIComponent(mensaje());
  }

  pintar();
  estado();
  setInterval(estado, 30000);
})();
