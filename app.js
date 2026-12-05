// Dulce Carolina · el pie de tarta (portada), el encargo y «abierto ahora»
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WHATSAPP = '34617566240';

  /* ---------- 1 · Las tartas se turnan sobre el pie ----------
     Máquina de estados con UN solo temporizador. Rota sola (3 s quieta + fundido) hasta el primer toque;
     a partir de ahí, solo cambia cuando el cliente quiere. Se para fuera de pantalla, con la pestaña oculta
     y con el ratón o el foco encima. */
  const pie = $('#pie');
  if (pie) {
    const tartas = $$('.pie__tarta', pie);
    const nombre = $('.pie__nombre', pie), cuenta = $('.pie__cuenta', pie), pausa = $('.pie__pausa', pie);
    const QUIETA = 3000;
    const est = { actual: 0, auto: !quieto, visible: false, encima: false };
    let reloj = null;
    const cargar = t => { if (t.loading === 'lazy') t.loading = 'eager'; };
    const pintarPausa = () => {
      pausa.classList.toggle('parado', !est.auto);
      pausa.setAttribute('aria-label', est.auto ? 'Parar el cambio de tartas' : 'Volver a cambiar de tarta sola');
    };
    const mostrar = i => {
      const n = (i + tartas.length) % tartas.length;
      tartas.forEach((t, k) => { t.classList.toggle('es-actual', k === n); t.classList.toggle('sale', k === est.actual && k !== n); });
      est.actual = n;
      cargar(tartas[n]); cargar(tartas[(n + 1) % tartas.length]);
      nombre.textContent = tartas[n].dataset.nombre;
      cuenta.textContent = `${n + 1} / ${tartas.length}`;
    };
    const programar = () => {
      clearTimeout(reloj); reloj = null;
      if (est.auto && est.visible && !est.encima && !document.hidden) reloj = setTimeout(() => { mostrar(est.actual + 1); programar(); }, QUIETA);
    };
    const tocar = paso => { est.auto = false; pintarPausa(); mostrar(est.actual + paso); programar(); };
    $$('.pie__boton[data-paso]', pie).forEach(b => b.addEventListener('click', () => tocar(Number(b.dataset.paso))));
    pausa.addEventListener('click', () => { est.auto = !est.auto; pintarPausa(); if (est.auto) mostrar(est.actual + 1); programar(); });
    pie.addEventListener('keydown', e => { if (e.key === 'ArrowRight') tocar(1); if (e.key === 'ArrowLeft') tocar(-1); });
    // arrastre horizontal sobre la tarta
    const escena = $('.pie__escena', pie); let x0 = null;
    escena.addEventListener('pointerdown', e => { x0 = e.clientX; });
    escena.addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 36) tocar(dx < 0 ? 1 : -1); });
    escena.addEventListener('pointercancel', () => { x0 = null; });
    if (matchMedia('(hover: hover)').matches) {
      pie.addEventListener('pointerenter', () => { est.encima = true; programar(); });
      pie.addEventListener('pointerleave', () => { est.encima = false; programar(); });
    }
    pie.addEventListener('focusin', () => { est.encima = true; programar(); });
    pie.addEventListener('focusout', e => { if (!pie.contains(e.relatedTarget)) { est.encima = false; programar(); } });
    new IntersectionObserver(([e]) => { est.visible = e.isIntersecting; programar(); }, { threshold: .35 }).observe(pie);
    document.addEventListener('visibilitychange', programar);
    mostrar(0); pintarPausa();
  }

  /* ---------- 2 · El encargo ---------- */
  const form = $('#formulario');
  if (form) {
    const caja = $('#mensaje'), placaTxt = $('#placa-texto'), vistaSin = $('#vista-sin');
    const fecha = $('#fecha'), notaFecha = $('#nota-fecha'), personas = $('#personas');
    const rehacer = $('#rehacer'), copiar = $('#copiar');
    const ICONO = { 'azúcar': 'i-azucar', gluten: 'i-gluten', lactosa: 'i-lactosa', 'proteína de leche': 'i-plv', 'frutos secos': 'i-frutos', huevo: 'i-huevo' };

    // lo escrito en la tarta (como su «Feliz cumple Diego» de gm-227: letras de chocolate sobre la crema). La placa «Felicidades»
    // de la foto es la suya impresa y no se toca: el texto va como rótulo digital bajo la tarta, sin fingir estar en ella.

    // fechas: desde mañana (hora de Madrid); abren todos los días salvo Navidad y Año Nuevo
    const hoyMadrid = () => {
      const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
      return new Date(p + 'T12:00:00');
    };
    const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const cerrado = d => (d.getMonth() === 11 && d.getDate() === 25) || (d.getMonth() === 0 && d.getDate() === 1);
    const larga = d => d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
    const manana = hoyMadrid(); manana.setDate(manana.getDate() + 1);
    while (cerrado(manana)) manana.setDate(manana.getDate() + 1);
    fecha.min = iso(manana);
    const max = new Date(manana); max.setFullYear(max.getFullYear() + 1); fecha.max = iso(max);
    fecha.addEventListener('change', () => {
      notaFecha.textContent = '';
      if (!fecha.value) return;
      let d = new Date(fecha.value + 'T12:00:00');
      if (d < manana) { d = new Date(manana); notaFecha.textContent = `Los encargos, desde mañana: te la preparamos para el ${larga(d)}.`; }
      if (cerrado(d)) { const antes = larga(d); while (cerrado(d)) d.setDate(d.getDate() + 1); notaFecha.textContent = `El ${antes.replace(/^\S+ /, '')} cerramos: te la preparamos para el ${larga(d)}.`; }
      fecha.value = iso(d);
    });

    // radios que se pueden desmarcar: tocar otra vez lo elegido lo quita
    $$('input[type=radio]', form).forEach(r => {
      let estaba = false;
      r.addEventListener('pointerdown', () => { estaba = r.checked; });
      r.addEventListener('click', () => { if (estaba) { r.checked = false; estaba = false; refrescar(); } });
    });

    const lista = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ni ' + a.at(-1);
    const componer = () => {
      const d = new FormData(form);
      const nom = (d.get('nombre') || '').trim();
      const l = [nom ? `Hola, Carolina. Soy ${nom} y quiero encargar una tarta.` : 'Hola, Carolina. Quiero encargar una tarta.'];
      const sin = d.getAll('sin');
      const datos = [];
      if (sin.length) datos.push(`Sin ${lista(sin)}.`);
      const n = parseInt(personas.value, 10);
      const ocasion = d.get('ocasion');
      if (ocasion && n) datos.push(`Es para ${ocasion}, para unas ${n} personas.`);
      else if (ocasion) datos.push(`Es para ${ocasion}.`);
      else if (n) datos.push(`Para unas ${n} personas.`);
      if (d.get('fecha')) datos.push(`La necesito el ${larga(new Date(d.get('fecha') + 'T12:00:00'))}.`);
      const biz = d.get('bizcocho'), cob = d.get('cobertura');
      if (biz && cob) datos.push(`Bizcocho de ${biz} con cobertura de ${cob}.`);
      else if (biz) datos.push(`Bizcocho de ${biz}.`);
      else if (cob) datos.push(`Cobertura de ${cob}.`);
      const placa = (d.get('placa') || '').trim();
      if (placa) datos.push(`Escrito en la tarta: «${placa}».`);
      const mas = (d.get('mas') || '').trim().replace(/[.\s]+$/, '');
      if (mas) datos.push(`Además: ${mas.charAt(0).toLowerCase()}${mas.slice(1)}.`);
      if (datos.length) l.push('', ...datos);
      l.push('', datos.length ? '¿Me dices si es posible y el precio? Gracias.' : '¿Me cuentas qué opciones hay y el precio? Gracias.');
      return { texto: l.join('\n'), sin, placa };
    };

    // el mensaje se escribe mientras eliges; si lo cambias a mano, se respeta y se ofrece rehacerlo
    let editado = false, escrito = '';
    const ajustarCaja = () => { if (!CSS.supports('field-sizing', 'content')) { caja.style.height = 'auto'; caja.style.height = caja.scrollHeight + 'px'; } };
    const enlazar = () => {
      const href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(caja.value.trim())}`;
      $$('a[data-wa]').forEach(a => { a.href = href; });
      const rt = $('#resumen-txt');
      if (rt) rt.textContent = caja.value.replace(/^Hola, Carolina\.\s*(Soy [^.]+ y q|Q)uiero encargar una tarta\.\s*/, '').replace(/\s*¿Me (dices|cuentas)[^?]*\? Gracias\.\s*$/, '').replace(/\s*\n+\s*/g, ' · ') || 'Elige lo que necesitas';
    };
    let sinPintado = '';
    const refrescar = () => {
      const { texto, sin, placa } = componer();
      if (!editado) { caja.value = texto; ajustarCaja(); }
      else if (texto !== escrito) rehacer.hidden = false;
      escrito = texto; enlazar();
      placaTxt.textContent = placa ? `«${placa}»` : ''; placaTxt.hidden = !placa;
      const clave = sin.join('|');
      if (clave !== sinPintado) {
        sinPintado = clave;
        vistaSin.innerHTML = sin.map(s => `<li><svg aria-hidden="true"><use href="#${ICONO[s]}"/></svg>Sin ${s}</li>`).join('');
      }
    };
    caja.addEventListener('input', () => { editado = caja.value !== escrito; if (!editado) rehacer.hidden = true; ajustarCaja(); enlazar(); });
    rehacer.addEventListener('click', () => { editado = false; rehacer.hidden = true; caja.value = escrito; ajustarCaja(); enlazar(); caja.dispatchEvent(new Event('input')); caja.focus(); });
    let relojCopia = null;
    copiar.addEventListener('click', async () => {
      const t = caja.value.trim();
      try { await navigator.clipboard.writeText(t); }
      catch { caja.select(); document.execCommand('copy'); caja.setSelectionRange(0, 0); }
      copiar.classList.add('hecho'); copiar.setAttribute('aria-label', 'Mensaje copiado'); copiar.title = 'Copiado';
      clearTimeout(relojCopia);
      relojCopia = setTimeout(() => { copiar.classList.remove('hecho'); copiar.setAttribute('aria-label', 'Copiar el mensaje'); copiar.title = 'Copiar'; }, 1800);
    });
    form.addEventListener('input', refrescar);
    form.addEventListener('change', refrescar);
    form.addEventListener('submit', e => e.preventDefault());
    $$('.contador__b').forEach(b => b.addEventListener('click', () => {
      const v = parseInt(personas.value, 10) || 12;
      personas.value = Math.max(4, Math.min(80, v + Number(b.dataset.delta)));
      refrescar();
    }));
    personas.addEventListener('blur', () => { if (personas.value) { personas.value = Math.max(4, Math.min(80, parseInt(personas.value, 10) || 4)); refrescar(); } });
    // la tarjeta del encargo (fija al lado del formulario) tiene que verse ENTERA: si no cabe, se queda sin la foto
    const tarjeta = $('#resultado'), ancho = matchMedia('(min-width: 960px)');
    const encajar = () => {
      tarjeta.classList.remove('compacta', 'suelta');
      if (!ancho.matches) return;
      const cabe = () => tarjeta.offsetHeight <= innerHeight - 104 - 16;
      if (!cabe()) tarjeta.classList.add('compacta');
      if (!cabe()) tarjeta.classList.add('suelta');   // ni así: deja de ir fija y se lee entera al bajar
    };
    const refrescarYEncajar = () => { refrescar(); encajar(); };
    form.addEventListener('input', encajar); form.addEventListener('change', encajar); caja.addEventListener('input', encajar);
    addEventListener('resize', encajar);
    refrescarYEncajar();

    /* móvil: mientras se rellena, el mensaje va resumido abajo y la barra de contacto se aparta */
    const resumen = $('#resumen'), resultado = $('#resultado');
    let enForm = false, msgVisto = false;
    const pintarResumen = () => {
      document.body.classList.toggle('rellenando', enForm);
      resumen.classList.toggle('visible', enForm && !msgVisto);
    };
    new IntersectionObserver(([e]) => { enForm = e.isIntersecting; pintarResumen(); }, { rootMargin: '-15% 0px -15% 0px' }).observe(form);
    new IntersectionObserver(([e]) => { msgVisto = e.isIntersecting; pintarResumen(); }, { threshold: .2 }).observe(resultado);
    resumen.addEventListener('click', e => {
      e.preventDefault();
      const top = resultado.getBoundingClientRect().top + scrollY - 84;
      scrollTo({ top, behavior: quieto ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Barra de acciones en móvil: fuera de la portada y del encargo ---------- */
  const barra = $('.barra-movil'), portada = $('.portada'), encargo = $('#encargo');
  if (barra && portada && encargo) {
    let enPortada = true, enEncargo = false;
    const decidir = () => barra.classList.toggle('visible', !enPortada && !enEncargo);
    new IntersectionObserver(([e]) => { enPortada = e.isIntersecting; decidir(); }, { threshold: .1 }).observe(portada);
    new IntersectionObserver(([e]) => { enEncargo = e.isIntersecting; decidir(); }).observe(encargo);
  }

  /* ---------- Abierto ahora (hora de Madrid): todos los días 9:30–14:00 y 17:00–20:30 ---------- */
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const min = (+p.hour % 24) * 60 + +p.minute;
    const FESTIVOS = new Set(['2026-03-21', '2026-04-02', '2026-04-03', '2026-05-01', '2026-05-02', '2026-06-24', '2026-08-15', '2026-10-12', '2026-11-02', '2026-12-07', '2026-12-08', '2027-01-06', '2027-03-19', '2027-03-25', '2027-03-26', '2027-05-01', '2027-08-16', '2027-10-12', '2027-11-01', '2027-12-06', '2027-12-08']);
    // Navidad y Año Nuevo, cerrado; resto de festivos, horario de festivo de su ficha de Maps (6-dic-2026: 17:00–20:00)
    const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    const clave = f => f.toISOString().slice(0, 10);
    const tramosDe = f => /-(12-25|01-01)$/.test(clave(f)) ? [] : FESTIVOS.has(clave(f)) ? [[1020, 1200, '20:00', '17:00']] : [[570, 840, '14:00', '9:30'], [1020, 1230, '20:30', '17:00']];
    const hoy = new Date(Date.UTC(+p.year, +p.month - 1, +p.day)), tramos = tramosDe(hoy);
    const abierto = tramos.find(([a, b]) => min >= a && min < b), luego = tramos.find(([a]) => min < a);
    let txt;
    if (abierto) txt = `Abierto · hasta las ${abierto[2]}`;
    else if (luego) txt = `Cerrado · abre hoy a las ${luego[3]}`;
    else {
      const f = new Date(hoy); let k = 0;
      do { f.setUTCDate(f.getUTCDate() + 1); k++; } while (!tramosDe(f).length);
      txt = `Cerrado · abre ${k === 1 ? 'mañana' : 'el ' + DIAS[f.getUTCDay()]} a las ${tramosDe(f)[0][3]}`;
    }
    $$('[data-estado]').forEach(e => { e.classList.toggle('abierto', !!abierto); $('span', e).textContent = txt; });
  } catch (e) {}
})();

/* indicador de desplazamiento: se va en cuanto se baja un poco (y deja de ser enfocable) */
;(() => { const d = document.querySelector('.desliza'); if (!d) return; const ver = () => d.classList.toggle('fuera', scrollY > 40); addEventListener('scroll', ver, { passive: true }); ver(); })();
