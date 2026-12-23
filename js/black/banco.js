/* Caso Black. El banco del molde: seis ajustes que se mueven con la mano y cuatro respuestas al cerrar. */
import * as THREE from 'three';
import { h, boton, interruptor } from '../kit/hud.js';
import { TINTE, EX } from './molde.js';
import { fmt } from './modelo.js';

/* Medidor de ángulo: un transportador pequeño con su ventana de tolerancia. Va junto a la lectura del ángulo. */
export function medidorAngulo(r) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 44 30'); s.setAttribute('class', 'bk-angulo'); s.setAttribute('aria-hidden', 'true');
  const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); s.append(e); return e; };
  const pt = (g, R) => { const a = g * Math.PI / 180; return [8 + R * Math.cos(a), 26 - R * Math.sin(a)]; };
  const AMP = 4, vis = g => 90 + (g - r.t) * AMP;                     // la diferencia contra el objetivo se dibuja ampliada
  const [x0, y0] = pt(vis(r.hi), 20), [x1, y1] = pt(vis(r.lo), 20);
  el('path', { class: 't', d: `M${x0} ${y0} A20 20 0 0 1 ${x1} ${y1}` });
  el('path', { class: 'a', d: 'M8 26 H40 M8 26 V4' });
  const brazo = el('line', { class: 'b', x1: 8, y1: 26, x2: 8, y2: 5 });
  return { el: s, poner(g) { brazo.style.transform = `rotate(${Math.max(-50, Math.min(50, (r.t - g) * AMP))}deg)`; } };
}

/* Panel de las cuatro respuestas. Se usa en el banco y en el experimento. */
export function panelRespuestas(ctx) {
  const { modelo } = ctx, R = modelo.R;
  const filas = R.map((r, i) => {
    const esMin = r.meta === 'min', w = esMin ? (r.hi - r.t) : (r.hi - r.lo);
    const a = esMin ? r.t - w * 1.2 : r.lo - w * .3, b = esMin ? r.hi + w * 2.2 : r.hi + w * .3, pos = v => Math.max(0, Math.min(1, (v - a) / (b - a)));
    const banda = h('div', { class: 'bk-banda' });
    if (esMin) banda.append(h('span', { class: 'bk-banda__ok', style: { left: 0, width: pos(r.t) * 100 + '%' } }), h('span', { class: 'bk-banda__tol', style: { left: pos(r.t) * 100 + '%', width: (pos(r.hi) - pos(r.t)) * 100 + '%' } }));
    else banda.append(h('span', { class: 'bk-banda__tol', style: { left: pos(r.lo) * 100 + '%', width: (pos(r.hi) - pos(r.lo)) * 100 + '%' } }), h('span', { class: 'bk-banda__ok', style: { left: pos(r.t - w * .12) * 100 + '%', width: (pos(r.t + w * .12) - pos(r.t - w * .12)) * 100 + '%' } }));
    banda.append(h('span', { class: 'bk-banda__meta', style: { left: pos(r.t) * 100 + '%' } }));
    const aguja = h('span', { class: 'bk-banda__aguja' }); banda.append(aguja);
    const val = h('b', { text: 'sin medir' }), uni = h('small', { text: '' }), ang = r.id === 'ang' || /ngulo/.test(r.nombre) ? medidorAngulo(r) : null;
    const meta = esMin ? `máximo ${fmt(r.hi, r.dec)}` : `objetivo ${fmt(r.t, r.dec)}`;
    const el = h('div', { class: 'bk-resp__fila', role: 'group', 'aria-label': r.nombre }, h('span', { class: 'bk-resp__nom' }, r.corto, h('small', { text: meta })), h('div', { class: 'bk-fila', style: { flexWrap: 'nowrap' } }, ang && ang.el, h('div', { style: { flex: 1 } }, banda)), h('span', { class: 'bk-resp__val' }, val, uni));
    return { r, el, aguja, val, uni, ang, pos };
  });
  const lectura = h('p', { class: 'bk-resp__lectura', role: 'status', text: 'Muevan un ajuste y cierren el molde.' }), Dn = h('b', { text: '' }), Dp = h('span', { class: 'bk-resp__D' }, Dn, h('small', { text: 'deseabilidad compuesta' }));
  const el = h('div', { class: 'bk-resp' }, filas.map(f => f.el), h('div', { class: 'bk-resp__pie' }, lectura, Dp));
  const tono = d => d >= .8 ? 'ok' : d > 0 ? 'alerta' : 'mal';
  function leer(res) {
    const d = res.d, peor = d.indexOf(Math.min(...d.slice(1))) , iPeor = d.slice(1).indexOf(Math.min(...d.slice(1))) + 1, nomPeor = R[iPeor].corto.toLowerCase();
    if (d[0] <= 0) return `El gasket sigue despegado: ${fmt(res.y[0], R[0].dec)} ${R[0].unidad}. El molde no contiene la espuma.`;
    if (d[0] >= .8 && d[iPeor] <= 0) return `Arreglaron el gasket y perdieron el ${nomPeor}: quedó fuera de especificación.`;
    if (d[0] >= .8 && d[iPeor] < .35) return `Arreglaron el gasket y casi pierden el ${nomPeor}.`;
    if (d[0] >= .8) return 'El gasket pega y las otras tres aguantan. Es un compromiso, no un óptimo perfecto.';
    if (d[iPeor] <= 0) return `El gasket mejora, pero el ${nomPeor} quedó fuera de especificación.`;
    return 'El gasket mejora, todavía pasa de su meta.';
  }
  return { el, filas,
    poner(res, { viejo = false } = {}) {
      filas.forEach((f, i) => { f.el.dataset.tono = tono(res.d[i]); f.el.dataset.viejo = viejo ? 'si' : 'no'; f.aguja.style.setProperty('--p', f.pos(res.y[i])); f.val.textContent = fmt(res.y[i], f.r.dec); f.uni.textContent = f.r.unidad; f.ang?.poner(res.y[i]); });
      Dn.textContent = fmt(res.D, 2); lectura.textContent = viejo ? 'Cambió un ajuste. Cierren el molde para espumar otra puerta.' : leer(res); return leer(res);
    },
    limpiar(txt) { filas.forEach(f => { f.el.dataset.tono = ''; f.val.textContent = 'sin medir'; f.uni.textContent = ''; f.aguja.style.setProperty('--p', 0); }); Dn.textContent = ''; lectura.textContent = txt || 'Muevan un ajuste y cierren el molde.'; },
    viejo() { filas.forEach(f => { f.el.dataset.viejo = 'si'; }); lectura.textContent = 'Cambió un ajuste. Cierren el molde para espumar otra puerta.'; }
  };
}

