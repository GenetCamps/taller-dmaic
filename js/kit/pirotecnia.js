/* Pirotecnia en canvas 2D para la certificación. Cohetes que suben, truenan y caen con gravedad y arrastre; las estelas son
   el rastro que cada chispa deja en el lienzo mientras se desvanece. Baja sola la cantidad de chispas si el equipo va lento.
     const F = pirotecnia(lienzo, { tonos: ['#FFD84A', ...], alSubir, alTronar });
     F.lanzar({ x: .2, y: .25, tipo: 'crisantemo' });   x y y van de 0 a 1 en la pantalla
     F.parar();                                         deja caer lo que ya está en el aire y se apaga
     F.destruir();                                                                                                    */
const TAU = Math.PI * 2, azar = (a, b) => a + Math.random() * (b - a), elige = (l) => l[Math.random() * l.length | 0];

export function pirotecnia(lienzo, { tonos = ['#FFD84A', '#FFFFFF'], alSubir = () => {}, alTronar = () => {} } = {}) {
  const x = lienzo.getContext('2d'); let W = 1, H = 1, k = 1, raf = 0, antes = 0, densidad = 1, media = 16, vivo = true;
  const cohetes = [], chispas = [], brillos = new Map();
  const medir = () => { const w = lienzo.clientWidth || innerWidth, h = lienzo.clientHeight || innerHeight, r = Math.min(1, Math.sqrt(1.5e6 / (w * h))); W = lienzo.width = Math.round(w * r); H = lienzo.height = Math.round(h * r); k = H / 768; };
  medir(); addEventListener('resize', medir);
  /* punto de luz ya difuminado: más barato que shadowBlur */
  const brillo = (c) => { if (!brillos.has(c)) { const s = document.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, '#fff'); d.addColorStop(.16, c); d.addColorStop(.42, c + '55'); d.addColorStop(1, c + '00'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); brillos.set(c, s); } return brillos.get(c); };
  const chispa = (px, py, vx, vy, vida, tono, o = {}) => { if (chispas.length < 2200) chispas.push({ x: px, y: py, px, py, vx, vy, t: 0, vida, tono, g: 1, a: 1.5, w: 2.1, ...o }); };

  /* Cada tronido reparte las chispas en una esfera vista de frente: por eso el centro se ve más denso que la orilla. */
  const TIPOS = {
    crisantemo(c, a, b) { esfera(c, 150, 330, a, { vida: [1.3, 2.1] }); esfera(c, 60, 170, b, { vida: [.9, 1.5] }); },
    sauce(c) { esfera(c, 110, 235, '#FFC45A', { vida: [2.4, 3.6], a: 1.15, g: .62, w: 1.5, cola: 1 }); },
    anillo(c, a, b) { const n = 70 * densidad | 0, inc = azar(.25, .8), gi = azar(0, TAU), v = 300 * k; for (let i = 0; i < n; i++) { const t = i / n * TAU, u = Math.cos(t) * v, w = Math.sin(t) * v * inc; chispa(c.x, c.y, u * Math.cos(gi) - w * Math.sin(gi), u * Math.sin(gi) + w * Math.cos(gi), azar(1.2, 1.7), a); } esfera(c, 60, 190, b, { vida: [1, 1.6] }); },
    crujido(c, a) { esfera(c, 100, 300, a, { vida: [1, 1.7], estalla: true }); },
  };
  function esfera(c, n, v, tono, { vida, ...o }) {
    n = n * densidad | 0;
    for (let i = 0; i < n; i++) { const z = azar(-1, 1), t = azar(0, TAU), r = Math.sqrt(1 - z * z), f = v * k * azar(.88, 1.06); chispa(c.x, c.y, Math.cos(t) * r * f + c.vx * .2, Math.sin(t) * r * f - 24 * k, azar(vida[0], vida[1]), Math.random() < .14 ? '#FFFFFF' : tono, o); }
  }
  function tronar(c) {
    x.globalCompositeOperation = 'lighter'; const r = 260 * k; x.globalAlpha = .62; x.drawImage(brillo(c.a), c.x - r, c.y - r, r * 2, r * 2); x.globalAlpha = 1;
    (TIPOS[c.tipo] || TIPOS.crisantemo)(c, c.a, c.b); alTronar(c.x / W, c.tipo);
  }
  const G = 150;
  function paso(dt) {
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = `rgba(0,0,0,${1 - Math.pow(.86, dt * 60)})`; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    for (let i = cohetes.length - 1; i >= 0; i--) {
      const c = cohetes[i]; if ((c.espera -= dt) > 0) continue; if (!c.salio) { c.salio = 1; alSubir(c.x / W); }
      const ox = c.x, oy = c.y; c.vy += c.gr * dt; c.x += c.vx * dt; c.y += c.vy * dt;
      x.strokeStyle = '#FFE2A6'; x.lineWidth = 2.2 * k; x.beginPath(); x.moveTo(ox, oy); x.lineTo(c.x, c.y); x.stroke(); x.drawImage(brillo('#FFD59A'), c.x - 9 * k, c.y - 9 * k, 18 * k, 18 * k);
      if (Math.random() < .7) chispa(c.x, c.y, azar(-18, 18) * k, azar(10, 60) * k, azar(.25, .55), '#FFB45A', { w: 1, g: .8 });
      if (c.vy > -46 * k) { cohetes.splice(i, 1); tronar(c); }
    }
    for (let i = chispas.length - 1; i >= 0; i--) {
      const p = chispas[i]; p.t += dt; if (p.t >= p.vida) { if (p.estalla && Math.random() < .55) for (let j = 0; j < 4; j++) chispa(p.x, p.y, azar(-70, 70) * k, azar(-70, 70) * k, azar(.05, .16), '#FFF4D0', { w: 1 }); chispas[i] = chispas[chispas.length - 1]; chispas.pop(); continue; }
      const f = Math.exp(-p.a * dt); p.vx *= f; p.vy = p.vy * f + G * k * p.g * dt; p.px = p.x; p.py = p.y; p.x += p.vx * dt; p.y += p.vy * dt;
      const u = p.t / p.vida, luz = u < .7 ? 1 : (1 - u) / .3; x.globalAlpha = luz * (u > .55 && !p.cola ? azar(.45, 1) : 1); x.strokeStyle = p.tono; x.lineWidth = p.w * k * (1 - u * .45); x.beginPath(); x.moveTo(p.px, p.py); x.lineTo(p.x, p.y); x.stroke();
    }
    x.globalAlpha = 1;
  }
  function cuadro(ahora) {
    const real = ahora - antes; antes = ahora; media += (Math.min(real, 100) - media) * .06; if (media > 26 && densidad > .4) { densidad -= .02; }
    paso(Math.min(real / 1000, .045));
    if (cohetes.length || chispas.length || vivo) raf = requestAnimationFrame(cuadro); else { raf = 0; x.clearRect(0, 0, W, H); }
  }
  antes = performance.now(); raf = requestAnimationFrame(cuadro);
  return {
    lanzar({ x: u = .5, y: v = .3, tipo = 'crisantemo', espera = 0, a = elige(tonos), b = elige(tonos) } = {}) {
      const alto = H * (1 - v), t = azar(1.05, 1.3), gr = 2 * alto / (t * t), x0 = W * u + azar(-60, 60) * k;
      cohetes.push({ x: x0, y: H + 6, vx: (W * u - x0) / t, vy: -gr * t, gr, tipo, espera, a, b });
    },
    parar() { vivo = false; }, info: () => ({ chispas: chispas.length, cohetes: cohetes.length, densidad, ms: media }),
    destruir() { vivo = false; cancelAnimationFrame(raf); removeEventListener('resize', medir); cohetes.length = chispas.length = 0; },
  };
}
