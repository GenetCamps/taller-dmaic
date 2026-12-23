/* La carpeta de formatos. Un solo libro con tres usos:
     mesa   la llena la mesa, a mano. Se guarda en su registro (DM_REG.carpeta) y viaja en la sesión. Nada se llena solo.
     ver    el facilitador lee la de una mesa y la compara con el ejemplo.
     guia   la carpeta guía del facilitador: cada hoja se va llenando sola mientras explica qué decir en cada parte.
   DM_CARPETA.abrir({ caso, id })                la de la mesa, a pantalla completa (portal)
   DM_CARPETA.montar(caja, { caso, id })         la de la mesa, dentro de otra vista (plantas, mitad y mitad). Regresa cómo desmontarla
   DM_CARPETA.ver({ caso, mesa, valores, id, abierto(id), abrirles(id) })   la lee el facilitador
   DM_CARPETA.guia({ caso, id })                 la carpeta guía
   Las hojas salen de datos/formatos.js. La guía y los ejemplos, de datos/carpeta_guia.js y privado/carpeta_ejemplos.json. */
(function () {
  'use strict';
  const F = window.DM_FORMATOS, NIV = { yellow: 'Yellow', green: 'Green', black: 'Black' }, SVG = 'http://www.w3.org/2000/svg';
  const base = new URL('../', document.currentScript.src).href;
  const reg = () => window.DM_REG, suena = (n, o) => { try { window.DM_SON?.toca(n, o); } catch (e) { /* sin sonido */ } };
  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('k-quieto') || new URLSearchParams(location.search).has('quieto');
  const espera = ms => new Promise(r => setTimeout(r, ms));

  function h(tag, a, ...hijos) {
    const el = /^(svg|path|line|rect|circle|g|text|polyline)$/.test(tag) ? document.createElementNS(SVG, tag) : document.createElement(tag);
    for (const [k, v] of Object.entries(a || {})) { if (v == null || v === false) continue; if (k === 'text') el.textContent = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v); }
    for (const c of hijos.flat(3)) if (c != null && c !== false) el.append(c);
    return el;
  }
  const lee = (o, p) => p.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
  function pon(o, p, v) { const ks = p.split('.'); let x = o; ks.forEach((k, i) => { if (i === ks.length - 1) x[k] = v; else x = x[k] ??= /^\d+$/.test(ks[i + 1]) ? [] : {}; }); }
  const num = t => { const m = String(t ?? '').replace(/(\d),(\d{3})\b/g, '$1$2').replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? +m[0] : NaN; };

  /* Todos los lugares donde se escribe en una hoja, en orden de lectura */
  function lugares(f, val) {
    const l = [];
    f.b.forEach((b, i) => {
      if (b.t === 'campos') b.f.forEach(x => l.push([i, x[0]]));
      else if (b.t === 'croquis') l.push([i, b.k]);
      else if (b.t === 'pez') { l.push([i, 'cab']); F.ramas.forEach(([k]) => { for (let j = 0; j < 4; j++) l.push([i, `${k}.${j}`]); }); }
      else if (b.t === 'porques') { l.push([i, b.k + '.c']); for (let j = 0; j < 5; j++) { l.push([i, `${b.k}.q.${j}.0`]); if (!b.sin) l.push([i, `${b.k}.q.${j}.1`]); } }
      else if (b.t === 'tabla') { const n = renglones(b, val), c = b.c.length - (b.fijas ? 1 : 0); for (let r = 0; r < n; r++) for (let j = 0; j < c; j++) l.push([i, `${b.k}.${r}.${j}`]); }
    });
    return l;
  }
  const renglones = (b, val) => (b.fijas ? b.fijas.length : Math.min(b.mas || b.n, Math.max(b.n, (val?.[b.k] || []).length)));
  const escritos = (f, val) => (val ? lugares(f, val).filter(([, p]) => String(lee(val, p) ?? '').trim()).length : 0);
  const estado = (f, x) => (!x || !escritos(f, x.v) ? 'blanco' : x.ok ? 'lista' : 'curso');
  const TXT = { blanco: 'En blanco', curso: 'Empezada', lista: 'Lista' };

  /* ───────────── la guía y los ejemplos ───────────── */
  let pGuia = null, pPriv = null;
  function guiaDatos() {
    return pGuia ||= new Promise(ok => { if (window.DM_CARPETA_GUIA) return ok(window.DM_CARPETA_GUIA); const s = document.createElement('script'); s.src = base + 'datos/carpeta_guia.js?v=1'; s.onload = () => ok(window.DM_CARPETA_GUIA); s.onerror = () => { pGuia = null; ok(null); }; document.head.append(s); });
  }
  function privados() {
    return pPriv ||= (async () => {
      let t = null; try { t = await window.DM_SYNC?.leerCaso?.('privado/carpeta_ejemplos.json'); } catch (e) { /* se intenta local */ }
      if (!t && !/github\.io$/.test(location.hostname)) try { const r = await fetch(base + 'privado/carpeta_ejemplos.json', { cache: 'no-store' }); if (r.ok) t = await r.text(); } catch (e) { /* sin archivo */ }
      try { return JSON.parse(t); } catch (e) { pPriv = null; return null; }
    })();
  }
  /* De quién es el ejemplo: del mismo caso o, si su proyecto no documentó esa hoja, el de Yellow para que se vea cómo se llena */
  async function ejemplo(caso, id) {
    const G = await guiaDatos(); if (caso === 'yellow') return { v: G?.yellow[id] || null, de: 'yellow' };
    const P = await privados(); if (P?.[caso]?.[id]) return { v: P[caso][id], de: caso };
    return { v: G?.yellow[id] || null, de: 'yellow', falta: !P ? 'llave' : 'hoja' };
  }

  /* ───────────── dibujar una hoja ───────────── */
  /* op: { val, editar(p, v), caso, mesa } sin editar, la hoja es de lectura */
  function hoja(f, op) {
    const val = op.val || {}, ed = op.editar, ligas = [];
    const celda = (p, ren = 1, rot = '') => {
      const v = lee(val, p) ?? '';
      if (!ed) return h('div', { class: 'cp-txt', 'data-p': p, style: `--r:${ren}` }, String(v));
      const t = h('textarea', { class: 'cp-in', rows: ren, 'data-p': p, 'aria-label': rot, maxlength: 900, spellcheck: 'false' }); t.value = v;
      const crece = () => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
      t.addEventListener('input', () => { crece(); ed(p, t.value); ligas.forEach(x => x()); }); requestAnimationFrame(() => t.isConnected && crece()); t.crece = crece; return t;
    };
    const B = {
      campos: b => h('div', { class: 'cp-campos' + (b.a3 ? ' cp-campos--a3' : ''), style: `--c:${b.col || 1}` }, b.f.map(([k, rot, ay, an, ren]) => h('label', { class: 'cp-campo', style: `--a:${an || 1}` }, h('b', { text: rot }), ay && h('small', { text: ay }), celda(k, ren || 1, rot)))),
      tabla(b) {
        const cuerpo = h('tbody'), pinta = () => {
          const n = renglones(b, val); cuerpo.replaceChildren(...Array.from({ length: n }, (_, r) => h('tr', null, b.c.map(([, rot], j) => {
            if (b.fijas) { if (!j) return h('th', { scope: 'row', text: b.fijas[r] }); return h('td', { 'data-r': rot }, celda(`${b.k}.${r}.${j - 1}`, 1, `${b.fijas[r]}, ${rot}`)); }
            return h('td', { 'data-r': rot }, celda(`${b.k}.${r}.${j}`, 1, `${rot}, renglón ${r + 1}`));
          }))));
        }; pinta();
        const tot = b.c.reduce((a, c) => a + c[2], 0), mas = ed && !b.fijas && h('button', { type: 'button', class: 'cp-mas', text: 'Agregar renglón', onclick() { const n = renglones(b, val); if (n >= (b.mas || b.n)) return; const l = val[b.k] ??= []; while (l.length < n + 1) l.push([]); pinta(); mas.hidden = n + 1 >= (b.mas || b.n); cuerpo.lastChild.querySelector('textarea')?.focus(); } });
        if (mas) mas.hidden = renglones(b, val) >= (b.mas || b.n);
        return [h('table', { class: 'cp-tabla' + (b.c.length > 7 ? ' cp-tabla--densa' : '') }, h('colgroup', null, b.c.map(c => h('col', { style: `width:${(100 * c[2] / tot).toFixed(1)}%` }))), h('thead', null, h('tr', null, b.c.map(c => h('th', { scope: 'col', text: c[1] })))), cuerpo), mas];
      },
      pez: () => h('div', { class: 'cp-pez' },
        h('svg', { class: 'cp-pez__h', viewBox: '0 0 1000 400', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, h('path', { pathLength: 1, d: 'M0 200H1000' }), [0, 1, 2].map(i => [h('path', { pathLength: 1, d: `M${230 + i * 333} 8L${318 + i * 333} 200` }), h('path', { pathLength: 1, d: `M${230 + i * 333} 392L${318 + i * 333} 200` })])),
        F.ramas.map(([k, n], i) => h('div', { class: 'cp-rama', style: `grid-area:${i < 3 ? 1 : 2}/${i % 3 + 1}`, 'data-lado': i < 3 ? 'a' : 'b' }, h('b', { text: n }), [0, 1, 2, 3].map(j => celda(`${k}.${j}`, 1, `${n}, causa ${j + 1}`)))),
        h('div', { class: 'cp-cabeza' }, h('b', { text: 'El fenómeno' }), celda('cab', 3, 'El fenómeno'))),
      porques: b => h('div', { class: 'cp-porques' + (b.sin ? ' cp-porques--sin' : '') }, h('div', { class: 'cp-pq cp-pq--c' }, h('b', { text: 'Causa directa' }), celda(b.k + '.c', 1, 'Causa directa')),
        [0, 1, 2, 3, 4].map(j => h('div', { class: 'cp-pq', style: `--j:${j}` }, h('b', { text: j < 4 ? `Por qué ${j + 1}` : 'Por qué 5, la raíz' }), celda(`${b.k}.q.${j}.0`, 1, `Por qué ${j + 1}`), !b.sin && h('label', null, h('small', { text: 'Evidencia' }), celda(`${b.k}.q.${j}.1`, 1, `Evidencia del por qué ${j + 1}`))))),
      croquis: b => croquis(lee(val, b.k) || '', b.a, ed && (v => ed(b.k, v))),
      barras: b => { const c = h('div', { class: 'cp-graf' }), t = f.b.find(x => x.k === b.de), pinta = () => c.replaceChildren(barras(val[b.de] || [], t)); ligas.push(pinta); pinta(); c.pinta = pinta; return c; },
      linea: b => { const c = h('div', { class: 'cp-graf' }), t = f.b.find(x => x.k === b.de), pinta = () => c.replaceChildren(linea(val[b.de] || [], t, num(val[b.meta]))); ligas.push(pinta); pinta(); c.pinta = pinta; return c; },
      texto: b => h('p', { text: b.x })
    };
    const el = h('article', { class: 'cp-form', 'data-f': f.id },
      h('header', { class: 'cp-form__cab' }, h('div', null, h('h3', { text: f.n }), h('p', { text: f.q })), h('dl', null, op.mesa && [h('dt', { text: 'Equipo' }), h('dd', { text: op.mesa })], h('dt', { text: 'Fase' }), h('dd', { text: F.fases.find(x => x[0] === f.f)[1] }))),
      f.b.map((b, i) => h('section', { class: 'cp-b cp-b--' + b.t, 'data-b': i, 'data-m': b.m }, b.s && h('h4', { text: b.s }), B[b.t](b))));
    el.crece = () => el.querySelectorAll('textarea').forEach(t => t.crece?.());
    el.ligas = () => ligas.forEach(x => x());
    return el;
  }

  /* Dibujan sus números, en el orden en que los escribieron */
  function barras(fs, t) {
    const iv = t.c.findIndex(c => c[0] === 'v'), ia = t.c.findIndex(c => c[0] === 'a'), L = fs.map(r => ({ n: r?.[0] || '', v: num(r?.[iv]), a: num(r?.[ia]) })).filter(x => x.v > 0);
    if (!L.length) return h('p', { class: 'cp-vacio', text: 'La gráfica se dibuja con los números que escriban, en el orden en que los pongan.' });
    const W = 460, H = 230, y0 = 176, m = Math.max(...L.map(x => x.v)), w = (W - 56) / L.length, y = v => y0 - v / m * 142, s = h('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Barras: ' + L.map(x => `${x.n} ${x.v}`).join(', ') });
    s.append(h('line', { x1: 8, x2: W - 40, y1: y0, y2: y0, class: 'cp-eje' }));
    L.forEach((x, i) => { const bx = 10 + i * w, c = corta(x.n, Math.max(6, Math.floor(w / 6.6))); s.append(h('rect', { x: bx + 3, y: y(x.v), width: Math.max(4, w - 6), height: y0 - y(x.v), class: 'cp-bar', style: `--i:${i}` }), h('text', { x: bx + w / 2, y: y(x.v) - 5, class: 'cp-gv', text: String(x.v) }), ...c.map((q, k) => h('text', { x: bx + w / 2, y: y0 + 15 + k * 13, class: 'cp-gl', text: q }))); });
    const P = L.map((x, i) => (x.a >= 0 ? [10 + i * w + w / 2, y0 - Math.min(100, x.a) / 100 * 142] : null)).filter(Boolean);
    if (P.length > 1) s.append(h('path', { d: 'M' + P.map(p => p.join(' ')).join('L'), class: 'cp-lin', pathLength: 1 }), ...P.map(p => h('circle', { cx: p[0], cy: p[1], r: 3, class: 'cp-pto' })), h('text', { x: W - 36, y: P.at(-1)[1] + 4, class: 'cp-gl', 'text-anchor': 'start', style: 'text-anchor:start', text: '100%' }));
    return s;
  }
  function corta(t, n) { const o = ['']; for (const w of String(t).split(/\s+/)) { if ((o.at(-1) + ' ' + w).trim().length <= n || !o.at(-1)) o[o.length - 1] = (o.at(-1) + ' ' + w).trim(); else o.push(w); } return o.slice(0, 3).map(x => (x.length > n + 2 ? x.slice(0, n) + '.' : x)); }
  function linea(fs, t, meta) {
    const iv = t.c.findIndex(c => c[0] === 'v'), L = fs.map((r, i) => ({ n: r?.[0] || String(i + 1), v: num(r?.[iv]) })).filter(x => !Number.isNaN(x.v));
    if (L.length < 2) return h('p', { class: 'cp-vacio', text: 'Con dos valores o más se dibuja la línea, y la meta si ya la escribieron.' });
    const W = 460, H = 230, m = Math.max(...L.map(x => x.v), meta || 0) * 1.15, x = i => 34 + i * (W - 60) / (L.length - 1), y = v => 190 - v / m * 165, s = h('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Línea en el tiempo: ' + L.map(p => `${p.n} ${p.v}`).join(', ') });
    s.append(h('line', { x1: 24, x2: W - 14, y1: 190, y2: 190, class: 'cp-eje' }));
    if (meta > 0) s.append(h('line', { x1: 24, x2: W - 14, y1: y(meta), y2: y(meta), class: 'cp-meta' }), h('text', { x: 24, y: y(meta) - 6, class: 'cp-gl', style: 'text-anchor:start', text: 'Meta ' + meta }));
    s.append(h('path', { d: 'M' + L.map((p, i) => `${x(i)} ${y(p.v)}`).join('L'), class: 'cp-lin', pathLength: 1 }), ...L.flatMap((p, i) => [h('circle', { cx: x(i), cy: y(p.v), r: 4.5, class: 'cp-pto' + (meta > 0 && p.v > meta ? ' cp-pto--mal' : '') }), h('text', { x: x(i), y: y(p.v) - 10, class: 'cp-gv', text: String(p.v) }), h('text', { x: x(i), y: 208, class: 'cp-gl', text: corta(p.n, 10)[0] })]));
    return s;
  }

  /* Dibujo a mano. Se guarda como trazos cortos: «a» tinta, «r» rojo, y sus puntos en una hoja de 400 por 240 */
  function croquis(txt, ayuda, al) {
    let T = txt ? txt.split(';').filter(Boolean) : [], color = 'a', vivo = null;
    const s = h('svg', { class: 'cp-dib', viewBox: '0 0 400 240', role: 'img', 'aria-label': 'Croquis' }), vac = h('p', { class: 'cp-dib__v', text: ayuda });
    const d = t => { const n = t.slice(1).split(',').map(Number), p = []; for (let i = 0; i + 1 < n.length; i += 2) p.push(n[i] + ' ' + n[i + 1]); return 'M' + p.join('L') + (p.length === 1 ? 'l.1 0' : ''); };
    const pinta = () => { s.replaceChildren(...T.map((t, i) => h('path', { d: d(t), pathLength: 1, class: t[0] === 'r' ? 'cp-tr cp-tr--r' : 'cp-tr', style: `--i:${i}` }))); vac.hidden = !!T.length; };
    pinta(); const caja = h('div', { class: 'cp-croq' }, s, vac); if (!al) return caja;
    const pt = e => { const r = s.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 400), Math.round((e.clientY - r.top) / r.height * 240)]; };
    const guarda = () => al(T.join(';'));
    s.addEventListener('pointerdown', e => { if (T.join(';').length > 9000) return; e.preventDefault(); s.setPointerCapture(e.pointerId); vivo = pt(e); T.push(color + vivo.join(',')); pinta(); });
    s.addEventListener('pointermove', e => { if (!vivo) return; const p = pt(e); if (Math.hypot(p[0] - vivo[0], p[1] - vivo[1]) < 4) return; vivo = p; T[T.length - 1] += ',' + p.join(','); s.lastChild.setAttribute('d', d(T.at(-1))); });
    for (const n of ['pointerup', 'pointercancel']) s.addEventListener(n, () => { if (vivo) { vivo = null; guarda(); } });
    const lap = [['a', 'Tinta'], ['r', 'Rojo']].map(([c, n]) => h('button', { type: 'button', 'aria-pressed': String(c === color), 'data-c': c, text: n, onclick() { color = c; lap.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === c))); } }));
    caja.append(h('div', { class: 'cp-croq__h' }, lap, h('button', { type: 'button', text: 'Deshacer', onclick() { T.pop(); pinta(); guarda(); } }), h('button', { type: 'button', text: 'Borrar', onclick() { T = []; pinta(); guarda(); } }))); return caja;
  }

  /* ───────────── el libro ───────────── */
  function libro({ modo, caso, id, mesa, fuente, cabeza, alCerrar, dentro }) {
    let fase, f, vivo = 0, ver = 'suya', proy = false, tocando = null; const vistas = new Set();
    const hojas = () => F.de(caso), una = i => hojas().find(x => x.id === i) || hojas()[0];
    const forro = h('aside', { class: 'cp-forro' }), papel = h('div', { class: 'cp-papel', tabindex: -1 }), seps = h('nav', { class: 'cp-seps', 'aria-label': 'Separadores' }), pie = h('div', { class: 'cp-pie' }), pag = h('div', { class: 'cp-pag' }, papel, pie);
    const cab = h('header', { class: 'cp-cab' }), tapa = h('div', { class: 'cp-tapa', 'aria-hidden': 'true' }, h('div', { class: 'cp-tapa__f' }, h('i'), h('b', { text: modo === 'guia' ? 'Carpeta guía' : 'Carpeta de formatos' }), h('span', { text: modo === 'guia' ? 'Facilitador' : mesa })), h('div', { class: 'cp-tapa__d' }));
    const el = h('div', { class: `cp cp--${modo} ${dentro ? 'cp--dentro' : 'cp--fuera fac-n'}`, 'data-nivel': caso, ...(dentro ? {} : { role: 'dialog', 'aria-modal': 'true', 'aria-label': modo === 'guia' ? 'Carpeta guía' : 'Carpeta de formatos' }) }, cab,
      h('div', { class: 'cp-libro' }, h('div', { class: 'cp-lomo', 'aria-hidden': 'true' }), forro, h('div', { class: 'cp-anillos', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), pag, seps, tapa));

    const bot = (texto, al, x = {}) => h('button', { type: 'button', class: 'cp-bot', text: texto, onclick: al, ...x });
    function pintaCab() {
      el.dataset.nivel = caso;
      cab.replaceChildren(h('h2', { text: modo === 'guia' ? 'Carpeta guía' : modo === 'ver' ? 'La carpeta de ' + mesa : 'Nuestra carpeta' }),
        fuente.niveles?.().length > 1 ? h('div', { class: 'cp-niv', role: 'group', 'aria-label': 'Nivel' }, fuente.niveles().map(n => h('button', { type: 'button', 'data-n': n, 'aria-pressed': String(n === caso), text: NIV[n], onclick() { if (n === caso) return; caso = n; const s = una(f?.id); fase = s.f; pintaCab(); ir(s.id); } }))) : h('span', { class: 'cp-niv1', text: NIV[caso] }),
        h('div', { class: 'cp-cab__acc' }, cabeza?.(api), bot('Imprimir esta hoja', () => imprimir([f.id])), modo === 'mesa' && bot('Imprimir la carpeta', () => imprimir(hojas().map(x => x.id))),
          modo === 'guia' && bot(proy ? 'Mostrar mi guía' : 'Proyectar la hoja', () => { proy = !proy; el.toggleAttribute('data-proy', proy); pintaCab(); }, { 'aria-pressed': String(proy), title: 'Esconde lo que solo es para ti y deja la hoja en grande' }),
          !dentro && bot('Cerrar', () => cerrar(), { class: 'cp-bot cp-bot--x' })));
    }
    function pintaSeps() {
      seps.replaceChildren(...F.fases.filter(([k]) => hojas().some(x => x.f === k)).map(([k, n]) => h('button', { type: 'button', 'data-f': k, 'aria-current': String(k === fase), onclick() { if (k === fase && modo !== 'guia') return; fase = k; ir(hojas().find(x => x.f === k).id); } }, h('span', { text: n }))));
    }
    const lista = () => h('ul', { class: 'cp-lista' }, hojas().filter(x => x.f === fase).map(x => { const e = modo === 'guia' ? (vistas.has(caso + x.id) ? 'vista' : '') : estado(x, fuente.lee(caso, x.id)); return h('li', null, h('button', { type: 'button', 'aria-current': String(x.id === f.id), 'data-e': e, onclick: () => ir(x.id) }, h('b', { text: x.n }), h('small', { text: modo === 'guia' ? x.q : TXT[e] }))); }));

    async function pintaForro() {
      const n = F.fases.find(x => x[0] === fase)[1], ps = modo === 'mesa' ? reg()?.delFac?.().pistas.filter(p => p.caso === caso) || [] : [];
      if (modo !== 'guia') { forro.replaceChildren(h('h3', { text: n }), lista(), ps.length ? h('div', { class: 'cp-pistas' }, h('h4', { text: 'Pistas de su facilitador' }), h('ul', null, ps.slice(-4).reverse().map(p => h('li', { text: p.txt })))) : '', modo === 'mesa' ? h('p', { class: 'cp-nota', text: 'Aquí nada se llena solo. Lo que encuentren en la planta lo escriben ustedes, donde crean que va.' }) : fuente.pieForro?.(f, api) || ''); return; }
      const G = (await guiaDatos())?.guia[f.id]; if (!G) return;
      const pasos = h('ol', { class: 'cp-pasos' }, f.b.map((b, i) => h('li', { 'data-b': i }, h('button', { type: 'button', onclick: () => tocar(i, true) }, h('b', { text: b.s || (b.de ? 'La gráfica' : 'Los datos de arriba') }), h('p', { text: G.b[i] })))));
      forro.replaceChildren(h('label', { class: 'cp-sel' }, h('span', { text: n }), h('select', { onchange: e => ir(e.target.value) }, hojas().filter(x => x.f === fase).map(x => h('option', { value: x.id, selected: x.id === f.id, text: x.n })))),
        pasos, h('div', { class: 'cp-tarj' }, h('h4', { text: 'Pregúntales' }), h('p', { class: 'cp-preg', text: G.p })),
        h('div', { class: 'cp-tarj' }, h('h4', { text: 'Antes de sellar, revisa' }), h('ul', null, G.v.map(x => h('li', { text: x })))),
        h('div', { class: 'cp-tarj cp-tarj--ojo' }, h('h4', { text: 'El error típico' }), h('p', { text: G.e })),
        window.DM_TAB && h('button', { type: 'button', class: 'cp-liga', text: 'Abrir su ficha completa', onclick() { const b = h('button', { 'data-h': f.h }); cerrar(true); window.DM_TAB.hacer?.('herramientas', b); } }));
    }

    /* Lo que va en la página: su hoja, la de la mesa o el ejemplo */
    async function contenido() {
      const x = fuente.lee?.(caso, f.id);
      if (modo === 'guia') { const e = await ejemplo(caso, f.id), nota = e.falta && h('p', { class: 'cp-de', text: e.falta === 'llave' ? `El ejemplo de ${NIV[caso]} lleva datos reales y se lee con la llave de tu sesión. Mientras, este es el de Yellow.` : `El proyecto de ${NIV[caso]} no documentó esta hoja. Este ejemplo es del caso Yellow, para que veas cómo se llena.` }); const n = hoja(f, { val: e.v || {} }); n.classList.add('cp-form--mano'); return [nota, n]; }
      if (ver === 'ejemplo') { const e = await ejemplo(caso, f.id), n = hoja(f, { val: e.v || {} }); n.classList.add('cp-form--mano'); return [h('p', { class: 'cp-de', text: e.de === caso ? 'Ejemplo resuelto. No es la única respuesta buena: comparen qué dice el suyo que este no dice.' : 'Este ejemplo es del caso Yellow. Sirve para ver cómo se llena, no qué se responde.' }), n]; }
      if (modo === 'ver') return [hoja(f, { val: x?.v || {}, mesa })];
      const val = JSON.parse(JSON.stringify(x?.v || {})); let t = null; const cual = f.id, c = caso;
      const guarda = () => { if (!t) return; clearTimeout(t); t = null; const ok = fuente.guarda(c, cual, { v: val, ok: fuente.lee(c, cual)?.ok || false }); marca(ok ? 'Guardado' : 'No se pudo guardar. La carpeta ya está muy llena: borren lo que no usen.', !ok); };
      pendiente = guarda;
      return [hoja(f, { val, mesa, editar(p, v) { pon(val, p, v); clearTimeout(t); t = setTimeout(() => { guarda(); pintaLista(); }, 600); marca('Escribiendo'); } })];
    }
    let pendiente = null, marcaEl = h('span', { class: 'cp-marca', role: 'status' });
    const marca = (t, mal) => { marcaEl.textContent = t; marcaEl.toggleAttribute('data-mal', !!mal); };
    const pintaLista = () => { const l = forro.querySelector('.cp-lista'); if (l) l.replaceWith(lista()); };

    function pintaPie() {
      const x = fuente.lee?.(caso, f.id), L = hojas(), i = L.indexOf(f), ab = fuente.abierto?.(caso, f.id);
      const nav = [bot('Anterior', () => ir(L[i - 1].id), { disabled: !i }), bot('Siguiente', () => ir(L[i + 1].id), { disabled: i === L.length - 1 })];
      if (modo === 'guia') { pie.replaceChildren(nav[0], h('div', { class: 'cp-toca' }, bot('Verla llenarse', () => tocar(0), { class: 'cp-bot cp-bot--prim' }), bot('Ver completa', () => { completa(); papel.scrollTop = 0; }), bot('En blanco', () => enBlanco())), nav[1]); return; }
      const comp = (modo === 'ver' || ab) && h('div', { class: 'cp-niv', role: 'group', 'aria-label': 'Qué ver' }, [['suya', modo === 'ver' ? 'Su hoja' : 'Nuestra hoja'], ['ejemplo', 'El ejemplo']].map(([k, n]) => h('button', { type: 'button', 'aria-pressed': String(ver === k), text: n, onclick() { if (ver === k) return; ver = k; pasa(0); } })));
      const listo = modo === 'mesa' && ver === 'suya' && h('button', { type: 'button', class: 'cp-listo', 'aria-pressed': String(!!x?.ok), onclick() { pendiente?.(); const y = fuente.lee(caso, f.id); if (!y || !escritos(f, y.v)) { marca('Todavía está en blanco', true); return; } fuente.guarda(caso, f.id, { v: y.v, ok: !y.ok }); if (!y.ok) suena('sello', { vol: .5 }); pintaPie(); pintaLista(); } }, x?.ok ? 'Lista. Volver a trabajarla' : 'La damos por lista');
      pie.replaceChildren(nav[0], h('div', { class: 'cp-toca' }, comp, listo, modo === 'ver' && fuente.pieHoja?.(f, api), marcaEl), nav[1]);
    }

    /* Pasar la hoja: la de antes se voltea sobre los anillos y abajo ya está la nueva */
    async function pasa(dir) {
      parar(); pendiente?.(); pendiente = null; const n = ++vivo, nodo = await contenido(); if (n !== vivo) return;
      const vieja = dir && papel.childElementCount && !quieto() ? papel.cloneNode(true) : null, y = papel.scrollTop;
      papel.replaceChildren(...nodo.filter(Boolean)); papel.scrollTop = 0; marca(''); papel.querySelector('.cp-form')?.crece(); papel.classList.toggle('cp-papel--ej', ver === 'ejemplo');
      if (vieja) { vieja.className = 'cp-papel cp-vuela'; vieja.inert = true; vieja.removeAttribute('tabindex'); vieja.setAttribute('aria-hidden', 'true'); pag.append(vieja); vieja.scrollTop = y; suena('hoja', { vol: .7 }); const a = vieja.animate(dir > 0 ? [{ transform: 'rotateY(0)' }, { transform: 'rotateY(-96deg)' }] : [{ transform: 'none', opacity: 1 }, { transform: 'translateX(60px) rotate(1.4deg)', opacity: 0 }], { duration: dir > 0 ? 520 : 300, easing: 'cubic-bezier(.45,.05,.6,.95)', fill: 'forwards' }); a.finished.finally(() => vieja.remove()); }
      if (modo === 'guia') { if (vistas.has(caso + f.id) || quieto()) completa(); else { enBlanco(); setTimeout(() => n === vivo && tocar(0), dir ? 420 : 900); } }
      pintaPie();
    }
    function ir(i, sin) {
      const antes = f ? hojas().indexOf(f) : -1; f = una(i); fase = f.f; ver = 'suya'; pintaSeps(); pintaForro(); const p = pasa(sin ? 0 : hojas().indexOf(f) >= antes ? 1 : -1); fuente.alIr?.(caso, f.id); return p;
    }

    /* ── la guía se llena sola ── */
    const form = () => papel.querySelector('.cp-form');
    function parar() { if (tocando) { tocando.alto = true; tocando = null; } el.removeAttribute('data-toca'); }
    function marcaPaso(i) { forro.querySelectorAll('.cp-pasos li').forEach(l => l.toggleAttribute('data-on', +l.dataset.b === i)); form()?.querySelectorAll('.cp-b').forEach(b => b.toggleAttribute('data-on', +b.dataset.b === i)); el.toggleAttribute('data-toca', i >= 0); if (i >= 0) { const o = { block: 'nearest', behavior: quieto() ? 'auto' : 'smooth' }; forro.querySelector(`.cp-pasos li[data-b="${i}"]`)?.scrollIntoView(o); form()?.querySelector(`[data-b="${i}"]`)?.scrollIntoView({ ...o, block: 'center' }); } }
    const textos = b => [...b.querySelectorAll('.cp-txt')];
    const guardaTxt = () => form()?.querySelectorAll('.cp-txt').forEach(t => { t.dataset.t ??= t.textContent; if (!t.style.minHeight && t.dataset.t) t.style.minHeight = t.offsetHeight + 'px'; });
    function enBlanco(desde = 0) { parar(); guardaTxt(); form()?.querySelectorAll('.cp-b').forEach(b => { if (+b.dataset.b < desde) { muestra(b); return; } b.dataset.v = ''; textos(b).forEach(t => { t.textContent = ''; }); }); marcaPaso(-1); }
    const muestra = b => { delete b.dataset.v; b.querySelectorAll('.cp-txt').forEach(t => { if (t.dataset.t != null) t.textContent = t.dataset.t; }); };
    function completa() { parar(); form()?.querySelectorAll('.cp-b').forEach(muestra); marcaPaso(-1); vistas.add(caso + f.id); }
    async function tocar(i, solo) {
      const F0 = form(); if (!F0) return; if (solo) { completa(); } else enBlanco(i); const yo = tocando = { alto: false }; if (quieto()) { completa(); marcaPaso(i); return; }
      const bs = [...F0.querySelectorAll('.cp-b')];
      for (let k = i; k < bs.length; k++) {
        const b = bs[k]; marcaPaso(k); guardaTxt(); b.dataset.v = ''; textos(b).forEach(t => { t.textContent = ''; }); await espera(solo ? 160 : 420); if (yo.alto) return; delete b.dataset.v; b.dataset.dibuja = ''; const T = textos(b).filter(t => t.dataset.t), letras = T.reduce((a, t) => a + t.dataset.t.length, 0), paso = Math.max(1, Math.round(letras / 190));
        for (const t of T) { const s = t.dataset.t; suena('tic', { vol: .22 }); t.dataset.pluma = ''; for (let c = 0; c < s.length; c += paso) { t.textContent = s.slice(0, c + paso); await espera(14); if (yo.alto) { delete t.dataset.pluma; return; } } t.textContent = s; delete t.dataset.pluma; await espera(50); if (yo.alto) return; }
        await espera(solo ? 300 : 700 + Math.min(1500, 16 * (forro.querySelector(`.cp-pasos li[data-b="${k}"] p`)?.textContent.length || 0))); delete b.dataset.dibuja; if (yo.alto) return; if (solo) break;
      }
      if (yo.alto) return; tocando = null; vistas.add(caso + f.id); if (!solo) { marcaPaso(-1); suena('bien', { vol: .4 }); }
    }
    if (modo === 'guia') papel.addEventListener('click', () => { if (tocando) completa(); });

    function imprimir(ids) {
      pendiente?.(); document.querySelector('.cp-print')?.remove(); const caja = h('div', { class: 'cp-print fac-n' }); document.body.append(caja);
      (async () => {
        for (const i of ids) { const x = una(i), v = modo === 'guia' || ver === 'ejemplo' ? (await ejemplo(caso, i)).v : fuente.lee(caso, i)?.v, n = hoja(x, { val: v || {}, mesa: modo === 'guia' ? '' : mesa }); if (modo === 'guia') n.classList.add('cp-form--mano'); caja.append(h('div', { class: 'cp-print__p' }, n)); }
        caja.classList.add('cp-print--mide'); caja.querySelectorAll('.cp-form').forEach(n => { const z = Math.min(1, 700 / n.offsetHeight); if (z < 1) { n.style.zoom = Math.max(.62, z); } }); caja.classList.remove('cp-print--mide');
        document.body.classList.add('cp-imprime'); const pag = h('style', { text: '@media print { @page { size: letter landscape !important; margin: 9mm !important; } }' }); document.body.append(pag); const fin = () => { document.body.classList.remove('cp-imprime'); caja.remove(); pag.remove(); }; addEventListener('afterprint', fin, { once: true }); await document.fonts?.ready; if (!api.sinDialogo) window.print();
      })();
    }

    const tecla = e => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); if (proy) { proy = false; el.removeAttribute('data-proy'); pintaCab(); } else cerrar(); return; }
      if (e.key === 'Tab') { const l = [...el.querySelectorAll('button, textarea, select, a[href]')].filter(x => !x.disabled && x.getClientRects().length); if (!l.length) return; if (e.shiftKey && document.activeElement === l[0]) { e.preventDefault(); l.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === l.at(-1)) { e.preventDefault(); l[0].focus(); } }
      e.stopPropagation();
    };
    const previo = document.activeElement;
    function cerrar(ya) { parar(); pendiente?.(); if (dentro) return; removeEventListener('beforeunload', antesDeIrse); const fin = () => { el.remove(); document.documentElement.classList.remove('cp-abierta'); alCerrar?.(); if (!ya) previo?.focus?.({ preventScroll: true }); }; if (ya || quieto()) return fin(); suena('hoja', { vol: .4 }); el.dataset.sale = ''; setTimeout(fin, 260); }
    const antesDeIrse = () => pendiente?.();
    const api = { el, ir, cerrar, pie: pintaPie, forro: pintaForro, imprimir, tocar, completa, get id() { return f?.id; }, get caso() { return caso; }, sinDialogo: false, desmonta() { parar(); pendiente?.(); removeEventListener('beforeunload', antesDeIrse); baja?.(); } };
    const baja = modo === 'mesa' ? reg()?.alCambiar?.(e => { if (e.motivo === 'fac') { pintaForro(); pintaPie(); } }) : null;
    addEventListener('beforeunload', antesDeIrse);
    pintaCab(); f = null; ir(id || hojas()[0].id, true);
    if (!dentro) { el.addEventListener('keydown', tecla); document.documentElement.classList.add('cp-abierta'); document.body.append(el); papel.focus({ preventScroll: true }); if (!quieto()) { el.dataset.abre = ''; suena('hoja', { vol: .8 }); setTimeout(() => el.removeAttribute('data-abre'), 1250); } }
    return api;
  }

  /* ───────────── los tres usos ───────────── */
  const ULT = 'dm_carpeta_ult', ultima = c => { try { return JSON.parse(localStorage.getItem(ULT))?.[c]; } catch (e) { return null; } }, apunta = (c, i) => { try { const o = JSON.parse(localStorage.getItem(ULT)) || {}; o[c] = i; localStorage.setItem(ULT, JSON.stringify(o)); } catch (e) { /* sin espacio */ } };
  const deMesa = niveles => ({ niveles: () => niveles || [], lee: (c, i) => reg()?.carpeta(c)[i] || null, guarda: (c, i, x) => reg()?.carpeta(c, i, x) !== false, abierto: (c, i) => !!reg()?.delFac().ejemplos[c + '.' + i], alIr: apunta });
  const nombre = () => reg()?.mesa().nombre || 'Mesa';
  const abrir = ({ caso = 'yellow', id, niveles } = {}) => libro({ modo: 'mesa', caso, id: id || ultima(caso), mesa: nombre(), fuente: deMesa(niveles) });
  function montar(caja, { caso, id } = {}) { const L = libro({ modo: 'mesa', caso, id: id || ultima(caso), mesa: nombre(), fuente: deMesa(), dentro: true }); caja.append(L.el); requestAnimationFrame(() => L.el.querySelector('.cp-form')?.crece()); return () => L.desmonta(); }
  const guia = ({ caso = 'yellow', id } = {}) => libro({ modo: 'guia', caso, id, mesa: '', fuente: { niveles: () => Object.keys(NIV) } });
  function verMesa(o) {
    return libro({ modo: 'ver', caso: o.caso, id: o.id || F.de(o.caso).find(f => escritos(f, o.valores?.[f.id]?.v))?.id, mesa: o.mesa, fuente: {
      lee: (c, i) => o.valores?.[i] || null, pieForro: (f, api) => o.pieForro?.(f, api),
      pieHoja: (f, api) => { const si = o.abierto(f.id), fa = !si && o.falta?.(f.id), t0 = 'Abrirles el ejemplo'; let seguro = !fa; const b = h('button', { type: 'button', class: 'cp-bot', disabled: si, title: 'Le aparece en su carpeta, junto a su hoja, para comparar', text: si ? 'Ya tienen el ejemplo' : t0, onclick() { if (!seguro) { seguro = true; b.textContent = `Aún no sellan ${fa}. ¿Abrirlo ya?`; return; } b.disabled = true; b.textContent = 'Abriendo'; o.abrirles(f.id).then(() => api.pie(), () => { b.disabled = false; b.textContent = t0; }); } }); return b; } } });
  }
  const resumen = (caso, valores) => F.de(caso).map(f => ({ id: f.id, n: f.n, c: f.c, s: f.s, e: estado(f, valores?.[f.id]) }));

  /* Una pista del facilitador: se queda a la vista hasta que la leen */
  function pista(p) {
    document.querySelector('.cp-pista')?.remove(); suena('aviso');
    const n = h('div', { class: 'cp-pista', role: 'alertdialog', 'aria-label': 'Pista del facilitador' }, h('b', { text: 'Una pista de su facilitador' }), h('p', { text: p.txt }), h('button', { type: 'button', class: 'cp-bot', text: 'Leída', onclick: () => n.remove() })); document.body.append(n);
  }
  addEventListener('DOMContentLoaded', () => reg()?.alCambiar?.(e => { if (e.motivo === 'fac' && e.pista) pista(e.pista); }));
  window.DM_CARPETA = { abrir, montar, guia, ver: verMesa, resumen, hoja, escritos, estado, TXT };
})();