export function crearBanco(ctx) {
  const { mundo, hud, cam, molde, modelo, guion, REG } = ctx, F = modelo.F, R = modelo.R;
  const ajustes = guion.maquinas.ajustes;                        // en el orden en que los contó el dueño
  const verbos = { platina: ['Quitar laina', 'Poner laina'], regleta: ['Quitar laina', 'Poner laina'], cercha: ['Sacar', 'Meter'], panza: ['Bajar', 'Subir'], gonogo: ['Cerrar', 'Abrir'], anchos: ['Apretar', 'Aflojar'] };
  let cosas = [], puntos = [], etiquetas = [], filasAj = {}, resp = null, sel = null, ocupado = false, btnCerrar = null, bajaOyente = null, activo = false, panelAj = null;

  function elegir(id, { enfocar = false } = {}) {
    sel = id; molde.resaltar(id);
    for (const [k, f] of Object.entries(filasAj)) f.el.dataset.sel = k === id ? 'si' : 'no';
    if (enfocar && filasAj[id]) filasAj[id].rango.focus();
  }
  function pintarValores() { for (const a of ajustes) { const i = modelo.idFactor(a.id), f = filasAj[a.id]; if (!f) continue; f.rango.value = molde.valores[i]; f.val.textContent = fmt(molde.valores[i], 2).replace(/[.,]00$/, ''); } }
  function quitarEtiquetas() { etiquetas.forEach(e => e.quitar()); etiquetas = []; if (activo && !puntos.length) ponerPuntos(); }
  function quitarPuntos() { puntos.forEach(p => p.quitar()); puntos = []; }
  function ponerPuntos() { ajustes.forEach((a, n) => puntos.push(hud.punto({ ancla: molde.anclas[a.id], n: n + 1, titulo: a.nombre, rotulo: true, estado: 'nuevo', al: () => elegir(a.id, { enfocar: true }), alEnfocar: () => elegir(a.id) }))); }
  function mover(id, v) {
    if (ocupado) return;
    const i = modelo.idFactor(id);
    if (molde.poner(i, v)) { if (molde.estado !== 'abierto') molde.abrir(); quitarEtiquetas(); resp?.viejo(); pintarValores(); ctx.sonido.tocar('tic', { vol: .4 }); pintarBoton(); }
  }
  function pintarBoton() { if (!btnCerrar) return; const cerrado = molde.estado !== 'abierto' && molde.espumada; btnCerrar.querySelector('.k-btn__txt').textContent = cerrado ? 'Abrir el molde' : 'Cerrar el molde y espumar'; }

  async function cerrar() {
    if (ocupado) return; ocupado = true; btnCerrar.disabled = true;
    try {
      if (molde.estado !== 'abierto' && molde.espumada) { quitarEtiquetas(); await molde.abrir(); pintarBoton(); return; }
      quitarEtiquetas(); quitarPuntos();
      const x = molde.codificado(), previo = modelo.evaluar(x), largo = ctx.largoPuerta();
      ctx.sonido.tocar('neumatico');
      const res = await molde.cerrar({ fraccion: Math.min(1, previo.y[0] / largo) });
      ctx.sonido.tocar(res.d[0] > 0 ? 'bien' : 'mal');
      const lectura = resp.poner(res);
      ctx.estado.puertas++; ctx.estado.ultima = { x, v: molde.valores.slice(), y: res.y, d: res.d, D: res.D }; ctx.guardar();
      const anc = [molde.anclas.gasket, molde.anclas.lado, molde.anclas.dique, molde.anclas.espesor], lados = ['der', 'izq', 'izq', 'der'];
      R.forEach((r, i) => etiquetas.push(hud.etiqueta({ ancla: anc[i], texto: fmt(res.y[i], r.dec) + ' ' + r.unidad, sub: r.corto, cifra: true, tono: res.d[i] >= .8 ? 'verde' : res.d[i] > 0 ? 'amarillo' : 'rojo', lado: lados[i], dist: 70 })));
      REG?.evento('medicion', { instrumento: 'Banco del molde', objetivo: F.map((f, i) => f.nombre + ' ' + molde.valores[i]).join(', '), valor: +res.y[0].toFixed(R[0].dec), unidad: R[0].unidad + ' despegado', sello: 'analyze' });
      REG?.evento('nota', { txt: 'Puerta ' + ctx.estado.puertas + ' del banco. ' + lectura });
      const eq = modelo.optimo; if (eq && x.every((v, i) => Math.abs(v - eq[i]) < .13)) { hud.aviso({ titulo: 'Es el óptimo que calculó el equipo', texto: 'Un compromiso: el sándwich queda pegado a su máximo.', tono: 'ok' }); ctx.estado.vistos.optimo = true; ctx.guardar(); }
      if (res.d[0] >= .8 && Math.min(...res.d.slice(1)) < .35) { ctx.estado.vistos.compromiso = true; ctx.guardar(); }
      pintarBoton();
    } finally { ocupado = false; btnCerrar.disabled = false; }
  }

  /* tomar una pieza con la mano: arrastre sobre el lienzo */
  const rayo = new THREE.Raycaster(), pt = new THREE.Vector2();
  let asas = null, arr = null;
  const tocar = ev => { const r = mundo.lienzo.getBoundingClientRect(); pt.set((ev.clientX - r.left) / r.width * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); rayo.setFromCamera(pt, mundo.camera);
    for (const [obj, id, eje, sentido] of asas) { if (rayo.intersectObject(obj, true).length) return { id, eje, sentido }; } return null; };
  function abajo(ev) { if (!activo || ocupado || ev.button !== 0) return; const t = tocar(ev); if (!t) return;
    ev.stopImmediatePropagation(); ev.preventDefault(); const i = modelo.idFactor(t.id); arr = { ...t, i, x: ev.clientX, y: ev.clientY, v0: molde.valores[i] }; elegir(t.id); cam.bloquear(true); mundo.lienzo.setPointerCapture?.(ev.pointerId); mundo.lienzo.style.cursor = 'grabbing'; }
  function mueve(ev) { if (!activo) return; if (!arr) { mundo.lienzo.style.cursor = !ocupado && tocar(ev) ? 'grab' : ''; return; }
    ev.stopImmediatePropagation(); const f = F[arr.i], px = arr.eje === 'y' ? -(ev.clientY - arr.y) : (ev.clientX - arr.x); mover(arr.id, arr.v0 + arr.sentido * px / 130 * (f.alto - f.bajo)); }
  function arriba(ev) { if (!arr) return; ev.stopImmediatePropagation(); arr = null; cam.bloquear(false); mundo.lienzo.style.cursor = ''; }

  function armarAjustes() {
    const lista = h('div', { class: 'bk-ajustes' });
    for (const a of ajustes) {
      const i = modelo.idFactor(a.id), f = F[i], paso = (f.alto - f.bajo) / 4, vb = verbos[a.id] || ['Menos', 'Más'];
      const val = h('b'), rango = h('input', { type: 'range', min: f.bajo, max: f.alto, step: paso, value: molde.valores[i], 'aria-label': `${a.nombre}, de ${f.bajo} a ${f.alto} ${f.unidad}` });
      rango.addEventListener('input', () => { elegir(a.id); mover(a.id, +rango.value); }); rango.addEventListener('focus', () => elegir(a.id));
      const el = h('div', { class: 'bk-aj', style: { '--bk-tinte': TINTE[a.id] } },
        h('div', { class: 'bk-aj__cab' }, h('button', { class: 'bk-aj__nom', type: 'button', onclick: () => elegir(a.id, { enfocar: true }) }, h('i'), a.nombre), h('span', { class: 'bk-aj__val' }, val, h('small', { text: ' ' + f.unidad }))),
        h('div', { class: 'bk-aj__ctl' }, h('button', { type: 'button', onclick: () => { elegir(a.id); mover(a.id, molde.valores[i] - paso); } }, vb[0]), rango, h('button', { type: 'button', onclick: () => { elegir(a.id); mover(a.id, molde.valores[i] + paso); } }, vb[1])),
        h('p', { class: 'bk-aj__como', text: a.donde_esta.dato + ' ' + a.como_se_ajusta.dato }));
      filasAj[a.id] = { el, rango, val }; lista.append(el);
    }
    return lista;
  }

  return {
    async entrar(o = {}) {
      activo = true; ctx.maquina.correr(true);
      resp = panelRespuestas(ctx);
      cosas.push(hud.panel({ zona: 'izq-abajo', sobre: 'Al cerrar el molde', titulo: 'Las cuatro respuestas', nodo: resp.el, acento: 'nivel' }));
      btnCerrar = boton({ texto: 'Cerrar el molde y espumar', tipo: 'prim', al: cerrar });
      const capas = interruptor({ etiqueta: 'Separar las capas', sub: 'Lámina, espuma, liner y gasket', valor: false, al: on => molde.capas(on) });
      const pie = h('div', { class: 'bk-fila', style: { marginTop: 'var(--e3)' } }, btnCerrar, boton({ texto: 'Terminar', tam: 'chico', al: () => { if (!ocupado) ctx.cerrarActividad(); } }),
        boton({ texto: 'Punto medio', tipo: 'plano', tam: 'chico', al: () => { if (ocupado) return; F.forEach((f, i) => molde.poner(i, (f.bajo + f.alto) / 2, { silencio: true })); molde.abrir(); quitarEtiquetas(); resp.viejo(); pintarValores(); pintarBoton(); } }));
      if (ctx.estado.vistos.optimoVisto || ctx.estado.decisiones.B09) pie.append(boton({ texto: 'Óptimo del equipo', tipo: 'plano', tam: 'chico', al: () => { if (ocupado || !modelo.optimo) return; modelo.optimo.forEach((x, i) => molde.poner(i, modelo.real(i, x), { silencio: true })); molde.abrir(); quitarEtiquetas(); resp.viejo(); pintarValores(); pintarBoton(); } }));
      panelAj = hud.panel({ zona: 'der-arriba', sobre: 'Banco de moldes', titulo: 'Los seis ajustes', nodo: h('div', {}, armarAjustes(), pie, h('div', { style: { marginTop: 'var(--e2)' } }, capas.el || capas), h('p', { class: 'bk-nota', style: { marginTop: 'var(--e2)' }, text: `También pueden tomar cada pieza con el ratón. El movimiento se dibuja ${EX} veces más grande. Las lecturas del banco salen del modelo del experimento: son una simulación del curso, no puertas medidas.` })) });
      cosas.push(panelAj);
      pintarValores(); pintarBoton();
      if (ctx.estado.ultima && molde.espumada) resp.poner(ctx.estado.ultima);
      ponerPuntos();
      asas = molde.asas();
      const L = mundo.lienzo; L.addEventListener('pointerdown', abajo, true); L.addEventListener('pointermove', mueve, true); L.addEventListener('pointerup', arriba, true); L.addEventListener('pointercancel', arriba, true);
      REG?.evento('etapa', { que: 'Banco de moldes', valor: 'Abrieron el molde en corte', clave: 'black:banco' });
      ctx.estado.vistos.molde = true; ctx.guardar();
    },
    salir() {
      activo = false; const L = mundo.lienzo; L.removeEventListener('pointerdown', abajo, true); L.removeEventListener('pointermove', mueve, true); L.removeEventListener('pointerup', arriba, true); L.removeEventListener('pointercancel', arriba, true); L.style.cursor = '';
      cosas.forEach(c => c.cerrar?.()); cosas = []; quitarEtiquetas(); quitarPuntos(); filasAj = {}; molde.resaltar(null); molde.capas(false);
    },
    cerrar, elegir, mover, get ocupado() { return ocupado; }
  };
}
